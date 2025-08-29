namespace WalletPay.Api.Models;

public class ProjectAdmin
{
    public int UserId { get; set; }
    public int ProjectId { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
    public Project Project { get; set; } = null!;
}
