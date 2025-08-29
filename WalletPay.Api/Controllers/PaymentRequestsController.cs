using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using WalletPay.Api.Data;
using WalletPay.Api.Models;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/payment-requests")]
[Authorize]
public class PaymentRequestsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public PaymentRequestsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // DTO for creating payment requests
    public class CreatePaymentRequestDto
    {
        [Required]
        public int AccountId { get; set; }
        [Required]
        public int RequesterId { get; set; }
        [Required]
        public decimal Amount { get; set; }
        [Required]
        public string Remarks { get; set; } = string.Empty;
    }

    // DTO for processing payment requests (approve/reject)
    public class ProcessPaymentRequestDto
    {
        [Required]
        public string Action { get; set; } = string.Empty; // "approve" or "reject"
    }

    // DTO for payment request responses with related data
    public class PaymentRequestResponseDto
    {
        public int Id { get; set; }
        public decimal Amount { get; set; }
        public string Remarks { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public int AccountId { get; set; }
        public int RequesterId { get; set; }
        
        // Related data
        public string ProjectName { get; set; } = string.Empty;
        public string AccountName { get; set; } = string.Empty;
        public string RequesterName { get; set; } = string.Empty;
        public string RequesterEmail { get; set; } = string.Empty;
    }

    // 1. GET /api/payment-requests/pending
    [HttpGet("pending")]
    public async Task<ActionResult<IEnumerable<PaymentRequestResponseDto>>> GetPendingPaymentRequests()
    {
        var pendingRequests = await _context.PaymentRequests
            .Where(pr => pr.Status == "Pending")
            .Include(pr => pr.Account)
            .ThenInclude(a => a.Project)
            .Include(pr => pr.Requester)
            .Select(pr => new PaymentRequestResponseDto
            {
                Id = pr.Id,
                Amount = pr.Amount,
                Remarks = pr.Remarks,
                Status = pr.Status,
                Timestamp = pr.Timestamp,
                AccountId = pr.AccountId,
                RequesterId = pr.RequesterId,
                ProjectName = pr.Account.Project.Name,
                AccountName = pr.Account.Name,
                RequesterName = pr.Requester.Name,
                RequesterEmail = pr.Requester.Email
            })
            .ToListAsync();

        return Ok(pendingRequests);
    }

    // 2. POST /api/payment-requests
    [HttpPost]
    public async Task<ActionResult<PaymentRequestResponseDto>> CreatePaymentRequest([FromBody] CreatePaymentRequestDto request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        // Validate that the account exists
        var account = await _context.Accounts.FindAsync(request.AccountId);
        if (account == null)
        {
            return NotFound($"Account with ID {request.AccountId} not found.");
        }

        // Validate that the requester exists
        var requester = await _context.Users.FindAsync(request.RequesterId);
        if (requester == null)
        {
            return NotFound($"User with ID {request.RequesterId} not found.");
        }

        var paymentRequest = new PaymentRequest
        {
            AccountId = request.AccountId,
            RequesterId = request.RequesterId,
            Amount = request.Amount,
            Remarks = request.Remarks,
            Status = "Pending",
            Timestamp = DateTime.UtcNow
        };

        _context.PaymentRequests.Add(paymentRequest);
        await _context.SaveChangesAsync();

        // Fetch the created payment request with related data for response
        var createdRequest = await _context.PaymentRequests
            .Where(pr => pr.Id == paymentRequest.Id)
            .Include(pr => pr.Account)
            .ThenInclude(a => a.Project)
            .Include(pr => pr.Requester)
            .Select(pr => new PaymentRequestResponseDto
            {
                Id = pr.Id,
                Amount = pr.Amount,
                Remarks = pr.Remarks,
                Status = pr.Status,
                Timestamp = pr.Timestamp,
                AccountId = pr.AccountId,
                RequesterId = pr.RequesterId,
                ProjectName = pr.Account.Project.Name,
                AccountName = pr.Account.Name,
                RequesterName = pr.Requester.Name,
                RequesterEmail = pr.Requester.Email
            })
            .FirstAsync();

        return CreatedAtAction(nameof(GetPendingPaymentRequests), createdRequest);
    }

    // 3. POST /api/payment-requests/{id}/process
    [HttpPost("{id}/process")]
    [Authorize(Roles = "SuperAdmin,ProjectAdmin")]
    public async Task<ActionResult> ProcessPaymentRequest(int id, [FromBody] ProcessPaymentRequestDto request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        // Validate action parameter
        if (request.Action != "approve" && request.Action != "reject")
        {
            return BadRequest("Action must be either 'approve' or 'reject'.");
        }

        // Find the payment request with related data
        var paymentRequest = await _context.PaymentRequests
            .Include(pr => pr.Account)
            .FirstOrDefaultAsync(pr => pr.Id == id);

        if (paymentRequest == null)
        {
            return NotFound($"Payment request with ID {id} not found.");
        }

        // Validate that the request is still pending
        if (paymentRequest.Status != "Pending")
        {
            return BadRequest($"Payment request is already {paymentRequest.Status} and cannot be processed.");
        }

        if (request.Action == "approve")
        {
            // Approve logic - use transaction for atomicity
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                // Validate sufficient balance
                if (paymentRequest.Account.Balance < paymentRequest.Amount)
                {
                    return BadRequest($"Insufficient funds in account '{paymentRequest.Account.Name}'. " +
                                    $"Available: {paymentRequest.Account.Balance:C}, Required: {paymentRequest.Amount:C}");
                }

                // Update payment request status
                paymentRequest.Status = "Approved";

                // Update account balance
                paymentRequest.Account.Balance -= paymentRequest.Amount;

                // Create transaction record
                var newTransaction = new Transaction
                {
                    Amount = paymentRequest.Amount,
                    Remarks = paymentRequest.Remarks,
                    Type = "Payment",
                    Timestamp = DateTime.UtcNow,
                    FromAccountId = paymentRequest.AccountId,
                    ToAccountId = null // Payment goes outside the system
                };

                _context.Transactions.Add(newTransaction);

                // Save all changes
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return Ok(new { 
                    message = "Payment request approved successfully.", 
                    paymentRequestId = paymentRequest.Id,
                    newBalance = paymentRequest.Account.Balance,
                    transactionId = newTransaction.Id
                });
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, "An error occurred while processing the approval.");
            }
        }
        else // reject
        {
            // Reject logic - simple status update
            paymentRequest.Status = "Rejected";
            await _context.SaveChangesAsync();

            return Ok(new { 
                message = "Payment request rejected successfully.", 
                paymentRequestId = paymentRequest.Id 
            });
        }
    }
}