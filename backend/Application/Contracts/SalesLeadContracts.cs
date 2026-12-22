using System.ComponentModel.DataAnnotations;
using backend.Domain;

namespace backend.Application.Contracts;

public sealed class CreateSalesLeadRequest
{
    [Required, StringLength(150, MinimumLength = 1)]
    public string CustomerName { get; init; } = string.Empty;

    [EmailAddress, StringLength(254)]
    public string? Email { get; init; }

    [StringLength(30)]
    public string? Phone { get; init; }

    [StringLength(2000)]
    public string? Message { get; init; }
}

public sealed class CreateSalesLeadActivityRequest
{
    [Required]
    public SalesLeadActivityType? Type { get; init; }

    [Required, StringLength(1000, MinimumLength = 1)]
    public string Description { get; init; } = string.Empty;

    [Required, MinLength(8), MaxLength(8)]
    public byte[] SalesLeadRowVersion { get; init; } = [];
}

public sealed class UpdateSalesLeadActivityRequest
{
    [Required]
    public SalesLeadActivityType? Type { get; init; }

    [Required, StringLength(1000, MinimumLength = 1)]
    public string Description { get; init; } = string.Empty;

    [Required, MinLength(8), MaxLength(8)]
    public byte[] RowVersion { get; init; } = [];
}

public sealed class UpdateSalesLeadStatusRequest
{
    [Required]
    public SalesLeadStatus? Status { get; init; }

    [Required, MinLength(8), MaxLength(8)]
    public byte[] RowVersion { get; init; } = [];
}

public sealed record SalesLeadListItemResponse(
    Guid Id,
    string CustomerName,
    string? Email,
    string? Phone,
    SalesLeadStatus Status,
    DateTime CreatedAt,
    byte[] RowVersion);

public sealed record SalesLeadActivityResponse(
    Guid Id,
    Guid SalesLeadId,
    SalesLeadActivityType Type,
    string Description,
    DateTime CreatedAt,
    string? CreatedBy,
    byte[] RowVersion);

public sealed record SalesLeadDetailsResponse(
    Guid Id,
    string CustomerName,
    string? Email,
    string? Phone,
    string? Message,
    SalesLeadStatus Status,
    DateTime CreatedAt,
    IReadOnlyList<SalesLeadActivityResponse> Activities,
    byte[] RowVersion);

public sealed record SalesLeadPageResponse(
    IReadOnlyList<SalesLeadListItemResponse> Items,
    int Page,
    int PageSize,
    int TotalCount);
