namespace backend.Domain;

public sealed class SalesLeadActivity
{
    private SalesLeadActivity()
    {
    }

    internal SalesLeadActivity(Guid salesLeadId, SalesLeadActivityType type, string description)
    {
        Id = Guid.NewGuid();
        SalesLeadId = salesLeadId;
        Type = type;
        Description = description;
        CreatedAt = DateTime.Now;
    }

    public Guid Id { get; private set; }
    public Guid SalesLeadId { get; private set; }
    public SalesLeadActivityType Type { get; private set; }
    public string Description { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }
    public string? CreatedBy { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public SalesLead SalesLead { get; private set; } = null!;

    public void Update(SalesLeadActivityType type, string description)
    {
        Type = type;
        Description = description;
    }
}
