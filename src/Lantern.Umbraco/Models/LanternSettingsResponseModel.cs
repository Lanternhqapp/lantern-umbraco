namespace Lantern.Umbraco.Models;

/// <summary>Response payload for the Lantern settings management API.</summary>
public sealed class LanternSettingsResponseModel
{
    /// <summary>
    /// The current effective embed key, or <c>null</c> when not configured.
    /// </summary>
    public string? EmbedKey { get; init; }

    /// <summary>
    /// Indicates whether widget injection is globally enabled.
    /// </summary>
    public bool Enabled { get; init; }

    /// <summary>
    /// Indicates whether the embed key originates from the database (backoffice)
    /// vs from appsettings.json (read-only fallback).
    /// </summary>
    public bool IsStoredInDatabase { get; init; }

    /// <summary>
    /// The full script tag that will be injected, for preview purposes.
    /// <c>null</c> when no embed key is configured.
    /// </summary>
    public string? ScriptTagPreview { get; init; }
}
