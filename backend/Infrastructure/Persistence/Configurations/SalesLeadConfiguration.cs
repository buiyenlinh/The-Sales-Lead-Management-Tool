using backend.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Infrastructure.Persistence.Configurations;

public sealed class SalesLeadConfiguration : IEntityTypeConfiguration<SalesLead>
{
    public void Configure(EntityTypeBuilder<SalesLead> builder)
    {
        builder.ToTable("SalesLeads");
        builder.HasKey(salesLead => salesLead.Id);

        builder.Property(salesLead => salesLead.CustomerName)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(salesLead => salesLead.Email)
            .HasMaxLength(254);

        builder.Property(salesLead => salesLead.Phone)
            .HasMaxLength(30);

        builder.Property(salesLead => salesLead.Message)
            .HasMaxLength(2000);

        builder.Property(salesLead => salesLead.CreatedAt)
            .IsRequired()
            .HasColumnType("datetime2");

        builder.Property(salesLead => salesLead.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .HasDefaultValue(SalesLeadStatus.New)
            .IsRequired();

        builder.Property(salesLead => salesLead.RowVersion)
            .IsRowVersion();

        builder.HasIndex(salesLead => salesLead.CreatedAt);

        builder.HasData(
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000001"), CustomerName = "Nguyen Minh Anh", Email = "minh.anh@example.com", Phone = "0901000001", Message = "Interested in a product demo.", CreatedAt = new DateTime(2025, 1, 5, 9, 0, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000002"), CustomerName = "Tran Quoc Bao", Email = "quoc.bao@example.com", Phone = "0901000002", Message = "Please send pricing details.", CreatedAt = new DateTime(2025, 1, 7, 10, 30, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000003"), CustomerName = "Le Thu Ha", Email = "thu.ha@example.com", Phone = "0901000003", Message = "Looking for an enterprise plan.", CreatedAt = new DateTime(2025, 1, 10, 14, 15, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000004"), CustomerName = "Pham Gia Huy", Email = "gia.huy@example.com", Phone = "0901000004", Message = "Requested a callback next week.", CreatedAt = new DateTime(2025, 1, 12, 8, 45, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000005"), CustomerName = "Vo Ngoc Linh", Email = "ngoc.linh@example.com", Phone = "0901000005", Message = "Interested in integration options.", CreatedAt = new DateTime(2025, 1, 15, 11, 0, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000006"), CustomerName = "Dang Tuan Kiet", Email = "tuan.kiet@example.com", Phone = "0901000006", Message = "Asked for a trial account.", CreatedAt = new DateTime(2025, 1, 18, 13, 30, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000007"), CustomerName = "Bui Khanh Vy", Email = "khanh.vy@example.com", Phone = "0901000007", Message = "Needs a solution for a small team.", CreatedAt = new DateTime(2025, 1, 20, 15, 0, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000008"), CustomerName = "Hoang Duc Thinh", Email = "duc.thinh@example.com", Phone = "0901000008", Message = "Requested a product brochure.", CreatedAt = new DateTime(2025, 1, 22, 9, 20, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000009"), CustomerName = "Do Phuong Thao", Email = "phuong.thao@example.com", Phone = "0901000009", Message = "Interested in a consultation.", CreatedAt = new DateTime(2025, 1, 25, 16, 10, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000010"), CustomerName = "Vu Thanh Nam", Email = "thanh.nam@example.com", Phone = "0901000010", Message = "Asked about onboarding support.", CreatedAt = new DateTime(2025, 1, 28, 10, 0, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000011"), CustomerName = "Ly Bao Ngoc", Email = "bao.ngoc@example.com", Phone = "0901000011", Message = "Looking for a custom quote.", CreatedAt = new DateTime(2025, 2, 1, 12, 0, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000012"), CustomerName = "Nguyen Thanh Tung", Email = "thanh.tung@example.com", Phone = "0901000012", Message = "Requested a call after 3 PM.", CreatedAt = new DateTime(2025, 2, 4, 14, 30, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000013"), CustomerName = "Truong My Duyen", Email = "my.duyen@example.com", Phone = "0901000013", Message = "Interested in sales automation.", CreatedAt = new DateTime(2025, 2, 7, 9, 10, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000014"), CustomerName = "Mai Hoang Long", Email = "hoang.long@example.com", Phone = "0901000014", Message = "Needs more information about reporting.", CreatedAt = new DateTime(2025, 2, 10, 11, 45, 0), Status = SalesLeadStatus.New },
            new { Id = Guid.Parse("10000000-0000-0000-0000-000000000015"), CustomerName = "Cao Yen Nhi", Email = "yen.nhi@example.com", Phone = "0901000015", Message = "Requested a follow-up meeting.", CreatedAt = new DateTime(2025, 2, 13, 15, 20, 0), Status = SalesLeadStatus.New });

        builder.HasMany(salesLead => salesLead.Activities)
            .WithOne(activity => activity.SalesLead)
            .HasForeignKey(activity => activity.SalesLeadId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
