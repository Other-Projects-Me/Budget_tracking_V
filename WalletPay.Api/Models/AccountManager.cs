namespace WalletPay.Api.Models;

public class AccountManager
{
    public int UserId { get; set; }
    public int AccountId { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
    public Account Account { get; set; } = null!;
}
