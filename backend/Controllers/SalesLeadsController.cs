using System.ComponentModel.DataAnnotations;
using backend.Application;
using backend.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/v1/sales-leads")]
public sealed class SalesLeadsController(ISalesLeadService salesLeadService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<SalesLeadPageResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<SalesLeadPageResponse>> GetSalesLeads(
        [FromQuery, Range(1, 1_000_000)] int page = 1,
        [FromQuery, Range(1, 100)] int pageSize = 10,
        [FromQuery] backend.Domain.SalesLeadStatus? status = null,
        [FromQuery] string? customerName = null,
        CancellationToken cancellationToken = default)
    {
        var response = await salesLeadService.GetSalesLeadsAsync(page, pageSize, status, customerName, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<SalesLeadDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SalesLeadDetailsResponse>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var response = await salesLeadService.GetSalesLeadAsync(id, cancellationToken);
        return response is null ? NotFound() : Ok(response);
    }

    [HttpPatch("{id:guid}/status")]
    [ProducesResponseType<SalesLeadDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SalesLeadDetailsResponse>> UpdateStatus(
        Guid id,
        [FromBody] UpdateSalesLeadStatusRequest request,
        CancellationToken cancellationToken)
    {
        if (request.Status != backend.Domain.SalesLeadStatus.Closed)
        {
            return BadRequest(new ProblemDetails { Detail = "Only the Closed status can be set manually." });
        }

        try
        {
            var response = await salesLeadService.CloseSalesLeadAsync(id, request.RowVersion, cancellationToken);
            return response is null ? NotFound() : Ok(response);
        }
        catch (InvalidOperationException exception)
        {
            return BadRequest(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpPost]
    [ProducesResponseType<SalesLeadDetailsResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<SalesLeadDetailsResponse>> CreateSalesLead(
        [FromBody] CreateSalesLeadRequest request,
        CancellationToken cancellationToken)
    {
        var response = await salesLeadService.CreateSalesLeadAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = response.Id }, response);
    }

    [HttpPost("{salesLeadId:guid}/activities")]
    [ProducesResponseType<SalesLeadActivityResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SalesLeadActivityResponse>> CreateActivity(
        Guid salesLeadId,
        [FromBody] CreateSalesLeadActivityRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await salesLeadService.CreateActivityAsync(salesLeadId, request, cancellationToken);
            if (response is null)
            {
                return NotFound();
            }

            return CreatedAtAction(nameof(GetById), new { id = salesLeadId }, response);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpPut("{salesLeadId:guid}/activities/{activityId:guid}")]
    [ProducesResponseType<SalesLeadActivityResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SalesLeadActivityResponse>> UpdateActivity(
        Guid salesLeadId,
        Guid activityId,
        [FromBody] UpdateSalesLeadActivityRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await salesLeadService.UpdateActivityAsync(salesLeadId, activityId, request, cancellationToken);
            return response is null ? NotFound() : Ok(response);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }
}
