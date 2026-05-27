namespace Lantern.Umbraco.Services;

/// <summary>
/// Provides access to the Lantern embed key and widget settings.
/// The database value (set through the backoffice) takes precedence over
/// the appsettings.json value, which acts as a static fallback.
/// </summary>
public interface ILanternSettingsService
{
    /// <summary>
    /// Returns the effective embed key, preferring the database-stored value
    /// over the appsettings.json fallback. Returns <c>null</c> when not configured.
    /// </summary>
    Task<string?> GetEmbedKeyAsync(CancellationToken cancellationToken = default);

    /// <summary>Persists the embed key to the Umbraco key-value store.</summary>
    Task SetEmbedKeyAsync(string embedKey, CancellationToken cancellationToken = default);

    /// <summary>Removes the database-stored embed key (appsettings fallback still applies).</summary>
    Task ClearEmbedKeyAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns <c>true</c> when the widget should be injected, i.e.
    /// <see cref="LanternSettings.Enabled"/> is <c>true</c> AND an embed key is present.
    /// </summary>
    Task<bool> IsEnabledAsync(CancellationToken cancellationToken = default);
}
