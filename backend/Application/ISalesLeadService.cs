using backend.Application.Contracts;
using backend.Domain;

namespace backend.Application;

public interface ISalesLeadService
{
    Task<SalesLeadPageResponse> GetSalesLeadsAsync(
        int page,
        int pageSize,
        SalesLeadStatus? status,
        string? customerName,
        CancellationToken cancellationToken);
    Task<SalesLeadDetailsResponse?> GetSalesLeadAsync(Guid id, CancellationToken cancellationToken);
    Task<SalesLeadDetailsResponse> CreateSalesLeadAsync(CreateSalesLeadRequest request, CancellationToken cancellationToken);
    Task<SalesLeadActivityResponse?> CreateActivityAsync(Guid salesLeadId, CreateSalesLeadActivityRequest request, CancellationToken cancellationToken);
    Task<SalesLeadActivityResponse?> UpdateActivityAsync(Guid salesLeadId, Guid activityId, UpdateSalesLeadActivityRequest request, CancellationToken cancellationToken);
    Task<SalesLeadDetailsResponse?> CloseSalesLeadAsync(Guid salesLeadId, byte[] rowVersion, CancellationToken cancellationToken);
}
