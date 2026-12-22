namespace backend.Domain;

public sealed class SalesLead
{
    private SalesLead()
    {
    }

    public SalesLead(string customerName, string? email, string? phone, string? message)
    {
        Id = Guid.NewGuid();
        CustomerName = customerName;
        Email = email;
        Phone = phone;
        Message = message;
        CreatedAt = DateTime.Now;
        Status = SalesLeadStatus.New;
    }

    public Guid Id { get; private set; }
    public string CustomerName { get; private set; } = string.Empty;
    public string? Email { get; private set; }
    public string? Phone { get; private set; }
    public string? Message { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public SalesLeadStatus Status { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public ICollection<SalesLeadActivity> Activities { get; private set; } = new List<SalesLeadActivity>();

    public SalesLeadActivity AddActivity(SalesLeadActivityType type, string description)
    {
        if (Status == SalesLeadStatus.Closed)
        {
            throw new InvalidOperationException("Activities cannot be added to a closed sales lead.");
        }

        Status = SalesLeadStatus.InProgress;
        var activity = new SalesLeadActivity(Id, type, description);
        Activities.Add(activity);
        return activity;
    }

    public void Close()
    {
        if (Status != SalesLeadStatus.InProgress)
        {
            throw new InvalidOperationException("Only an in-progress sales lead can be closed.");
        }

        Status = SalesLeadStatus.Closed;
    }
}
