using Microsoft.EntityFrameworkCore;
using WalletPay.Api.Models;
using System.Security.Cryptography;
using System.Text;

namespace WalletPay.Api.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<Project> Projects => Set<Project>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<PaymentRequest> PaymentRequests => Set<PaymentRequest>();
    public DbSet<ProjectAdmin> ProjectAdmins => Set<ProjectAdmin>();
    public DbSet<AccountManager> AccountManagers => Set<AccountManager>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ProjectAdmin composite key and relationships
        modelBuilder.Entity<ProjectAdmin>(entity =>
        {
            entity.HasKey(e => new { e.UserId, e.ProjectId });

            entity.HasOne(e => e.User)
                  .WithMany(u => u.ProjectAdmins)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Project)
                  .WithMany(p => p.ProjectAdmins)
                  .HasForeignKey(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // AccountManager composite key and relationships
        modelBuilder.Entity<AccountManager>(entity =>
        {
            entity.HasKey(e => new { e.UserId, e.AccountId });

            entity.HasOne(e => e.User)
                  .WithMany(u => u.AccountManagers)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Account)
                  .WithMany(a => a.AccountManagers)
                  .HasForeignKey(e => e.AccountId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // Account -> Project relationship
        modelBuilder.Entity<Account>(entity =>
        {
            entity.HasOne(a => a.Project)
                  .WithMany(p => p.Accounts)
                  .HasForeignKey(a => a.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // Transaction From/To account relationships
        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.HasOne(t => t.FromAccount)
                  .WithMany()
                  .HasForeignKey(t => t.FromAccountId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(t => t.ToAccount)
                  .WithMany()
                  .HasForeignKey(t => t.ToAccountId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // PaymentRequest relationships
        modelBuilder.Entity<PaymentRequest>(entity =>
        {
            entity.HasOne(pr => pr.Account)
                  .WithMany()
                  .HasForeignKey(pr => pr.AccountId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(pr => pr.Requester)
                  .WithMany(u => u.PaymentRequests)
                  .HasForeignKey(pr => pr.RequesterId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // -------------------- Seed Data --------------------
        static string Sha256(string input)
        {
            using var sha = SHA256.Create();
            var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(input));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        var defaultPasswordHash = Sha256("Password123!");

        // Projects
        modelBuilder.Entity<Project>().HasData(
            new Project { Id = 1, Name = "Trip", TotalBudget = 75000m, Status = "Active" }
        );

        // Users
        modelBuilder.Entity<User>().HasData(
            new User { Id = 100, Name = "Super Admin", Email = "superadmin@example.com", Role = "SuperAdmin", PasswordHash = defaultPasswordHash },
            new User { Id = 101, Name = "Rakesh", Email = "rakesh@example.com", Role = "ProjectAdmin", PasswordHash = defaultPasswordHash },
            new User { Id = 102, Name = "Siri",   Email = "siri@example.com",   Role = "AccountManager", PasswordHash = defaultPasswordHash },
            new User { Id = 103, Name = "Arvind", Email = "arvind@example.com", Role = "AccountManager", PasswordHash = defaultPasswordHash },
            new User { Id = 104, Name = "Navya",  Email = "navya@example.com",  Role = "AccountManager", PasswordHash = defaultPasswordHash }
        );

        // Accounts
        modelBuilder.Entity<Account>().HasData(
            new Account { Id = 201, Name = "Master",             Balance = 17000m, ProjectId = 1 },
            new Account { Id = 202, Name = "Food & Beverages",    Balance = 10000m, ProjectId = 1 },
            new Account { Id = 203, Name = "Travel",             Balance =  4000m, ProjectId = 1 },
            new Account { Id = 204, Name = "Accomodation",       Balance =  4000m, ProjectId = 1 }
        );

        // ProjectAdmins
        modelBuilder.Entity<ProjectAdmin>().HasData(
            new ProjectAdmin { UserId = 101, ProjectId = 1 }
        );

        // AccountManagers (link managers to accounts per db1.json)
        modelBuilder.Entity<AccountManager>().HasData(
            new AccountManager { UserId = 101, AccountId = 201 }, // Master managed by Rakesh per JSON
            new AccountManager { UserId = 102, AccountId = 202 }, // Food & Beverages -> Siri
            new AccountManager { UserId = 103, AccountId = 203 }, // Travel -> Arvind
            new AccountManager { UserId = 104, AccountId = 204 }  // Accomodation -> Navya
        );

        // PaymentRequests
        var seedTimestamp = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        modelBuilder.Entity<PaymentRequest>().HasData(
            new PaymentRequest { Id = 401, Amount = 1000m, Remarks = "Party",                   Status = "Pending", Timestamp = seedTimestamp, AccountId = 202, RequesterId = 102 },
            new PaymentRequest { Id = 402, Amount = 2000m, Remarks = "5 star hotel",           Status = "Pending", Timestamp = seedTimestamp, AccountId = 204, RequesterId = 104 },
            new PaymentRequest { Id = 403, Amount = 5000m, Remarks = "Holiday session prices", Status = "Pending", Timestamp = seedTimestamp, AccountId = 203, RequesterId = 103 }
        );
    }
}
