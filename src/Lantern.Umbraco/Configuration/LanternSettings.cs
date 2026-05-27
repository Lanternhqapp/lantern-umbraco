namespace Lantern.Umbraco.Configuration;

/// <summary>
/// Strongly-typed configuration for the Lantern package.
/// Bind from appsettings.json under the "Lantern" key, or manage
/// the embed key at runtime through the Lantern backoffice dashboard.
/// </summary>
/// <example>
/// appsettings.json:
/// {
///   "Lantern": {
///     "EmbedKey": "your-embed-key-here",
///     "Enabled": true,
///     "ExcludedPaths": ["/health", "/robots.txt"]
///   }
/// }
/// </example>
public sealed class LanternSettings
{
    /// <summary>Configuration section name.</summary>
    public const string SectionName = "Lantern";

    /// <summary>
    /// The embed key provided by lanternhq.app. When set here it acts as a
    /// read-only default; the value saved through the backoffice takes precedence.
    /// </summary>
    public string? EmbedKey { get; set; }

    /// <summary>
    /// Set to <c>false</c> to disable widget injection site-wide without removing
    /// the embed key. Defaults to <c>true</c>.
    /// </summary>
    public bool Enabled { get; set; } = true;

    /// <summary>
    /// Optional list of path prefixes that should be excluded from widget injection
    /// (e.g. "/health", "/api"). Comparison is case-insensitive.
    /// </summary>
    public List<string> ExcludedPaths { get; set; } = [];
}
