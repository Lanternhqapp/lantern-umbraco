// Lantern Header Badge — backoffice toolbar indicator
import { LitElement, html, css } from '@umbraco-cms/backoffice/external/lit';
import { UmbElementMixin } from '@umbraco-cms/backoffice/element-api';
import { UMB_AUTH_CONTEXT } from '@umbraco-cms/backoffice/auth';

class LanternHeaderBadge extends UmbElementMixin(LitElement) {
  static properties = {
    _active: { state: true },
  };

  constructor() {
    super();
    this._active      = false;
    this._authContext = null;
  }

  connectedCallback() {
    super.connectedCallback();
    this.consumeContext(UMB_AUTH_CONTEXT, (authContext) => {
      this._authContext = authContext;
      this._checkStatus();
    });
  }

  async _checkStatus() {
    try {
      const token = await this._authContext?.getLatestToken();
      const headers = { 'Accept': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/umbraco/management/api/v1/lantern/settings', { headers });
      if (res.ok) {
        const data = await res.json();
        this._active = data.enabled === true;
      }
    } catch { /* non-critical */ }
  }

  render() {
    return html`
      <a
        href="/umbraco#/settings/lantern"
        title="Lantern — widget ${this._active ? 'active' : 'not configured'}"
        class="badge ${this._active ? 'badge--on' : 'badge--off'}"
        aria-label="Lantern settings"
      >
        <img src="/App_Plugins/Lantern/favicon-512x512.png" alt="Lantern" class="badge-logo" />
        ${this._active ? html`<span class="dot" aria-hidden="true"></span>` : nothing}
      </a>
    `;
  }

  static styles = css`
    :host { display: inline-flex; align-items: center; }

    .badge {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      border-radius: 4px;
      text-decoration: none;
      transition: background 0.1s;
    }

    .badge:hover { background: rgba(255,255,255,0.08); }

    .badge--on  .badge-logo { opacity: 1; }
    .badge--off .badge-logo { opacity: 0.4; }

    .badge-logo {
      width: 20px;
      height: 20px;
      border-radius: 3px;
      display: block;
      object-fit: cover;
      transition: opacity 0.1s;
    }

    .dot {
      position: absolute;
      top: 3px;
      right: 3px;
      width: 5px;
      height: 5px;
      background: #5e6ad2;
      border-radius: 50%;
      border: 1.5px solid #1a1a2e;
    }
  `;
}

customElements.define('lantern-header-badge', LanternHeaderBadge);
export default LanternHeaderBadge;
