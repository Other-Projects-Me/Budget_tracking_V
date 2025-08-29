using System.Collections.Generic;

namespace WalletPay.Api.Models;

public class Project
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal TotalBudget { get; set; }
    public string Status { get; set; } = string.Empty;

    // Navigation Properties
    public ICollection<Account> Accounts { get; set; } = new List<Account>();
    public ICollection<ProjectAdmin> ProjectAdmins { get; set; } = new List<ProjectAdmin>();
}
