using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WalletPay.Api.Data;

namespace WalletPay.Api.Controllers;

[ApiController]
[Route("api/accounts")]
[Authorize(Roles = "SuperAdmin,ProjectAdmin")]
public class AllAccountsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AllAccountsController(ApplicationDbContext context)
    {
        _context = context;
    }

    public record AccountManagerUserDto(int Id, string Name, string Email);

    public record AccountWithProjectDto(
        int Id,
        string Name,
        decimal Balance,
        int ProjectId,
        string ProjectName,
        IEnumerable<AccountManagerUserDto> Managers
    );

    /// <summary>
    /// Gets a master list of all accounts across all projects. Accessible only by SuperAdmins and ProjectAdmins.
    /// </summary>
    // GET: /api/accounts
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AccountWithProjectDto>>> GetAllAccounts()
    {
        var accounts = await _context.Accounts
            .Select(a => new AccountWithProjectDto(
                a.Id,
                a.Name,
                a.Balance,
                a.ProjectId,
                a.Project.Name,
                a.AccountManagers.Select(am => new AccountManagerUserDto(am.User.Id, am.User.Name, am.User.Email))
            ))
            .ToListAsync();

        return Ok(accounts);
    }
}
