using System.Collections.Generic;

namespace WalletPay.Api.Models;

public class Account
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Balance { get; set; }

    // Foreign Key
    public int ProjectId { get; set; }

    // Navigation Properties
    public Project Project { get; set; } = null!;
    public ICollection<AccountManager> AccountManagers { get; set; } = new List<AccountManager>();
}
