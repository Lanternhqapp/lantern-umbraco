using Lantern.Umbraco.Configuration;
using Lantern.Umbraco.Middleware;
using Lantern.Umbraco.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;

namespace Lantern.Umbraco.Composers;

/// <summary>
/// Umbraco composer that wires up all Lantern services and the widget middleware.
/// </summary>
public sealed class LanternComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
    {
        // Bind appsettings.json "Lantern" section to strongly-typed options.
        builder.Services
            .AddOptions<LanternSettings>()
            .BindConfiguration(LanternSettings.SectionName)
            .ValidateDataAnnotations();

        // Register the settings service as a scoped service so it participates in
        // the same lifetime as Umbraco's IKeyValueService.
        builder.Services.AddScoped<ILanternSettingsService, LanternSettingsService>();

        // IStartupFilter wraps the entire pipeline so LanternWidgetMiddleware sits
        // at the outermost layer and can buffer Response.Body before Umbraco writes to it.
        builder.Services.AddTransient<Microsoft.AspNetCore.Hosting.IStartupFilter, LanternPipelineFilter>();
    }
}

/// <summary>
/// Uses <see cref="Microsoft.AspNetCore.Hosting.IStartupFilter"/> to wrap the entire
/// ASP.NET Core pipeline with the Lantern widget middleware.
///
/// The middleware must be registered <em>before</em> <c>next(app)</c> so that it sits
/// at the outermost layer of the pipeline. Only from that position can it replace
/// <c>context.Response.Body</c> with a buffer <em>before</em> calling the inner
/// pipeline — which is what lets it intercept the HTML that Umbraco writes.
///
/// If added <em>after</em> <c>next(app)</c>, the middleware would land after
/// <c>UseEndpoints</c>. <c>UseEndpoints</c> is terminal: it executes the matched
/// endpoint (Umbraco's content delivery) and writes directly to the original
/// <c>Response.Body</c> without calling <c>next</c>, so the Lantern middleware would
/// never be reached for real pages.
/// </summary>
internal sealed class LanternPipelineFilter : Microsoft.AspNetCore.Hosting.IStartupFilter
{
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next)
        => app =>
        {
            // Must come BEFORE next(app) to wrap the full pipeline.
            app.UseMiddleware<LanternWidgetMiddleware>();
            next(app);
        };
}
