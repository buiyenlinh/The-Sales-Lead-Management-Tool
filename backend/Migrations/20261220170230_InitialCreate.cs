using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SalesLeads",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CustomerName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Message = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "New"),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SalesLeads", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SalesLeadActivities",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SalesLeadId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SalesLeadActivities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SalesLeadActivities_SalesLeads_SalesLeadId",
                        column: x => x.SalesLeadId,
                        principalTable: "SalesLeads",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "SalesLeads",
                columns: new[] { "Id", "CreatedAt", "CustomerName", "Email", "Message", "Phone" },
                values: new object[,]
                {
                    { new Guid("10000000-0000-0000-0000-000000000001"), new DateTime(2025, 1, 5, 9, 0, 0, 0, DateTimeKind.Unspecified), "Nguyen Minh Anh", "minh.anh@example.com", "Interested in a product demo.", "0901000001" },
                    { new Guid("10000000-0000-0000-0000-000000000002"), new DateTime(2025, 1, 7, 10, 30, 0, 0, DateTimeKind.Unspecified), "Tran Quoc Bao", "quoc.bao@example.com", "Please send pricing details.", "0901000002" },
                    { new Guid("10000000-0000-0000-0000-000000000003"), new DateTime(2025, 1, 10, 14, 15, 0, 0, DateTimeKind.Unspecified), "Le Thu Ha", "thu.ha@example.com", "Looking for an enterprise plan.", "0901000003" },
                    { new Guid("10000000-0000-0000-0000-000000000004"), new DateTime(2025, 1, 12, 8, 45, 0, 0, DateTimeKind.Unspecified), "Pham Gia Huy", "gia.huy@example.com", "Requested a callback next week.", "0901000004" },
                    { new Guid("10000000-0000-0000-0000-000000000005"), new DateTime(2025, 1, 15, 11, 0, 0, 0, DateTimeKind.Unspecified), "Vo Ngoc Linh", "ngoc.linh@example.com", "Interested in integration options.", "0901000005" },
                    { new Guid("10000000-0000-0000-0000-000000000006"), new DateTime(2025, 1, 18, 13, 30, 0, 0, DateTimeKind.Unspecified), "Dang Tuan Kiet", "tuan.kiet@example.com", "Asked for a trial account.", "0901000006" },
                    { new Guid("10000000-0000-0000-0000-000000000007"), new DateTime(2025, 1, 20, 15, 0, 0, 0, DateTimeKind.Unspecified), "Bui Khanh Vy", "khanh.vy@example.com", "Needs a solution for a small team.", "0901000007" },
                    { new Guid("10000000-0000-0000-0000-000000000008"), new DateTime(2025, 1, 22, 9, 20, 0, 0, DateTimeKind.Unspecified), "Hoang Duc Thinh", "duc.thinh@example.com", "Requested a product brochure.", "0901000008" },
                    { new Guid("10000000-0000-0000-0000-000000000009"), new DateTime(2025, 1, 25, 16, 10, 0, 0, DateTimeKind.Unspecified), "Do Phuong Thao", "phuong.thao@example.com", "Interested in a consultation.", "0901000009" },
                    { new Guid("10000000-0000-0000-0000-000000000010"), new DateTime(2025, 1, 28, 10, 0, 0, 0, DateTimeKind.Unspecified), "Vu Thanh Nam", "thanh.nam@example.com", "Asked about onboarding support.", "0901000010" },
                    { new Guid("10000000-0000-0000-0000-000000000011"), new DateTime(2025, 2, 1, 12, 0, 0, 0, DateTimeKind.Unspecified), "Ly Bao Ngoc", "bao.ngoc@example.com", "Looking for a custom quote.", "0901000011" },
                    { new Guid("10000000-0000-0000-0000-000000000012"), new DateTime(2025, 2, 4, 14, 30, 0, 0, DateTimeKind.Unspecified), "Nguyen Thanh Tung", "thanh.tung@example.com", "Requested a call after 3 PM.", "0901000012" },
                    { new Guid("10000000-0000-0000-0000-000000000013"), new DateTime(2025, 2, 7, 9, 10, 0, 0, DateTimeKind.Unspecified), "Truong My Duyen", "my.duyen@example.com", "Interested in sales automation.", "0901000013" },
                    { new Guid("10000000-0000-0000-0000-000000000014"), new DateTime(2025, 2, 10, 11, 45, 0, 0, DateTimeKind.Unspecified), "Mai Hoang Long", "hoang.long@example.com", "Needs more information about reporting.", "0901000014" },
                    { new Guid("10000000-0000-0000-0000-000000000015"), new DateTime(2025, 2, 13, 15, 20, 0, 0, DateTimeKind.Unspecified), "Cao Yen Nhi", "yen.nhi@example.com", "Requested a follow-up meeting.", "0901000015" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_SalesLeadActivities_SalesLeadId_CreatedAt_Id",
                table: "SalesLeadActivities",
                columns: new[] { "SalesLeadId", "CreatedAt", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_SalesLeads_CreatedAt",
                table: "SalesLeads",
                column: "CreatedAt");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SalesLeadActivities");

            migrationBuilder.DropTable(
                name: "SalesLeads");
        }
    }
}
