using Asp.Versioning;
using Lantern.Umbraco.Models;
using Lantern.Umbraco.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Umbraco.Cms.Api.Management.Routing;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Web.Common.Authorization;

namespace Lantern.Umbraco.Controllers;

/// <summary>
/// Management API controller that exposes Lantern settings to the backoffice.
///
/// Uses <see cref="VersionedApiBackOfficeRouteAttribute"/> (not a plain <c>[Route]</c>)
/// so Umbraco registers the endpoint as a backoffice route and runs it through the
/// OpenIddict Bearer-token authentication pipeline. A plain <c>[Route]</c> attribute
/// skips that pipeline and always returns 401.
/// </summary>
[ApiController]
[ApiVersion("1.0")]
[VersionedApiBackOfficeRoute("lantern")]
[Authorize(Policy = AuthorizationPolicies.BackOfficeAccess)]
public sealed class LanternManagementApiController(
    ILanternSettingsService settingsService,
    IKeyValueService keyValueService) : ControllerBase
{
    private const string EmbedKeyPreviewTemplate =
        """<script src="https://lanternhq.app/api/widget/script" data-key="{0}" defer></script>""";

    /// <summary>
    /// Returns the current Lantern settings including the effective embed key
    /// and a ready-to-use script tag preview.
    /// </summary>
    /// <response code="200">Settings retrieved successfully.</response>
    [HttpGet("settings")]
    [MapToApiVersion("1.0")]
    [ProducesResponseType<LanternSettingsResponseModel>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSettingsAsync(CancellationToken cancellationToken)
    {
        var embedKey = await settingsService.GetEmbedKeyAsync(cancellationToken);
        var isStoredInDb = !string.IsNullOrWhiteSpace(
            keyValueService.GetValue(LanternSettingsService.EmbedKeyStoreKey));

        var response = new LanternSettingsResponseModel
        {
            EmbedKey = embedKey,
            Enabled = await settingsService.IsEnabledAsync(cancellationToken),
            IsStoredInDatabase = isStoredInDb,
            ScriptTagPreview = string.IsNullOrWhiteSpace(embedKey)
                ? null
                : string.Format(EmbedKeyPreviewTemplate, embedKey)
        };

        return Ok(response);
    }

    /// <summary>
    /// Saves or clears the Lantern embed key in the database.
    /// </summary>
    /// <param name="model">The request body containing the embed key.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <response code="200">Key saved successfully.</response>
    /// <response code="400">Validation error.</response>
    [HttpPost("settings")]
    [MapToApiVersion("1.0")]
    [ProducesResponseType<LanternSettingsResponseModel>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SaveSettingsAsync(
        [FromBody] LanternSettingsRequestModel model,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        if (string.IsNullOrWhiteSpace(model.EmbedKey))
        {
            await settingsService.ClearEmbedKeyAsync(cancellationToken);
        }
        else
        {
            await settingsService.SetEmbedKeyAsync(model.EmbedKey, cancellationToken);
        }

        // Return the updated state.
        return await GetSettingsAsync(cancellationToken);
    }
}
