using Lantern.Umbraco.Configuration;
using Lantern.Umbraco.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using System.Text;

namespace Lantern.Umbraco.Middleware;

/// <summary>
/// ASP.NET Core middleware that buffers HTML responses and injects the Lantern
/// widget script tag immediately before <c>&lt;/body&gt;</c>.
///
/// Injection is skipped for:
/// <list type="bullet">
///   <item>Non-HTML responses (checked via Content-Type)</item>
///   <item>Requests to the Umbraco backoffice (<c>/umbraco</c> prefix)</item>
///   <item>Requests to configured <see cref="LanternSettings.ExcludedPaths"/></item>
///   <item>When <see cref="LanternSettings.Enabled"/> is <c>false</c></item>
///   <item>When no embed key has been configured</item>
/// </list>
/// </summary>
internal sealed class LanternWidgetMiddleware(
    RequestDelegate next,
    IOptionsMonitor<LanternSettings> optionsMonitor)
{
    // Umbraco backoffice base path — always skip.
    private const string BackOfficePath = "/umbraco";

    public async Task InvokeAsync(HttpContext context)
    {
        // Fast path: skip backoffice and configured exclusions before buffering.
        if (ShouldSkipRequest(context))
        {
            await next(context);
            return;
        }

        var originalBody = context.Response.Body;
        using var buffer = new MemoryStream();
        context.Response.Body = buffer;

        try
        {
            await next(context);
        }
        finally
        {
            context.Response.Body = originalBody;
        }

        buffer.Seek(0, SeekOrigin.Begin);

        // Only inject into HTML responses.
        var contentType = context.Response.ContentType;
        if (contentType is not null &&
            contentType.Contains("text/html", StringComparison.OrdinalIgnoreCase))
        {
            // Resolve the scoped settings service from the per-request scope,
            // not from the root provider (which would throw for scoped services).
            var settingsService = context.RequestServices.GetRequiredService<ILanternSettingsService>();
            await InjectScriptAsync(context, buffer, originalBody, settingsService);
        }
        else
        {
            // Not HTML — stream the buffer straight through.
            buffer.Seek(0, SeekOrigin.Begin);
            await buffer.CopyToAsync(originalBody);
        }
    }

    private async Task InjectScriptAsync(
        HttpContext context,
        MemoryStream buffer,
        Stream originalBody,
        ILanternSettingsService settingsService)
    {
        var embedKey = await settingsService.GetEmbedKeyAsync(context.RequestAborted);

        if (string.IsNullOrWhiteSpace(embedKey) ||
            !optionsMonitor.CurrentValue.Enabled)
        {
            // No key / disabled — pass through unmodified.
            buffer.Seek(0, SeekOrigin.Begin);
            await buffer.CopyToAsync(originalBody);
            return;
        }

        using var reader = new StreamReader(buffer, Encoding.UTF8, detectEncodingFromByteOrderMarks: true, leaveOpen: true);
        var html = await reader.ReadToEndAsync(context.RequestAborted);

        var closingBodyIndex = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        if (closingBodyIndex < 0)
        {
            // No </body> tag found — write through unmodified.
            var raw = Encoding.UTF8.GetBytes(html);
            context.Response.ContentLength = raw.Length;
            await originalBody.WriteAsync(raw, context.RequestAborted);
            return;
        }

        // Build the script tag. We HTML-encode the key to prevent XSS in edge cases
        // where the key comes from user input, even though it's admin-controlled.
        var safeKey = System.Web.HttpUtility.HtmlAttributeEncode(embedKey);
        var scriptTag =
            $"<script src=\"https://lanternhq.app/api/widget/script\" " +
            $"data-key=\"{safeKey}\" defer></script>";

        var injected = string.Concat(
            html.AsSpan(0, closingBodyIndex),
            scriptTag,
            "\n",
            html.AsSpan(closingBodyIndex));

        var bytes = Encoding.UTF8.GetBytes(injected);

        // Update Content-Length if it was set — gzip/chunked transfer won't have it.
        if (context.Response.ContentLength.HasValue)
            context.Response.ContentLength = bytes.Length;

        await originalBody.WriteAsync(bytes, context.RequestAborted);
    }

    private bool ShouldSkipRequest(HttpContext context)
    {
        var path = context.Request.Path;

        // Always skip the Umbraco backoffice.
        if (path.StartsWithSegments(BackOfficePath, StringComparison.OrdinalIgnoreCase))
            return true;

        // Skip user-configured excluded paths.
        var excludedPaths = optionsMonitor.CurrentValue.ExcludedPaths;
        if (excludedPaths is { Count: > 0 })
        {
            foreach (var excluded in excludedPaths)
            {
                if (path.StartsWithSegments(excluded, StringComparison.OrdinalIgnoreCase))
                    return true;
            }
        }

        return false;
    }
}
