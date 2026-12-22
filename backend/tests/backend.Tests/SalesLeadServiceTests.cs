using backend.Application;
using backend.Application.Contracts;
using backend.Domain;
using backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace backend.Tests;

public sealed class SalesLeadServiceTests
{
    [Fact]
    public async Task CreateSalesLeadAndActivity_MovesLeadToInProgressAndPersistsActivity()
    {
        var options = CreateOptions();
        var salesLeadId = Guid.Empty;

        await using (var context = new SalesLeadDbContext(options))
        {
            var service = new SalesLeadService(context);
            var salesLead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
            {
                CustomerName = "  Alex Nguyen  ",
                Email = "alex@example.com",
                Phone = "555-0100",
                Message = "Please contact me"
            }, CancellationToken.None);

            salesLeadId = salesLead.Id;
            Assert.Equal("Alex Nguyen", salesLead.CustomerName);

            var activity = await service.CreateActivityAsync(salesLeadId, new CreateSalesLeadActivityRequest
            {
                Type = SalesLeadActivityType.Call,
                Description = "  Called customer  "
            }, CancellationToken.None);

            Assert.NotNull(activity);
            Assert.Equal("Called customer", activity.Description);
        }

        await using var verifyContext = new SalesLeadDbContext(options);
        var persistedSalesLead = await verifyContext.SalesLeads
            .Include(salesLead => salesLead.Activities)
            .SingleAsync(salesLead => salesLead.Id == salesLeadId);

