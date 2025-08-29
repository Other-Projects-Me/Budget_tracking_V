using System;

namespace WalletPay.Api.Models;

public class PaymentRequest
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public string Remarks { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty; // e.g., "Pending", "Approved"
    public DateTime Timestamp { get; set; }

    // Foreign keys
    public int AccountId { get; set; }
    public int RequesterId { get; set; }

    // Navigation properties
    public Account Account { get; set; } = null!;
    public User Requester { get; set; } = null!;
}
