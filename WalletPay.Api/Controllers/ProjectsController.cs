using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using WalletPay.Api.Data;
using WalletPay.Api.Models;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProjectsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ProjectsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/projects
    public record ProjectWithRemainingDto(int Id, string Name, decimal TotalBudget, string Status, decimal RemainingBudget);

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProjectWithRemainingDto>>> GetProjects()
    {
        var projects = await _context.Projects
            .Select(p => new ProjectWithRemainingDto(
                p.Id,
                p.Name,
                p.TotalBudget,
                p.Status,
                // Remaining budget is the project's current available pool
                p.TotalBudget
            ))
            .ToListAsync();
        return Ok(projects);
    }

    // GET: api/projects/5
    public record ProjectSummaryDto(int Id, string Name, decimal TotalBudget, string Status);
    public record AccountSummaryDto(int Id, string Name, decimal Balance, decimal Expenditure);
    public record ProjectTransactionDto(
        int Id,
        string Type,
        decimal Amount,
        string Remarks,
        DateTime Timestamp,
        int? FromAccountId,
        int? ToAccountId,
        string? FromAccountName,
        string? ToAccountName
    );
    public class ProjectDetailsDto
    {
        public required ProjectSummaryDto Project { get; set; }
        public required List<AccountSummaryDto> Accounts { get; set; }
        public required List<ProjectTransactionDto> RecentTransactions { get; set; }
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ProjectDetailsDto>> GetProject(int id)
    {
        var p = await _context.Projects.FirstOrDefaultAsync(x => x.Id == id);
        if (p == null) return NotFound();

        // Compose project summary
        var project = new ProjectSummaryDto(p.Id, p.Name, p.TotalBudget, p.Status);

        // Accounts with calculated expenditure (sum of outflows from the account)
        var accounts = await _context.Accounts
            .Where(a => a.ProjectId == id)
            .Select(a => new AccountSummaryDto(
                a.Id,
                a.Name,
                a.Balance,
                (_context.Transactions
                    .Where(t => t.FromAccountId == a.Id)
                    .Select(t => (decimal?)t.Amount)
                    .Sum() ?? 0m)
            ))
            .ToListAsync();

        // Top 10 recent transactions for this project
        var recentTransactions = await _context.Transactions
            .Where(t =>
                (t.FromAccount != null && t.FromAccount.ProjectId == id)
                || (t.ToAccount != null && t.ToAccount.ProjectId == id))
            .OrderByDescending(t => t.Timestamp)
            .Take(10)
            .Select(t => new ProjectTransactionDto(
                t.Id,
                t.Type,
                t.Amount,
                t.Remarks,
                t.Timestamp,
                t.FromAccountId,
                t.ToAccountId,
                t.FromAccount != null ? t.FromAccount.Name : null,
                t.ToAccount != null ? t.ToAccount.Name : null
            ))
            .ToListAsync();

        var dto = new ProjectDetailsDto
        {
            Project = project,
            Accounts = accounts,
            RecentTransactions = recentTransactions
        };

        return Ok(dto);
    }

    // POST: api/projects
    [HttpPost]
    public async Task<ActionResult<Project>> PostProject(Project project)
    {
        _context.Projects.Add(project);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetProject), new { id = project.Id }, project);
    }

    // PUT: api/projects/5
    [HttpPut("{id}")]
    public async Task<IActionResult> PutProject(int id, Project project)
    {
        if (id != project.Id)
        {
            return BadRequest();
        }

        _context.Entry(project).State = EntityState.Modified;

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!ProjectExists(id))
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

    // DELETE: api/projects/5
    [HttpDelete("{id}")]
    [Authorize(Roles = "SuperAdmin,ProjectAdmin")]
    public async Task<IActionResult> DeleteProject(int id)
    {
        var project = await _context.Projects.FindAsync(id);
        if (project == null)
        {
            return NotFound();
        }

        // If user is ProjectAdmin, ensure they are assigned admin for this project
        var userRole = User.FindFirstValue(ClaimTypes.Role);
        if (string.Equals(userRole, "ProjectAdmin", StringComparison.OrdinalIgnoreCase))
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out var userId))
            {
                return Forbid();
            }
            var isAssignedAdmin = await _context.ProjectAdmins.AnyAsync(pa => pa.ProjectId == id && pa.UserId == userId);
            if (!isAssignedAdmin)
            {
                return Forbid();
            }
        }

        // Prevent deleting project if any transactions exist on its accounts
        var hasAnyTransactions = await _context.Transactions
            .AnyAsync(t =>
                (t.FromAccount != null && t.FromAccount.ProjectId == id) ||
                (t.ToAccount != null && t.ToAccount.ProjectId == id));
        if (hasAnyTransactions)
        {
            return BadRequest("Cannot delete project because there are transactions associated with its accounts.");
        }

        _context.Projects.Remove(project);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private bool ProjectExists(int id)
    {
        return _context.Projects.Any(e => e.Id == id);
    }
}