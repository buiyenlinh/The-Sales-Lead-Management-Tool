using backend.Domain;
using Microsoft.EntityFrameworkCore;

namespace backend.Infrastructure.Persistence;

public sealed class SalesLeadDbContext(DbContextOptions<SalesLeadDbContext> options) : DbContext(options)
{
    public DbSet<SalesLead> SalesLeads => Set<SalesLead>();
    public DbSet<SalesLeadActivity> SalesLeadActivities => Set<SalesLeadActivity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(SalesLeadDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
