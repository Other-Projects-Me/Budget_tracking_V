using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace WalletPay.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSeedData : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Projects",
                columns: new[] { "Id", "Name", "Status", "TotalBudget" },
                values: new object[] { 1, "Trip", "Active", 75000m });

            migrationBuilder.InsertData(
                table: "Users",
                columns: new[] { "Id", "Email", "Name", "PasswordHash", "Role" },
                values: new object[,]
                {
                    { 101, "rakesh@example.com", "Rakesh", "a109e36947ad56de1dca1cc49f0ef8ac9ad9a7b1aa0df41fb3c4cb73c1ff01ea", "Project Admin" },
                    { 102, "siri@example.com", "Siri", "a109e36947ad56de1dca1cc49f0ef8ac9ad9a7b1aa0df41fb3c4cb73c1ff01ea", "Account Manager" },
                    { 103, "arvind@example.com", "Arvind", "a109e36947ad56de1dca1cc49f0ef8ac9ad9a7b1aa0df41fb3c4cb73c1ff01ea", "Account Manager" },
                    { 104, "navya@example.com", "Navya", "a109e36947ad56de1dca1cc49f0ef8ac9ad9a7b1aa0df41fb3c4cb73c1ff01ea", "Account Manager" }
                });

            migrationBuilder.InsertData(
                table: "Accounts",
                columns: new[] { "Id", "Balance", "Name", "ProjectId" },
                values: new object[,]
                {
                    { 201, 17000m, "Master", 1 },
                    { 202, 10000m, "Food & Beverages", 1 },
                    { 203, 4000m, "Travel", 1 },
                    { 204, 4000m, "Accomodation", 1 }
                });

            migrationBuilder.InsertData(
                table: "ProjectAdmins",
                columns: new[] { "ProjectId", "UserId" },
                values: new object[] { 1, 101 });

            migrationBuilder.InsertData(
                table: "AccountManagers",
                columns: new[] { "AccountId", "UserId" },
                values: new object[,]
                {
                    { 201, 101 },
                    { 202, 102 },
                    { 203, 103 },
                    { 204, 104 }
                });

            migrationBuilder.InsertData(
                table: "PaymentRequests",
                columns: new[] { "Id", "AccountId", "Amount", "Remarks", "RequesterId", "Status", "Timestamp" },
                values: new object[,]
                {
                    { 401, 202, 1000m, "Party", 102, "Pending", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 402, 204, 2000m, "5 star hotel", 104, "Pending", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 403, 203, 5000m, "Holiday session prices", 103, "Pending", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "AccountManagers",
                keyColumns: new[] { "AccountId", "UserId" },
                keyValues: new object[] { 201, 101 });

            migrationBuilder.DeleteData(
                table: "AccountManagers",
                keyColumns: new[] { "AccountId", "UserId" },
                keyValues: new object[] { 202, 102 });

            migrationBuilder.DeleteData(
                table: "AccountManagers",
                keyColumns: new[] { "AccountId", "UserId" },
                keyValues: new object[] { 203, 103 });

            migrationBuilder.DeleteData(
                table: "AccountManagers",
                keyColumns: new[] { "AccountId", "UserId" },
                keyValues: new object[] { 204, 104 });

            migrationBuilder.DeleteData(
                table: "PaymentRequests",
                keyColumn: "Id",
                keyValue: 401);

            migrationBuilder.DeleteData(
                table: "PaymentRequests",
                keyColumn: "Id",
                keyValue: 402);

            migrationBuilder.DeleteData(
                table: "PaymentRequests",
                keyColumn: "Id",
                keyValue: 403);

            migrationBuilder.DeleteData(
                table: "ProjectAdmins",
                keyColumns: new[] { "ProjectId", "UserId" },
                keyValues: new object[] { 1, 101 });

            migrationBuilder.DeleteData(
                table: "Accounts",
                keyColumn: "Id",
                keyValue: 201);

            migrationBuilder.DeleteData(
                table: "Accounts",
                keyColumn: "Id",
                keyValue: 202);

            migrationBuilder.DeleteData(
                table: "Accounts",
                keyColumn: "Id",
                keyValue: 203);

            migrationBuilder.DeleteData(
                table: "Accounts",
                keyColumn: "Id",
                keyValue: 204);

            migrationBuilder.DeleteData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 101);

            migrationBuilder.DeleteData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 102);

            migrationBuilder.DeleteData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 103);

            migrationBuilder.DeleteData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 104);

            migrationBuilder.DeleteData(
                table: "Projects",
                keyColumn: "Id",
                keyValue: 1);
        }
    }
}
