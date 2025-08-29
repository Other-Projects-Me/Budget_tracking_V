using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using WalletPay.Api.Data;
using WalletPay.Api.Models;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/transactions")]
[Authorize(Roles = "SuperAdmin,ProjectAdmin")]
public class TransactionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public TransactionsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // DTOs for transaction requests
    public class DepositWithdrawRequest
    {
        [Required]
        public int AccountId { get; set; }
        [Required]
        [Range(0.01, double.MaxValue, ErrorMessage = "Amount must be greater than 0")]
        public decimal Amount { get; set; }
        [Required]
        public string Remarks { get; set; } = string.Empty;
    }

    public class PayRequest
    {
        [Required]
        public int FromAccountId { get; set; }
        [Required]
        public int ToAccountId { get; set; }
        [Required]
        [Range(0.01, double.MaxValue, ErrorMessage = "Amount must be greater than 0")]
        public decimal Amount { get; set; }
        [Required]
        public string Remarks { get; set; } = string.Empty;
    }

    // DTO for transaction response
    public class TransactionResponseDto
    {
        public int Id { get; set; }
        public decimal Amount { get; set; }
        public string Remarks { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public int? FromAccountId { get; set; }
        public int? ToAccountId { get; set; }
        public string? FromAccountName { get; set; }
        public string? ToAccountName { get; set; }
    }

    // 1. POST /api/transactions/deposit
    [HttpPost("deposit")]
    public async Task<ActionResult<TransactionResponseDto>> Deposit([FromBody] DepositWithdrawRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            // Find the account
            var account = await _context.Accounts.FindAsync(request.AccountId);
            if (account == null)
            {
                return NotFound($"Account with ID {request.AccountId} not found.");
            }

            // Add amount to account balance and deduct from parent project's budget
            var project = await _context.Projects.FindAsync(account.ProjectId);
            if (project == null)
            {
                return NotFound($"Parent project for account {request.AccountId} not found.");
            }

            // Optional: guard against negative project budget
            if (project.TotalBudget < request.Amount)
            {
                return BadRequest($"Insufficient project budget. Available: {project.TotalBudget:C}, Required: {request.Amount:C}");
            }

            account.Balance += request.Amount;
            project.TotalBudget -= request.Amount;

            // Create transaction record
            var newTransaction = new Transaction
            {
                Amount = request.Amount,
                Remarks = request.Remarks,
                Type = "Deposit",
                Timestamp = DateTime.UtcNow,
                FromAccountId = null, // External deposit
                ToAccountId = request.AccountId
            };

            _context.Transactions.Add(newTransaction);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            var response = new TransactionResponseDto
            {
                Id = newTransaction.Id,
                Amount = newTransaction.Amount,
                Remarks = newTransaction.Remarks,
                Type = newTransaction.Type,
                Timestamp = newTransaction.Timestamp,
                FromAccountId = newTransaction.FromAccountId,
                ToAccountId = newTransaction.ToAccountId,
                ToAccountName = account.Name
            };

            return Ok(response);
        }
        catch (Exception)
        {
            await transaction.RollbackAsync();
            return StatusCode(500, "An error occurred while processing the deposit.");
        }
    }

    // 2. POST /api/transactions/withdraw
    [HttpPost("withdraw")]
    public async Task<ActionResult<TransactionResponseDto>> Withdraw([FromBody] DepositWithdrawRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            // Find the account
            var account = await _context.Accounts.FindAsync(request.AccountId);
            if (account == null)
            {
                return NotFound($"Account with ID {request.AccountId} not found.");
            }

            // Validate sufficient funds
            if (account.Balance < request.Amount)
            {
                return BadRequest($"Insufficient funds in account '{account.Name}'. " +
                                $"Available: {account.Balance:C}, Required: {request.Amount:C}");
            }

            // Subtract amount from account balance and add back to parent project's budget
            var project = await _context.Projects.FindAsync(account.ProjectId);
            if (project == null)
            {
                return NotFound($"Parent project for account {request.AccountId} not found.");
            }

            account.Balance -= request.Amount;
            project.TotalBudget += request.Amount;

            // Create transaction record
            var newTransaction = new Transaction
            {
                Amount = request.Amount,
                Remarks = request.Remarks,
                Type = "Withdrawal",
                Timestamp = DateTime.UtcNow,
                FromAccountId = request.AccountId,
                ToAccountId = null // External withdrawal
            };

            _context.Transactions.Add(newTransaction);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            var response = new TransactionResponseDto
            {
                Id = newTransaction.Id,
                Amount = newTransaction.Amount,
                Remarks = newTransaction.Remarks,
                Type = newTransaction.Type,
                Timestamp = newTransaction.Timestamp,
                FromAccountId = newTransaction.FromAccountId,
                ToAccountId = newTransaction.ToAccountId,
                FromAccountName = account.Name
            };

            return Ok(response);
        }
        catch (Exception)
        {
            await transaction.RollbackAsync();
            return StatusCode(500, "An error occurred while processing the withdrawal.");
        }
    }

    // 3. POST /api/transactions/pay
    [HttpPost("pay")]
    public async Task<ActionResult<TransactionResponseDto>> Pay([FromBody] PayRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        if (request.FromAccountId == request.ToAccountId)
        {
            return BadRequest("From account and to account cannot be the same.");
        }

        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            // Find both accounts
            var fromAccount = await _context.Accounts.FindAsync(request.FromAccountId);
            if (fromAccount == null)
            {
                return NotFound($"From account with ID {request.FromAccountId} not found.");
            }

            var toAccount = await _context.Accounts.FindAsync(request.ToAccountId);
            if (toAccount == null)
            {
                return NotFound($"To account with ID {request.ToAccountId} not found.");
            }

            // Validate sufficient funds in from account
            if (fromAccount.Balance < request.Amount)
            {
                return BadRequest($"Insufficient funds in account '{fromAccount.Name}'. " +
                                $"Available: {fromAccount.Balance:C}, Required: {request.Amount:C}");
            }

            // Transfer funds
            fromAccount.Balance -= request.Amount;
            toAccount.Balance += request.Amount;

            // Create transaction record
            var newTransaction = new Transaction
            {
                Amount = request.Amount,
                Remarks = request.Remarks,
                Type = "Internal Transfer",
                Timestamp = DateTime.UtcNow,
                FromAccountId = request.FromAccountId,
                ToAccountId = request.ToAccountId
            };

            _context.Transactions.Add(newTransaction);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            var response = new TransactionResponseDto
            {
                Id = newTransaction.Id,
                Amount = newTransaction.Amount,
                Remarks = newTransaction.Remarks,
                Type = newTransaction.Type,
                Timestamp = newTransaction.Timestamp,
                FromAccountId = newTransaction.FromAccountId,
                ToAccountId = newTransaction.ToAccountId,
                FromAccountName = fromAccount.Name,
                ToAccountName = toAccount.Name
            };

            return Ok(response);
        }
        catch (Exception)
        {
            await transaction.RollbackAsync();
            return StatusCode(500, "An error occurred while processing the transfer.");
        }
    }
}