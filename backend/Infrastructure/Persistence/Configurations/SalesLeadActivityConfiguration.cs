using backend.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Infrastructure.Persistence.Configurations;

public sealed class SalesLeadActivityConfiguration : IEntityTypeConfiguration<SalesLeadActivity>
{
    public void Configure(EntityTypeBuilder<SalesLeadActivity> builder)
    {
        builder.ToTable("SalesLeadActivities");
        builder.HasKey(activity => activity.Id);

        builder.Property(activity => activity.Type)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(activity => activity.Description)
            .IsRequired()
            .HasMaxLength(1000);

        builder.Property(activity => activity.CreatedAt)
            .IsRequired()
            .HasColumnType("datetime2");

        builder.Property(activity => activity.CreatedBy)
            .HasMaxLength(100);

        builder.Property(activity => activity.RowVersion)
            .IsRowVersion();

        builder.HasIndex(activity => new { activity.SalesLeadId, activity.CreatedAt, activity.Id });
    }
}
