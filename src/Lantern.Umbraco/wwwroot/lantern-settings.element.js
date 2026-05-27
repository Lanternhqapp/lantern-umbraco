// Lantern Settings Dashboard — Umbraco v14+ Backoffice Extension
import { LitElement, html, css, nothing } from '@umbraco-cms/backoffice/external/lit';
import { UmbElementMixin } from '@umbraco-cms/backoffice/element-api';
import { UMB_AUTH_CONTEXT } from '@umbraco-cms/backoffice/auth';

const API_BASE = '/umbraco/management/api/v1/lantern';

class LanternSettingsDashboard extends UmbElementMixin(LitElement) {
  static properties = {
    _embedKey:      { state: true },
    _draftKey:      { state: true },
    _enabled:       { state: true },
    _isFromDb:      { state: true },
    _scriptPreview: { state: true },
    _status:        { state: true }, // 'idle' | 'loading' | 'saving' | 'success' | 'error'
    _errorMessage:  { state: true },
    _showCopied:    { state: true },
  };

  constructor() {
    super();
    this._embedKey      = '';
    this._draftKey      = '';
    this._enabled       = false;
    this._isFromDb      = false;
    this._scriptPreview = null;
    this._status        = 'loading';
    this._errorMessage  = '';
    this._showCopied    = false;
    this._authContext   = null;
  }

  connectedCallback() {
    super.connectedCallback();
    this.consumeContext(UMB_AUTH_CONTEXT, (authContext) => {
      this._authContext = authContext;
      this._fetchSettings();
    });
  }

