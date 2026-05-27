using Lantern.Umbraco.Configuration;
using Microsoft.Extensions.Options;
using Umbraco.Cms.Core.Services;

namespace Lantern.Umbraco.Services;

/// <inheritdoc />
internal sealed class LanternSettingsService(
    IKeyValueService keyValueService,
    IOptionsMonitor<LanternSettings> optionsMonitor) : ILanternSettingsService
{
    // Key used in Umbraco's cms_keyValue table.
    internal const string EmbedKeyStoreKey = "Lantern.EmbedKey";

    /// <inheritdoc />
    public Task<string?> GetEmbedKeyAsync(CancellationToken cancellationToken = default)
    {
        // Database value wins; fall back to appsettings.json.
        var dbValue = keyValueService.GetValue(EmbedKeyStoreKey);
        if (!string.IsNullOrWhiteSpace(dbValue))
            return Task.FromResult<string?>(dbValue);

        var configValue = optionsMonitor.CurrentValue.EmbedKey;
        return Task.FromResult(string.IsNullOrWhiteSpace(configValue) ? null : configValue);
    }

    /// <inheritdoc />
    public Task SetEmbedKeyAsync(string embedKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(embedKey))
            throw new ArgumentException("Embed key cannot be empty.", nameof(embedKey));

        keyValueService.SetValue(EmbedKeyStoreKey, embedKey.Trim());
        return Task.CompletedTask;
    }

    /// <inheritdoc />
    public Task ClearEmbedKeyAsync(CancellationToken cancellationToken = default)
    {
        keyValueService.SetValue(EmbedKeyStoreKey, string.Empty);
        return Task.CompletedTask;
    }

    /// <inheritdoc />
    public async Task<bool> IsEnabledAsync(CancellationToken cancellationToken = default)
    {
        if (!optionsMonitor.CurrentValue.Enabled)
            return false;

        var key = await GetEmbedKeyAsync(cancellationToken);
        return !string.IsNullOrWhiteSpace(key);
    }
}