        Assert.Equal(SalesLeadStatus.InProgress, persistedSalesLead.Status);
        Assert.Single(persistedSalesLead.Activities);
        Assert.Equal(SalesLeadActivityType.Call, persistedSalesLead.Activities.Single().Type);
    }

    [Fact]
    public async Task CloseSalesLeadAsync_ClosesAnInProgressLead()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        var lead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Jordan Lee"
        }, CancellationToken.None);
        await service.CreateActivityAsync(lead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Call,
            Description = "Discussed next steps"
        }, CancellationToken.None);

        var closedLead = await service.CloseSalesLeadAsync(
            lead.Id,
            lead.RowVersion,
            CancellationToken.None);

        Assert.NotNull(closedLead);
        Assert.Equal(SalesLeadStatus.Closed, closedLead.Status);
    }

    [Fact]
    public async Task CloseSalesLeadAsync_RejectsANewLead()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        var lead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Jordan Lee"
        }, CancellationToken.None);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.CloseSalesLeadAsync(
                lead.Id,
                lead.RowVersion,
                CancellationToken.None));
    }

    [Fact]
    public async Task GetSalesLeadsAsync_ReturnsRequestedPageAndTotalCount()
    {
        var options = CreateOptions();
        await using var context = new SalesLeadDbContext(options);
        var service = new SalesLeadService(context);

        for (var index = 1; index <= 3; index++)
        {
            await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
            {
                CustomerName = $"Customer {index}"
            }, CancellationToken.None);
        }

        var response = await service.GetSalesLeadsAsync(2, 2, null, null, CancellationToken.None);

        Assert.Equal(3, response.TotalCount);
        Assert.Equal(2, response.Page);
        Assert.Equal(2, response.PageSize);
        Assert.Single(response.Items);
    }

    [Fact]
    public async Task GetSalesLeadsAsync_FiltersByStatusAndPartialCustomerNameCaseInsensitively()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Sam Rivera"
        }, CancellationToken.None);
        var inProgressLead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Samantha Lee"
        }, CancellationToken.None);
        await service.CreateActivityAsync(inProgressLead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Call,
            Description = "Discussed next steps"
        }, CancellationToken.None);
        await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Taylor Morgan"
        }, CancellationToken.None);

        var response = await service.GetSalesLeadsAsync(
            1,
            10,
            SalesLeadStatus.InProgress,
            "  SAM  ",
            CancellationToken.None);

        var lead = Assert.Single(response.Items);
        Assert.Equal("Samantha Lee", lead.CustomerName);
        Assert.Equal(SalesLeadStatus.InProgress, lead.Status);
        Assert.Equal(1, response.TotalCount);
    }

    [Fact]
    public async Task CreateActivityAsync_ReturnsNullWhenLeadDoesNotExist()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);

        var response = await service.CreateActivityAsync(Guid.NewGuid(), new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Note,
            Description = "Follow-up"
        }, CancellationToken.None);

        Assert.Null(response);
    }

    [Fact]
    public async Task CreateActivityAsync_RejectsClosedLead()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        var lead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Jordan Lee"
        }, CancellationToken.None);
        await service.CreateActivityAsync(lead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Call,
            Description = "Initial call"
        }, CancellationToken.None);
        var closedLead = await service.CloseSalesLeadAsync(lead.Id, lead.RowVersion, CancellationToken.None);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.CreateActivityAsync(lead.Id, new CreateSalesLeadActivityRequest
            {
                Type = SalesLeadActivityType.Note,
                Description = "Follow-up after closure"
            }, CancellationToken.None));

        var details = await service.GetSalesLeadAsync(lead.Id, CancellationToken.None);
        Assert.NotNull(closedLead);
        Assert.Equal(SalesLeadStatus.Closed, details!.Status);
        Assert.Single(details.Activities);
    }

    [Fact]
    public async Task GetSalesLeadAsync_ReturnsActivitiesNewestFirst()
    {
        var options = CreateOptions();
        await using var context = new SalesLeadDbContext(options);
        var service = new SalesLeadService(context);

        var salesLead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Taylor"
        }, CancellationToken.None);

        await service.CreateActivityAsync(salesLead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Note,
            Description = "First"
        }, CancellationToken.None);
        await service.CreateActivityAsync(salesLead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Email,
            Description = "Second"
        }, CancellationToken.None);

        var details = await service.GetSalesLeadAsync(salesLead.Id, CancellationToken.None);

        Assert.NotNull(details);
        Assert.Equal(2, details.Activities.Count);
        Assert.Equal(
            details.Activities.OrderByDescending(activity => activity.CreatedAt).ThenByDescending(activity => activity.Id),
            details.Activities);
    }

    [Fact]
    public async Task CreateSalesLeadAsync_TrimsOptionalValuesAndUsesNewStatus()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);

        var salesLead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "  Alex Nguyen  ",
            Email = "  alex@example.com  ",
            Phone = "   ",
            Message = "  Please call  "
        }, CancellationToken.None);

        Assert.Equal("Alex Nguyen", salesLead.CustomerName);
        Assert.Equal("alex@example.com", salesLead.Email);
        Assert.Null(salesLead.Phone);
        Assert.Equal("Please call", salesLead.Message);
        Assert.Equal(SalesLeadStatus.New, salesLead.Status);
    }

    [Fact]
    public async Task GetSalesLeadAsync_ReturnsNullWhenLeadDoesNotExist()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);

        var response = await service.GetSalesLeadAsync(Guid.NewGuid(), CancellationToken.None);

        Assert.Null(response);
    }

    [Fact]
    public async Task UpdateActivityAsync_UpdatesTypeAndTrimsDescription()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        var lead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Jordan Lee"
        }, CancellationToken.None);
        var activity = await service.CreateActivityAsync(lead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Call,
            Description = "Initial call"
        }, CancellationToken.None);

        Assert.NotNull(activity);
        var updatedActivity = await service.UpdateActivityAsync(lead.Id, activity.Id, new UpdateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Email,
            Description = "  Sent follow-up  ",
            RowVersion = activity.RowVersion
        }, CancellationToken.None);

        Assert.NotNull(updatedActivity);
        Assert.Equal(SalesLeadActivityType.Email, updatedActivity.Type);
        Assert.Equal("Sent follow-up", updatedActivity.Description);
    }

    [Fact]
    public async Task UpdateActivityAsync_RejectsActivityOnClosedLead()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        var lead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Jordan Lee"
        }, CancellationToken.None);
        var activity = await service.CreateActivityAsync(lead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Call,
            Description = "Initial call"
        }, CancellationToken.None);
        Assert.NotNull(activity);
        await service.CloseSalesLeadAsync(lead.Id, lead.RowVersion, CancellationToken.None);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.UpdateActivityAsync(lead.Id, activity.Id, new UpdateSalesLeadActivityRequest
            {
                Type = SalesLeadActivityType.Email,
                Description = "Updated after closure",
                RowVersion = activity.RowVersion
            }, CancellationToken.None));

        var details = await service.GetSalesLeadAsync(lead.Id, CancellationToken.None);
        Assert.NotNull(details);
        Assert.Equal("Initial call", Assert.Single(details.Activities).Description);
    }

    [Fact]
    public async Task UpdateActivityAsync_ReturnsNullWhenActivityBelongsToAnotherLead()
    {
        await using var context = new SalesLeadDbContext(CreateOptions());
        var service = new SalesLeadService(context);
        var firstLead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "First customer"
        }, CancellationToken.None);
        var secondLead = await service.CreateSalesLeadAsync(new CreateSalesLeadRequest
        {
            CustomerName = "Second customer"
        }, CancellationToken.None);
        var activity = await service.CreateActivityAsync(firstLead.Id, new CreateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Note,
            Description = "Internal note"
        }, CancellationToken.None);

        Assert.NotNull(activity);
        var response = await service.UpdateActivityAsync(secondLead.Id, activity.Id, new UpdateSalesLeadActivityRequest
        {
            Type = SalesLeadActivityType.Email,
            Description = "Unauthorized update",
            RowVersion = activity.RowVersion
        }, CancellationToken.None);

        Assert.Null(response);
    }

    private static DbContextOptions<SalesLeadDbContext> CreateOptions() =>
        new DbContextOptionsBuilder<SalesLeadDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
}