  async _getAuthHeaders() {
    const token = await this._authContext?.getLatestToken();
    return token
      ? { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
      : { 'Accept': 'application/json' };
  }

  // ─── API ────────────────────────────────────────────────────────────────────

  async _fetchSettings() {
    this._status = 'loading';
    try {
      const res = await fetch(API_BASE + '/settings', {
        headers: await this._getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this._embedKey      = data.embedKey ?? '';
      this._draftKey      = data.embedKey ?? '';
      this._enabled       = data.enabled ?? false;
      this._isFromDb      = data.isStoredInDatabase ?? false;
      this._scriptPreview = data.scriptTagPreview ?? null;
      this._status        = 'idle';
    } catch (err) {
      this._status       = 'error';
      this._errorMessage = 'Failed to load settings. ' + (err?.message ?? '');
    }
  }

  async _saveSettings() {
    this._status = 'saving';
    try {
      const res = await fetch(API_BASE + '/settings', {
        method:  'POST',
        headers: { ...await this._getAuthHeaders(), 'Content-Type': 'application/json' },
        body:    JSON.stringify({ embedKey: this._draftKey }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`HTTP ${res.status}: ${errBody}`);
      }
      const data = await res.json();
      this._embedKey      = data.embedKey ?? '';
      this._draftKey      = data.embedKey ?? '';
      this._enabled       = data.enabled ?? false;
      this._isFromDb      = data.isStoredInDatabase ?? false;
      this._scriptPreview = data.scriptTagPreview ?? null;
      this._status        = 'success';
      setTimeout(() => { if (this._status === 'success') this._status = 'idle'; }, 2500);
    } catch (err) {
      this._status       = 'error';
      this._errorMessage = 'Failed to save. ' + (err?.message ?? '');
    }
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────

  _onKeyInput(e) { this._draftKey = e.target.value; }

  async _copyPreview() {
    if (!this._scriptPreview) return;
    await navigator.clipboard.writeText(this._scriptPreview);
    this._showCopied = true;
    setTimeout(() => { this._showCopied = false; }, 2000);
  }

  _isDirty() { return this._draftKey !== this._embedKey; }

  // ─── Render ─────────────────────────────────────────────────────────────────

  render() {
    return html`
      <div class="page">
        <header class="page-header">
          <div class="brand">
            <div class="brand-mark">
              <img src="/App_Plugins/Lantern/favicon-512x512.png" alt="Lantern" class="brand-logo" />
            </div>
            <div>
              <div class="brand-name">Lantern</div>
              <div class="brand-sub">Bug tracking widget</div>
            </div>
          </div>
          <div class="status-badge ${this._enabled ? 'status--active' : 'status--inactive'}">
            <span class="status-dot"></span>
            ${this._enabled ? 'Active' : 'Not configured'}
          </div>
        </header>

        ${this._status === 'loading' ? this._renderLoading() : this._renderBody()}
      </div>
    `;
  }

  _renderLoading() {
    return html`
      <div class="loading">
        <uui-loader></uui-loader>
      </div>
    `;
  }

  _renderBody() {
    return html`
      <div class="layout">

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Embed key</div>
              <div class="card-desc">
                Find your embed key in Lantern under
                <a href="https://lanternhq.app" target="_blank" rel="noopener">Settings → Widget</a>.
              </div>
            </div>
            ${this._isFromDb
              ? html`<span class="tag tag--db">Database</span>`
              : html`<span class="tag tag--config">Config</span>`}
          </div>

          <div class="field">
            <uui-input
              type="text"
              placeholder="ltrn_live_…"
              .value=${this._draftKey}
              @input=${this._onKeyInput}
              label="Embed key"
              ?disabled=${this._status === 'saving'}
              class="input-full"
            ></uui-input>
          </div>

          ${this._status === 'error' ? html`
            <div class="alert alert--error" role="alert">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
              </svg>
              ${this._errorMessage}
            </div>
          ` : nothing}

          ${this._status === 'success' ? html`
            <div class="alert alert--success" role="status">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
              </svg>
              Embed key saved.
            </div>
          ` : nothing}

          <div class="actions">
            <uui-button
              look="primary"
              label="Save"
              ?disabled=${!this._isDirty() || this._status === 'saving'}
              ?loading=${this._status === 'saving'}
              @click=${this._saveSettings}
              class="btn-brand"
            >
              ${this._status === 'saving' ? 'Saving…' : 'Save'}
            </uui-button>
            ${this._isDirty() ? html`
              <uui-button
                look="secondary"
                label="Discard"
                @click=${() => { this._draftKey = this._embedKey; }}
                ?disabled=${this._status === 'saving'}
              >Discard</uui-button>
            ` : nothing}
          </div>
        </div>

        ${this._scriptPreview ? html`
          <div class="card">
            <div class="card-title" style="margin-bottom:10px">Script preview</div>
            <div class="code-block">
              <code>${this._scriptPreview}</code>
              <button
                class="copy-btn ${this._showCopied ? 'copy-btn--copied' : ''}"
                @click=${this._copyPreview}
                title="Copy to clipboard"
              >
                ${this._showCopied
                  ? html`<svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg> Copied`
                  : html`<svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor"><path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"/><path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z"/></svg> Copy`}
              </button>
            </div>
            <p class="hint">Injected before <code>&lt;/body&gt;</code> on every public page. No template changes needed.</p>
          </div>
        ` : nothing}

        <div class="card card--flat">
          <div class="card-title" style="margin-bottom:4px">How to get started</div>
          <p class="card-intro">Lantern is a bug tracking tool for agencies. Each client you manage has their own unique embed key — this package embeds the Lantern widget on your Umbraco site so that logged-in backoffice users can report bugs directly from the frontend, invisible to regular visitors.</p>
          <ol class="steps">
            <li>
              <span class="step-n">1</span>
              <span>Sign in to <a href="https://lanternhq.app" target="_blank" rel="noopener">lanternhq.app</a> and open the <strong>Client</strong> whose site this is.</span>
            </li>
            <li>
              <span class="step-n">2</span>
              <span>Copy their unique embed key from the Client page.</span>
            </li>
            <li>
              <span class="step-n">3</span>
              <span>Paste it in the field above and click <strong>Save</strong>.</span>
            </li>
            <li>
              <span class="step-n">4</span>
              <span>The floating bug report button will now appear on the frontend for any logged-in Umbraco backoffice user — invisible to regular site visitors.</span>
            </li>
          </ol>
          <div class="note">
            <strong>Advanced:</strong> you can also set <code>Lantern:EmbedKey</code> in <code>appsettings.json</code> as a fallback. The database value always takes precedence.
          </div>
        </div>

      </div>
    `;
  }

  // ─── Styles ─────────────────────────────────────────────────────────────────

  static styles = css`
    :host {
      display: block;
      --brand:        #5e6ad2;
      --brand-hover:  #4f5bbf;
      --brand-light:  #eef0fb;
      --brand-border: #c7cbef;

      --bg:           #f4f4f5;
      --surface:      #ffffff;
      --border:       #e4e4e7;
      --text:         #18181b;
      --text-muted:   #71717a;
      --text-faint:   #a1a1aa;

      --success:      #16a34a;
      --success-bg:   #f0fdf4;
      --success-bd:   #bbf7d0;
      --error:        #dc2626;
      --error-bg:     #fef2f2;
      --error-bd:     #fecaca;

      --r:  4px;

      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 13px;
      color: var(--text);
      line-height: 1.5;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    a { color: var(--brand); text-decoration: none; }
    a:hover { text-decoration: underline; }

    code {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 0.85em;
      background: var(--bg);
      border: 1px solid var(--border);
      padding: 1px 4px;
      border-radius: 3px;
    }

    /* ── Page ───────────────────────────────────────────────── */
    .page {
      max-width: 800px;
      padding: 28px 24px 56px;
    }

    /* ── Header ─────────────────────────────────────────────── */
    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .brand-mark {
      width: 36px;
      height: 36px;
      border-radius: var(--r);
      overflow: hidden;
      flex-shrink: 0;
    }

    .brand-logo {
      width: 36px;
      height: 36px;
      display: block;
      object-fit: cover;
    }

    .brand-name {
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: var(--text);
      line-height: 1.2;
    }

    .brand-sub {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 1px;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 500;
      padding: 3px 8px;
      border-radius: var(--r);
      border: 1px solid;
      letter-spacing: 0.01em;
    }

    .status--active {
      background: var(--brand-light);
      color: var(--brand);
      border-color: var(--brand-border);
    }

    .status--inactive {
      background: var(--bg);
      color: var(--text-muted);
      border-color: var(--border);
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }

    .status--active .status-dot {
      background: var(--brand);
    }

    .status--inactive .status-dot {
      background: var(--text-faint);
    }

    /* ── Layout ─────────────────────────────────────────────── */
    .layout {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    /* ── Cards ──────────────────────────────────────────────── */
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--r);
      padding: 20px;
    }

    .card--flat {
      background: var(--bg);
    }

    .card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }

    .card-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
    }

    .card-intro {
      font-size: 12px;
      color: var(--text-muted);
      line-height: 1.6;
      margin: 6px 0 16px;
    }

    .card-desc {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 3px;
    }

    /* ── Tags ───────────────────────────────────────────────── */
    .tag {
      font-size: 11px;
      font-weight: 500;
      padding: 2px 6px;
      border-radius: 3px;
      border: 1px solid;
      white-space: nowrap;
      flex-shrink: 0;
      letter-spacing: 0.01em;
    }

    .tag--db {
      background: var(--brand-light);
      color: var(--brand);
      border-color: var(--brand-border);
    }

    .tag--config {
      background: var(--bg);
      color: var(--text-muted);
      border-color: var(--border);
    }

    /* ── Input ──────────────────────────────────────────────── */
    .field { margin-bottom: 12px; }

    .input-full { width: 100%; }

    /* ── Alerts ─────────────────────────────────────────────── */
    .alert {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 8px 12px;
      border-radius: var(--r);
      font-size: 12px;
      font-weight: 500;
      margin-bottom: 12px;
      border: 1px solid;
    }

    .alert--error   { background: var(--error-bg);   color: var(--error);   border-color: var(--error-bd); }
    .alert--success { background: var(--success-bg); color: var(--success); border-color: var(--success-bd); }

    /* ── Actions ────────────────────────────────────────────── */
    .actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    /* Override uui-button primary to use brand colour */
    .btn-brand {
      --uui-button-background-color: var(--brand);
      --uui-button-background-color-hover: var(--brand-hover);
      --uui-button-border-color: var(--brand);
      --uui-button-border-color-hover: var(--brand-hover);
    }

    /* ── Code block ─────────────────────────────────────────── */
    .code-block {
      background: #18181b;
      border-radius: var(--r);
      padding: 12px 14px;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }

    .code-block code {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 12px;
      color: #a5b4fc;
      background: none;
      border: none;
      padding: 0;
      white-space: pre-wrap;
      word-break: break-all;
      flex: 1;
    }

    .copy-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 500;
      padding: 4px 8px;
      border-radius: 3px;
      border: 1px solid #3f3f46;
      background: #27272a;
      color: #a1a1aa;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: border-color 0.1s, color 0.1s;
    }

    .copy-btn:hover { border-color: #5e6ad2; color: #a5b4fc; }

    .copy-btn--copied { border-color: #166534; color: #86efac; background: #14532d; }

    /* ── Hint ───────────────────────────────────────────────── */
    .hint {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 10px;
    }

    /* ── Steps ──────────────────────────────────────────────── */
    .steps {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 16px;
    }

    .steps li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 12px;
      color: var(--text-muted);
    }

    .step-n {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--brand-light);
      color: var(--brand);
      font-size: 11px;
      font-weight: 600;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .steps strong { color: var(--text); }

    /* ── Note ───────────────────────────────────────────────── */
    .note {
      font-size: 12px;
      color: var(--text-muted);
      border-top: 1px solid var(--border);
      padding-top: 12px;
    }

    /* ── Loading ────────────────────────────────────────────── */
    .loading {
      display: flex;
      justify-content: center;
      padding: 48px 0;
    }

    /* ── Responsive ─────────────────────────────────────────── */
    @media (max-width: 600px) {
      .page-header { flex-direction: column; align-items: flex-start; gap: 10px; }
    }
  `;
}

customElements.define('lantern-settings-dashboard', LanternSettingsDashboard);
export default LanternSettingsDashboard;
