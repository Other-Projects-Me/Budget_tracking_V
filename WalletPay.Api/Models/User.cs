using System.Collections.Generic;

namespace WalletPay.Api.Models;

public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty; // e.g., "SuperAdmin", "ProjectAdmin", "AccountManager"

    // Navigation Properties
    public ICollection<ProjectAdmin> ProjectAdmins { get; set; } = new List<ProjectAdmin>();
    public ICollection<AccountManager> AccountManagers { get; set; } = new List<AccountManager>();
    public ICollection<PaymentRequest> PaymentRequests { get; set; } = new List<PaymentRequest>();
}
