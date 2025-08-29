using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using WalletPay.Api.Data;
using WalletPay.Api.Models;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/roles")]
[Authorize(Roles = "SuperAdmin,ProjectAdmin")]
public class RoleManagementController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public RoleManagementController(ApplicationDbContext context)
    {
        _context = context;
    }

    public class ProjectAdminRequest
    {
        [Required]
        public int UserId { get; set; }
        [Required]
        public int ProjectId { get; set; }
    }

    public class AccountManagerRequest
    {
        [Required]
        public int UserId { get; set; }
        [Required]
        public int AccountId { get; set; }
    }

    // 1. Assign Project Admin
    // POST /api/roles/project-admins
    [HttpPost("project-admins")]
    public async Task<IActionResult> AssignProjectAdmin([FromBody] ProjectAdminRequest req)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var user = await _context.Users.FindAsync(req.UserId);
        if (user == null)
        {
            return NotFound($"User with ID {req.UserId} not found.");
        }

        var project = await _context.Projects.FindAsync(req.ProjectId);
        if (project == null)
        {
            return NotFound($"Project with ID {req.ProjectId} not found.");
        }

        var exists = await _context.ProjectAdmins.AnyAsync(pa => pa.UserId == req.UserId && pa.ProjectId == req.ProjectId);
        if (!exists)
        {
            _context.ProjectAdmins.Add(new ProjectAdmin { UserId = req.UserId, ProjectId = req.ProjectId });
            await _context.SaveChangesAsync();
        }

        return Ok(new { message = "Assignment successful." });
    }

    // 2. Remove Project Admin
    // DELETE /api/roles/project-admins
    [HttpDelete("project-admins")]
    public async Task<IActionResult> RemoveProjectAdmin([FromBody] ProjectAdminRequest req)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var assignment = await _context.ProjectAdmins.FirstOrDefaultAsync(pa => pa.UserId == req.UserId && pa.ProjectId == req.ProjectId);
        if (assignment == null)
        {
            return NotFound($"Assignment not found for user {req.UserId} and project {req.ProjectId}.");
        }

        _context.ProjectAdmins.Remove(assignment);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    // 3. Assign Account Manager
    // POST /api/roles/account-managers
    [HttpPost("account-managers")]
    public async Task<IActionResult> AssignAccountManager([FromBody] AccountManagerRequest req)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var user = await _context.Users.FindAsync(req.UserId);
        if (user == null)
        {
            return NotFound($"User with ID {req.UserId} not found.");
        }

        var account = await _context.Accounts.FindAsync(req.AccountId);
        if (account == null)
        {
            return NotFound($"Account with ID {req.AccountId} not found.");
        }

        var exists = await _context.AccountManagers.AnyAsync(am => am.UserId == req.UserId && am.AccountId == req.AccountId);
        if (!exists)
        {
            _context.AccountManagers.Add(new AccountManager { UserId = req.UserId, AccountId = req.AccountId });
            await _context.SaveChangesAsync();
        }

        return Ok(new { message = "Assignment successful." });
    }

    // 4. Remove Account Manager
    // DELETE /api/roles/account-managers
    [HttpDelete("account-managers")]
    public async Task<IActionResult> RemoveAccountManager([FromBody] AccountManagerRequest req)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var assignment = await _context.AccountManagers.FirstOrDefaultAsync(am => am.UserId == req.UserId && am.AccountId == req.AccountId);
        if (assignment == null)
        {
            return NotFound($"Assignment not found for user {req.UserId} and account {req.AccountId}.");
        }

        _context.AccountManagers.Remove(assignment);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
