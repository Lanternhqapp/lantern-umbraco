# Lantern for Umbraco

[![NuGet](https://img.shields.io/nuget/v/Lantern.Umbraco.svg)](https://www.nuget.org/packages/Lantern.Umbraco/)
[![Umbraco Marketplace](https://img.shields.io/badge/Our%20Umbraco-v17-3544B1)](https://our.umbraco.com/packages/website-utilities/lantern/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Inject the [Lantern](https://lanternhq.app) bug-tracking widget into every frontend page of your Umbraco site — no template changes required. Configure your embed key right from the Umbraco backoffice.

---

## Features

- 🔑 **Backoffice settings** — paste your Lantern embed key in the **Settings → Lantern** dashboard
- ⚡ **Automatic injection** — the `<script>` tag is inserted before `</body>` on all public HTML pages via ASP.NET Core middleware
- 🛡️ **Backoffice excluded** — `/umbraco` routes are always skipped
- 📋 **Config fallback** — set `Lantern:EmbedKey` in `appsettings.json` as a static fallback (database value takes precedence)
- 🎛️ **Path exclusions** — optionally exclude specific path prefixes from injection
- 🏷️ **Header badge** — a subtle status indicator in the backoffice toolbar

---

## Requirements

| Requirement | Version |
|---|---|
| Umbraco CMS | 17.x |
| .NET | 10.0 |

---

## Installation

### NuGet Package Manager

```bash
dotnet add package Lantern.Umbraco
```

### Package Manager Console

```powershell
Install-Package Lantern.Umbraco
```

> No additional `Program.cs` or `Startup.cs` changes are needed — the composer handles everything automatically.

---

## Configuration

### Option 1: Backoffice (recommended)

1. Log into the Umbraco backoffice
2. Navigate to **Settings → Lantern**
3. Paste your embed key from [lanternhq.app](https://lanternhq.app) → *Settings → Widget*
4. Click **Save embed key**

Done — the widget is live on your site immediately.

### Option 2: appsettings.json

Add the following to your `appsettings.json` (or environment-specific variant):

```json
{
  "Lantern": {
    "EmbedKey": "your-embed-key-here"
  }
}
```

The backoffice-stored value always takes precedence over this configuration value.

### Full configuration options

```json
{
  "Lantern": {
    "EmbedKey": "your-embed-key-here",
    "Enabled": true,
    "ExcludedPaths": [
      "/health",
      "/robots.txt",
      "/sitemap.xml",
      "/api"
    ]
  }
}
```

| Property | Type | Default | Description |
|---|---|---|---|
| `EmbedKey` | `string` | `null` | Your Lantern embed key (backoffice value takes precedence) |
| `Enabled` | `bool` | `true` | Set to `false` to disable injection site-wide |
| `ExcludedPaths` | `string[]` | `[]` | Path prefixes to exclude from injection |

---

## How it works

The package registers an ASP.NET Core middleware (`LanternWidgetMiddleware`) that:

1. Buffers HTML responses (responses with `Content-Type: text/html`)
2. Finds the last `</body>` tag in the response
3. Injects `<script src="https://lanternhq.app/api/widget/script" data-key="..." defer></script>` immediately before it
4. Streams the modified response back to the client

Non-HTML responses (JSON, images, CSS, etc.), backoffice routes (`/umbraco`), and any configured `ExcludedPaths` are always passed through unmodified.

---

## Management API

The package exposes a management API used by the backoffice dashboard. You can call it directly if needed:

### Get settings

```
GET /umbraco/management/api/v1/lantern/settings
Authorization: Umbraco backoffice session
```

**Response:**
```json
{
  "embedKey": "ltrn_live_abc123",
  "enabled": true,
  "isStoredInDatabase": true,
  "scriptTagPreview": "<script src=\"https://lanternhq.app/api/widget/script\" data-key=\"ltrn_live_abc123\" defer></script>"
}
```

### Save settings

```
POST /umbraco/management/api/v1/lantern/settings
Content-Type: application/json
Authorization: Umbraco backoffice session

{
  "embedKey": "ltrn_live_abc123"
}
```

---

## Building from source

```bash
git clone https://github.com/lanternhqapp/lantern-umbraco.git
cd lantern-umbraco
dotnet build
```

### Create the NuGet package

```bash
dotnet pack src/Lantern.Umbraco/Lantern.Umbraco.csproj \
  --configuration Release \
  --output ./artifacts
```

### Publish to NuGet.org

```bash
dotnet nuget push ./artifacts/Lantern.Umbraco.1.0.0.nupkg \
  --api-key YOUR_NUGET_API_KEY \
  --source https://api.nuget.org/v3/index.json
```

---

## Our Umbraco submission

When submitting to the [Our Umbraco package repository](https://our.umbraco.com/packages/):

1. Build the NuGet package (see above)
2. Navigate to [our.umbraco.com/member/profile/packages](https://our.umbraco.com/member/profile/packages/)
3. Fill in:
   - **Package name**: Lantern
   - **NuGet package ID**: `Lantern.Umbraco`
   - **Compatible Umbraco versions**: 17+
   - **Category**: Website Utilities
   - **Tags**: bug-tracking, widget, monitoring, feedback

---

## License

MIT — see [LICENSE](LICENSE) for details.
