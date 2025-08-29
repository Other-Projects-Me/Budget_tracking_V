using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using WalletPay.Api.Data;
using WalletPay.Api.Models;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId}/accounts")]
[Authorize]
public class AccountsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AccountsController(ApplicationDbContext context)
    {
        _context = context;
    }

    public class CreateAccountRequest
    {
        [Required]
        public string Name { get; set; } = string.Empty;
        [Range(typeof(decimal), "0", "79228162514264337593543950335")]
        public decimal Balance { get; set; }
    }

    public class UpdateAccountRequest
    {
        [Required]
        public string Name { get; set; } = string.Empty;
        [Range(typeof(decimal), "0", "79228162514264337593543950335")]
        public decimal Balance { get; set; }
    }

    // GET: api/projects/{projectId}/accounts
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Account>>> GetAccounts(int projectId)
    {
        // Check if project exists
        var projectExists = await _context.Projects.AnyAsync(p => p.Id == projectId);
        if (!projectExists)
        {
            return NotFound($"Project with ID {projectId} not found.");
        }

        var accounts = await _context.Accounts
            .Where(a => a.ProjectId == projectId)
            .Include(a => a.AccountManagers)
            .ToListAsync();

        return Ok(accounts);
    }

    // GET: api/projects/{projectId}/accounts/{accountId}
    [HttpGet("{accountId}")]
    public async Task<ActionResult<Account>> GetAccount(int projectId, int accountId)
    {
        // Check if project exists
        var projectExists = await _context.Projects.AnyAsync(p => p.Id == projectId);
        if (!projectExists)
        {
            return NotFound($"Project with ID {projectId} not found.");
        }

        var account = await _context.Accounts
            .FirstOrDefaultAsync(a => a.Id == accountId && a.ProjectId == projectId);

        if (account == null)
        {
            return NotFound($"Account with ID {accountId} not found in project {projectId}.");
        }

        return Ok(account);
    }

    // POST: api/projects/{projectId}/accounts
    [HttpPost]
    public async Task<ActionResult<Account>> PostAccount(int projectId, [FromBody] CreateAccountRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        // Load the parent project
        var project = await _context.Projects.FirstOrDefaultAsync(p => p.Id == projectId);
        if (project == null)
        {
            return NotFound($"Project with ID {projectId} not found.");
        }

        // Calculate remaining budget = TotalBudget - sum(account balances)
        // Use nullable decimal with SumAsync so EF Core translates properly on SQLite
        var accountsSum = (await _context.Accounts
            .Where(a => a.ProjectId == project.Id)
            .Select(a => (decimal?)a.Balance)
            .SumAsync()) ?? 0m;
        var remaining = project.TotalBudget - accountsSum;

        if (request.Balance > remaining)
        {
            return BadRequest("Initial balance exceeds the project's remaining budget.");
        }

        // Create the new account; do not modify TotalBudget here since remaining is derived from accounts
        var account = new Account
        {
            Name = request.Name,
            Balance = request.Balance,
            ProjectId = projectId
        };

        _context.Accounts.Add(account);

        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAccount), new { projectId, accountId = account.Id }, account);
    }

    // PUT: api/projects/{projectId}/accounts/{accountId}
    [HttpPut("{accountId}")]
    public async Task<IActionResult> PutAccount(int projectId, int accountId, [FromBody] UpdateAccountRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        // Check if project exists
        var projectExists = await _context.Projects.AnyAsync(p => p.Id == projectId);
        if (!projectExists)
        {
            return NotFound($"Project with ID {projectId} not found.");
        }

        // Ensure the account belongs to the specified project
        var existingAccount = await _context.Accounts
            .FirstOrDefaultAsync(a => a.Id == accountId && a.ProjectId == projectId);

        if (existingAccount == null)
        {
            return NotFound($"Account with ID {accountId} not found in project {projectId}.");
        }

        existingAccount.Name = request.Name;
        existingAccount.Balance = request.Balance;

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!AccountExists(accountId, projectId))
            {
                return NotFound();
            }
            else
            {
                throw;
            }
        }

        return NoContent();
    }

    // DELETE: api/projects/{projectId}/accounts/{accountId}
    [HttpDelete("{accountId}")]
    public async Task<IActionResult> DeleteAccount(int projectId, int accountId)
    {
        // Check if project exists
        var projectExists = await _context.Projects.AnyAsync(p => p.Id == projectId);
        if (!projectExists)
        {
            return NotFound($"Project with ID {projectId} not found.");
        }

        var account = await _context.Accounts
            .FirstOrDefaultAsync(a => a.Id == accountId && a.ProjectId == projectId);

        if (account == null)
        {
            return NotFound($"Account with ID {accountId} not found in project {projectId}.");
        }

        // Prevent deleting accounts that have any dependent transactions
        var hasTransactions = await _context.Transactions.AnyAsync(t => t.FromAccountId == accountId || t.ToAccountId == accountId);
        if (hasTransactions)
        {
            return BadRequest("Cannot delete account because it has existing transactions.");
        }

        // Prevent deleting accounts referenced by payment requests
        var hasPaymentRequests = await _context.PaymentRequests.AnyAsync(pr => pr.AccountId == accountId);
        if (hasPaymentRequests)
        {
            return BadRequest("Cannot delete account because it is referenced by payment requests.");
        }

        _context.Accounts.Remove(account);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private bool AccountExists(int accountId, int projectId)
    {
        return _context.Accounts.Any(a => a.Id == accountId && a.ProjectId == projectId);
    }
}