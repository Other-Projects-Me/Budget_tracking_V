using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using WalletPay.Api.Data;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId}/transactions")]
[Authorize]
public class ProjectTransactionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ProjectTransactionsController(ApplicationDbContext context)
    {
        _context = context;
    }

    public record ProjectTransactionDto(
        int Id,
        string Type,
        decimal Amount,
        string Remarks,
        DateTime Date,
        int? FromAccountId,
        int? ToAccountId,
        string? FromAccountName,
        string? ToAccountName,
        string? Status
    );

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProjectTransactionDto>>> GetProjectTransactions(int projectId)
    {
        // Check project exists
        var projectExists = await _context.Projects.AnyAsync(p => p.Id == projectId);
        if (!projectExists)
        {
            return NotFound($"Project with ID {projectId} not found.");
        }

        // Additional authorization: if user is ProjectAdmin, ensure they are assigned admin for this project; if AccountManager, allow read-only
        var userRole = User.FindFirstValue(ClaimTypes.Role);
        if (string.Equals(userRole, "ProjectAdmin", StringComparison.OrdinalIgnoreCase))
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out var userId))
            {
                return Forbid();
            }

            var isAssignedAdmin = await _context.ProjectAdmins
                .AnyAsync(pa => pa.ProjectId == projectId && pa.UserId == userId);
            if (!isAssignedAdmin)
            {
                return Forbid();
            }
        }

        // Fetch transactions linked to accounts in this project, most recent first
        var results = await _context.Transactions
            .Where(t =>
                (t.FromAccount != null && t.FromAccount.ProjectId == projectId)
                || (t.ToAccount != null && t.ToAccount.ProjectId == projectId))
            .OrderByDescending(t => t.Timestamp)
            .Select(t => new ProjectTransactionDto(
                t.Id,
                t.Type,
                t.Amount,
                t.Remarks,
                t.Timestamp,
                t.FromAccountId,
                t.ToAccountId,
                t.FromAccount != null ? t.FromAccount.Name : null,
                t.ToAccount != null ? t.ToAccount.Name : null,
                _context.PaymentRequests
                    .Where(pr => pr.AccountId == t.FromAccountId && pr.Amount == t.Amount && pr.Remarks == t.Remarks && pr.Status == "Approved")
                    .OrderByDescending(pr => pr.Timestamp)
                    .Select(pr => pr.Status)
                    .FirstOrDefault()
            ))
            .ToListAsync();

        return Ok(results);
    }
}
