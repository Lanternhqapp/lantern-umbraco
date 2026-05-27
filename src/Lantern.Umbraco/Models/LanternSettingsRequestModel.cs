using System.ComponentModel.DataAnnotations;

namespace Lantern.Umbraco.Models;

/// <summary>Request payload to update the Lantern embed key.</summary>
public sealed class LanternSettingsRequestModel
{
    /// <summary>
    /// The Lantern embed key. Must not be empty. Pass an empty string or omit the
    /// property to clear the stored key (the appsettings.json fallback still applies).
    /// </summary>
    [MaxLength(512)]
    public string? EmbedKey { get; init; }
}
