using backend.Application.Contracts;
using backend.Domain;
using backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace backend.Application;

public sealed class SalesLeadService(SalesLeadDbContext dbContext) : ISalesLeadService
{
    public async Task<SalesLeadPageResponse> GetSalesLeadsAsync(
        int page,
        int pageSize,
        SalesLeadStatus? status,
        string? customerName,
        CancellationToken cancellationToken)
    {
        var salesLeads = dbContext.SalesLeads.AsNoTracking();
        if (status.HasValue)
        {
            salesLeads = salesLeads.Where(salesLead => salesLead.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(customerName))
        {
            var searchTerm = customerName.Trim().ToLower();
            salesLeads = salesLeads.Where(salesLead => salesLead.CustomerName.ToLower().Contains(searchTerm));
        }

        var totalCount = await salesLeads.CountAsync(cancellationToken);
        var items = await salesLeads
            .OrderByDescending(salesLead => salesLead.CreatedAt)
            .ThenBy(salesLead => salesLead.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(salesLead => new SalesLeadListItemResponse(
                salesLead.Id,
                salesLead.CustomerName,
                salesLead.Email,
                salesLead.Phone,
                salesLead.Status,
                salesLead.CreatedAt,
                salesLead.RowVersion))
            .ToListAsync(cancellationToken);

        return new SalesLeadPageResponse(items, page, pageSize, totalCount);
    }

    public async Task<SalesLeadDetailsResponse?> GetSalesLeadAsync(Guid id, CancellationToken cancellationToken)
    {
        var salesLead = await dbContext.SalesLeads
            .AsNoTracking()
            .Include(item => item.Activities)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);

        return salesLead is null ? null : ToDetailsResponse(salesLead);
    }

    public async Task<SalesLeadDetailsResponse> CreateSalesLeadAsync(CreateSalesLeadRequest request, CancellationToken cancellationToken)
    {
        var salesLead = new SalesLead(
            request.CustomerName.Trim(),
            NormalizeOptional(request.Email),
            NormalizeOptional(request.Phone),
            NormalizeOptional(request.Message));

        dbContext.SalesLeads.Add(salesLead);
        await dbContext.SaveChangesAsync(cancellationToken);

        return ToDetailsResponse(salesLead);
    }

    public async Task<SalesLeadActivityResponse?> CreateActivityAsync(
        Guid salesLeadId,
        CreateSalesLeadActivityRequest request,
        CancellationToken cancellationToken)
    {
        var salesLead = await dbContext.SalesLeads
            .SingleOrDefaultAsync(item => item.Id == salesLeadId, cancellationToken);

        if (salesLead is null)
        {
            return null;
        }

        var activity = salesLead.AddActivity(request.Type!.Value, request.Description.Trim());
        dbContext.SalesLeadActivities.Add(activity);
        dbContext.Entry(salesLead).Property(item => item.RowVersion).OriginalValue = request.SalesLeadRowVersion;
        dbContext.Entry(salesLead).Property(item => item.Status).IsModified = true;
        await dbContext.SaveChangesAsync(cancellationToken);

        return ToActivityResponse(activity);
    }

    public async Task<SalesLeadActivityResponse?> UpdateActivityAsync(
        Guid salesLeadId,
        Guid activityId,
        UpdateSalesLeadActivityRequest request,
        CancellationToken cancellationToken)
    {
        var activity = await dbContext.SalesLeadActivities
            .SingleOrDefaultAsync(
                item => item.Id == activityId && item.SalesLeadId == salesLeadId,
                cancellationToken);

        if (activity is null)
        {
            return null;
        }

        var salesLead = await dbContext.SalesLeads
            .SingleAsync(item => item.Id == salesLeadId, cancellationToken);
        if (salesLead.Status == SalesLeadStatus.Closed)
        {
            throw new InvalidOperationException("Activities cannot be edited on a closed sales lead.");
        }

        activity.Update(request.Type!.Value, request.Description.Trim());
        dbContext.Entry(activity).Property(item => item.RowVersion).OriginalValue = request.RowVersion;
        await dbContext.SaveChangesAsync(cancellationToken);

        return ToActivityResponse(activity);
    }

    public async Task<SalesLeadDetailsResponse?> CloseSalesLeadAsync(
        Guid salesLeadId,
        byte[] rowVersion,
        CancellationToken cancellationToken)
    {
        var salesLead = await dbContext.SalesLeads
            .Include(item => item.Activities)
            .SingleOrDefaultAsync(item => item.Id == salesLeadId, cancellationToken);

        if (salesLead is null)
        {
            return null;
        }

        dbContext.Entry(salesLead).Property(item => item.RowVersion).OriginalValue = rowVersion;
        salesLead.Close();
        await dbContext.SaveChangesAsync(cancellationToken);

        return ToDetailsResponse(salesLead);
    }

    private static SalesLeadDetailsResponse ToDetailsResponse(SalesLead salesLead)
    {
        var activities = salesLead.Activities
            .OrderByDescending(activity => activity.CreatedAt)
            .ThenByDescending(activity => activity.Id)
            .Select(ToActivityResponse)
            .ToList();

        return new SalesLeadDetailsResponse(
            salesLead.Id,
            salesLead.CustomerName,
            salesLead.Email,
            salesLead.Phone,
            salesLead.Message,
            salesLead.Status,
            salesLead.CreatedAt,
            activities,
            salesLead.RowVersion);
    }

    private static SalesLeadActivityResponse ToActivityResponse(SalesLeadActivity activity) => new(
        activity.Id,
        activity.SalesLeadId,
        activity.Type,
        activity.Description,
        activity.CreatedAt,
        activity.CreatedBy,
        activity.RowVersion);

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
