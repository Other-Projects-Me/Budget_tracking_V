using System;

namespace WalletPay.Api.Models;

public class Transaction
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public string Remarks { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // e.g., "Deposit", "Withdrawal"
    public DateTime Timestamp { get; set; }

    // Nullable foreign keys for transfer-like behavior
    public int? FromAccountId { get; set; }
    public int? ToAccountId { get; set; }

    // Navigation properties
    public Account? FromAccount { get; set; }
    public Account? ToAccount { get; set; }
}
