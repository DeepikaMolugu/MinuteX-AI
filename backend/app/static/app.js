/* MinuteXAI — Zero-dependency Full-Stack SaaS Frontend */
(function () {
  'use strict';

  // ---- Inline Lucide-style SVG icons ----
  const ICONS = {
    brain: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>',
    dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    checkSq: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    upload: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    arrowR: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  };
  const ic = (name, size = 16) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const todayISO = () => new Date().toISOString().slice(0, 10);
  const fmtPct = (v) => (v === null || v === undefined || Number.isNaN(v) ? 'N/A' : `${(v * 100).toFixed(1)}%`);
  const fmtBytes = (b) => (!b ? '0 B' : b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);
  const fmtDate = (s) => {
    if (!s) return 'N/A';
    const d = new Date(s.includes('T') ? s : `${s}T00:00:00`);
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const badgeClass = (st) => {
    const k = String(st || '').toLowerCase().replace(/\s+/g, '-');
    return `badge b-${k}`;
  };

  // ---- App State ----
  const state = {
    dark: localStorage.getItem('meetmind_theme') === 'dark',
    user: (() => { try { return JSON.parse(localStorage.getItem('meetmind_user')); } catch { return null; } })(),
    system: null,
    samples: [],
    drawerOpen: false,
    // Analyze state
    analyzeTab: 'paste',
    selectedFile: null,
    analyzeDraft: { title: '', date: todayISO(), transcript: '', provider: 'auto' },
    // Report state
    report: null,
    reportTab: 'overview',
    highlightSeg: null,
    // Evaluation state
    evalResult: null,
    evalHistory: [],
    evalDraft: {
      title: 'Benchmark Evaluation Run',
      date: todayISO(),
      transcript: '',
      gtDecisions: '',
      gtActions: [{ description: '', owner: 'Owner not specified', deadline: 'Deadline not specified' }],
      threshold: 0.35,
    },
    // Filters
    taskFilters: { owner: 'All', priority: 'All', status: 'All', search: '', sort_by: 'deadline_asc' },
    historySearch: '',
  };

  if (state.dark) document.body.classList.add('dark');

  function toggleTheme() {
    state.dark = !state.dark;
    document.body.classList.toggle('dark', state.dark);
    localStorage.setItem('meetmind_theme', state.dark ? 'dark' : 'light');
    render();
  }

  function toast(msg, type = 'success') {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `${ic(type === 'error' ? 'alert' : 'check', 16)}<span>${esc(msg)}</span>`;
    root.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  function openModal(title, bodyHtml, onBind) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-bg" id="modal-bg">
        <div class="modal" role="dialog" aria-modal="true">
          <div class="between" style="margin-bottom:14px">
            <h3 style="font-size:16px;font-weight:800">${esc(title)}</h3>
            <button class="icon-btn" id="modal-close">${ic('x', 16)}</button>
          </div>
          ${bodyHtml}
        </div>
      </div>`;
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    if (onBind) onBind();
  }

  async function api(path, opts = {}) {
    const token = localStorage.getItem('meetmind_token');
    const headers = Object.assign({}, opts.headers || {});
    if (token) headers.Authorization = `Bearer ${token}`;
    if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(path, { ...opts, headers });
    if (!res.ok) {
      let data = null;
      try { data = await res.json(); } catch { data = { detail: await res.text() }; }
      const err = new Error(typeof data?.detail === 'string' ? data.detail : data?.detail?.message || `Error (${res.status})`);
      err.detail = data?.detail;
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  function uploadWithProgress(path, formData, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', path);
      const token = localStorage.getItem('meetmind_token');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => {
        let data = null;
        try { data = JSON.parse(xhr.responseText); } catch { data = { detail: xhr.responseText }; }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else {
          const err = new Error(typeof data?.detail === 'string' ? data.detail : data?.detail?.message || `Upload failed (${xhr.status})`);
          err.detail = data?.detail; err.status = xhr.status; reject(err);
        }
      };
      xhr.onerror = () => reject(new Error('Network error while uploading file.'));
      xhr.send(formData);
    });
  }

  async function downloadFile(path, filename) {
    const token = localStorage.getItem('meetmind_token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(path, { headers });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  const nav = (hash) => { state.drawerOpen = false; location.hash = hash; };

  function currentRoute() {
    const raw = (location.hash || '#/').replace(/^#/, '');
    const m = raw.match(/^\/reports\/(\d+)/);
    if (m) return { page: 'report', id: Number(m[1]) };
    if (raw.startsWith('/dashboard')) return { page: 'dashboard' };
    if (raw.startsWith('/analyze')) return { page: 'analyze' };
    if (raw.startsWith('/action-items')) return { page: 'actions' };
    if (raw.startsWith('/history')) return { page: 'history' };
    if (raw.startsWith('/evaluation')) return { page: 'evaluation' };
    if (raw.startsWith('/settings')) return { page: 'settings' };
    if (raw.startsWith('/login')) return { page: 'login' };
    return { page: 'landing' };
  }

  function brandHtml() {
    return `<div class="brand" onclick="location.hash='#/'">
      <div class="brand-mark">${ic('brain', 20)}</div>
      <div>
        <div class="brand-title">MinuteX<span class="grad-text">AI</span></div>
        <div class="brand-sub">Meeting Intelligence</div>
      </div>
    </div>`;
  }

  function shellHtml(active, title, subtitle, actionsHtml, contentHtml) {
    const sys = state.system;
    const eng = sys?.active_llm_engine === 'openai' ? `OpenAI (${sys.openai_model})` : sys?.active_llm_engine === 'gemini' ? `Gemini (${sys.gemini_model})` : 'NLP Guarded Mode';
    const links = [
      ['dashboard', '#/dashboard', 'Dashboard', 'dash'],
      ['analyze', '#/analyze', 'Analyze Meeting', 'sparkles'],
      ['actions', '#/action-items', 'Action Items', 'checkSq'],
      ['history', '#/history', 'Meeting History', 'history'],
      ['evaluation', '#/evaluation', 'Evaluation', 'chart'],
      ['settings', '#/settings', 'Settings', 'settings'],
    ];
    return `
    <div class="shell">
      <div class="backdrop ${state.drawerOpen ? 'show' : ''}" id="sb-backdrop"></div>
      <aside class="sidebar ${state.drawerOpen ? 'open' : ''}">
        <div>
          <div class="between" style="padding:2px 6px">${brandHtml()}<button class="icon-btn mobile-menu-btn" id="sb-close">${ic('x', 16)}</button></div>
          <nav class="nav">
            ${links.map(([id, href, label, ico]) => `<a href="${href}" class="${active === id ? 'active' : ''}">${ic(ico, 17)}<span>${label}</span></a>`).join('')}
          </nav>
          <div class="guardrail-box">
            <strong>${ic('shield', 14)} Grounded Extraction</strong>
            <div>Engine: <b>${esc(eng)}</b></div>
            <div>DB: ${esc(sys?.database_dialect || 'sqlite')} • Whisper: ${sys?.whisper?.available ? 'Ready' : 'Not set'}</div>
          </div>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:12px">
          ${state.user ? `
            <div class="between" style="background:var(--surface-2);padding:8px 10px;border-radius:11px">
              <div style="min-width:0">
                <div class="text-xs bold" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(state.user.full_name)}</div>
                <div style="font-size:11px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(state.user.email)}</div>
              </div>
              <button class="icon-btn" id="logout-btn" title="Sign out">${ic('logout', 14)}</button>
            </div>` : `
            <a href="#/login" class="btn btn-secondary btn-sm" style="width:100%">Sign In / Create Account</a>`}
        </div>
      </aside>
      <div class="main-col">
        <header class="topbar">
          <div class="row" style="min-width:0">
            <button class="icon-btn mobile-menu-btn" id="sb-open">${ic('menu', 17)}</button>
            <div style="min-width:0">
              <div class="topbar-title">${esc(title)}</div>
              ${subtitle ? `<div class="topbar-sub">${esc(subtitle)}</div>` : ''}
            </div>
          </div>
          <div class="row">
            ${actionsHtml || ''}
            <button class="icon-btn" id="theme-btn" title="Toggle Dark Mode">${ic(state.dark ? 'sun' : 'moon', 16)}</button>
          </div>
        </header>
        <main class="content">${contentHtml}</main>
      </div>
    </div>`;
  }

  function bindShellEvents() {
    const tb = document.getElementById('theme-btn'); if (tb) tb.onclick = toggleTheme;
    const so = document.getElementById('sb-open'); if (so) so.onclick = () => { state.drawerOpen = true; render(); };
    const sc = document.getElementById('sb-close'); if (sc) sc.onclick = () => { state.drawerOpen = false; render(); };
    const bd = document.getElementById('sb-backdrop'); if (bd) bd.onclick = () => { state.drawerOpen = false; render(); };
    const lo = document.getElementById('logout-btn');
    if (lo) lo.onclick = () => {
      localStorage.removeItem('meetmind_token'); localStorage.removeItem('meetmind_user');
      state.user = null; toast('Signed out.', 'info'); nav('#/login');
    };
  }

  // ---- 1. LANDING PAGE ----
  function renderLanding() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <header class="landing-nav">
        <div class="container between" style="padding-top:13px;padding-bottom:13px">
          ${brandHtml()}
          <div class="row">
            <button class="icon-btn" id="theme-btn">${ic(state.dark ? 'sun' : 'moon', 16)}</button>
            <a href="#/login" class="btn btn-secondary btn-sm">Sign In</a>
            <a href="#/dashboard" class="btn btn-primary btn-sm">Launch App ${ic('arrowR', 14)}</a>
          </div>
        </div>
      </header>
      <section class="hero">
        <div class="hero-orb o1"></div>
        <div class="hero-orb o2"></div>
        <div class="hero-orb o3"></div>
        <div class="container">
          <span class="badge b-purple" style="padding:7px 15px;font-size:12px;box-shadow:0 8px 24px -10px rgba(124,58,237,0.45)"><span class="live-dot"></span> Evidence-Grounded Meeting Intelligence</span>
          <h1>Turn messy meetings into <span class="grad-text">verified decisions &amp; action items</span></h1>
          <p>Analyze transcripts, audio, and MP4 video with speaker labels, separate explicit decisions from AI interpretations, never invent missing owners or deadlines, and verify every item directly against the transcript.</p>
          <div class="row" style="justify-content:center;margin-top:32px;gap:12px">
            <a href="#/analyze" class="btn btn-primary" style="padding:14px 28px;font-size:15px">Analyze New Meeting ${ic('arrowR', 16)}</a>
            <button class="btn btn-secondary" id="landing-demo" style="padding:14px 28px;font-size:15px">${ic('play', 15)} Try Live Demo</button>
          </div>
          <div class="trust-strip">
            <button type="button" class="format-pill" data-jump-tab="paste" style="cursor:pointer">${ic('edit', 13)} Paste Text</button>
            <button type="button" class="format-pill" data-jump-tab="file" style="cursor:pointer">${ic('file', 13)} PDF / DOCX / TXT / SRT / VTT</button>
            <button type="button" class="format-pill" data-jump-tab="audio" style="cursor:pointer">${ic('mic', 13)} MP3 / WAV / M4A</button>
            <button type="button" class="format-pill" data-jump-tab="video" style="cursor:pointer">${ic('video', 13)} MP4 Video</button>
          </div>
          <div class="preview-wrap">
            <div class="preview-shell">
              <div class="between" style="border-bottom:1px solid var(--border);padding-bottom:14px">
                <div class="row" style="gap:4px">
                  <span class="win-dots"><i style="background:#f87171"></i><i style="background:#fbbf24"></i><i style="background:#34d399"></i></span>
                  <span class="text-xs bold muted">Q4 Product Launch Readiness Review • Verified Report Preview</span>
                  <span class="mini-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
                </div>
                <span class="badge b-confirmed">${ic('shield', 11)} 100% Reference-Grounded</span>
              </div>
              <div class="grid g-3 mt-4">
                <div class="card p-4 preview-card" style="background:var(--emerald-bg);border-color:var(--emerald-bd)">
                  <div class="text-xs bold" style="color:var(--emerald-tx)">✓ Explicit Decision</div>
                  <p class="text-sm mt-2">Freeze new feature development effective immediately and focus strictly on stability.</p>
                  <div class="text-xs mt-3" style="color:var(--emerald-tx);font-weight:700">[00:01:18] Priya Nair • View in Transcript →</div>
                </div>
                <div class="card p-4 preview-card" style="background:var(--amber-bg);border-color:var(--amber-bd)">
                  <div class="text-xs bold" style="color:var(--amber-tx)">⚠ Suggested Interpretation</div>
                  <p class="text-sm mt-2">Keep beta waitlist open through January — requires human confirmation before approval.</p>
                  <div class="text-xs mt-3" style="color:var(--amber-tx);font-weight:700">Status: Needs Review • Never auto-confirmed</div>
                </div>
                <div class="card p-4 preview-card" style="background:var(--blue-bg);border-color:var(--blue-bd)">
                  <div class="text-xs bold" style="color:var(--blue-tx)">⏱ Action Item Guardrail</div>
                  <p class="text-sm mt-2">Update the pricing FAQ page with enterprise tier details before launch.</p>
                  <div class="row mt-3" style="gap:6px"><span class="badge">Owner not specified</span><span class="badge">Deadline not specified</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="container" style="padding:40px 24px 64px">
        <div style="text-align:center;max-width:620px;margin:0 auto 30px">
          <span class="badge b-info" style="margin-bottom:10px">Built for Zero Hallucinations</span>
          <h2 style="font-size:28px;font-weight:800;letter-spacing:-0.03em">Everything teams need after a call</h2>
        </div>
        <div class="grid g-3">
          ${[
            ['mic', 'var(--blue-bg);color:var(--blue-tx)', 'Audio, Video & Transcripts', 'Upload TXT, PDF, DOCX, SRT, VTT transcripts or MP3/WAV/M4A audio and MP4 video via FFmpeg + Whisper.'],
            ['shield', 'var(--emerald-bg);color:var(--emerald-tx)', 'Zero-Fabrication Guardrails', 'Rule-based validator prevents invented owners, fake deadlines, or ungrounded decisions on every run.'],
            ['link', 'var(--purple-bg);color:var(--purple-tx)', 'Clickable Transcript Evidence', 'Jump from any decision or action item straight to the exact highlighted transcript segment.'],
            ['edit', 'var(--amber-bg);color:var(--amber-tx)', 'Human Review & Editing', 'Confirm, edit, reject, add missed tasks manually, and regenerate a clean executive report.'],
            ['chart', 'var(--grad-soft);color:var(--primary)', 'Precision & Recall Evaluation', 'Benchmark extraction accuracy against manually annotated ground truth with P/R/F1 scores.'],
            ['down', 'var(--rose-bg);color:var(--rose-tx)', 'PDF & CSV Exports', 'Download styled PDF meeting reports and export filtered action items to CSV in one click.'],
          ].map(([ico, bg, t, d]) => `
            <div class="card lift feature-card p-5">
              <div class="kpi-icon" style="background:${bg};margin-bottom:14px">${ic(ico, 20)}</div>
              <h3 style="font-size:15.5px;font-weight:800">${t}</h3>
              <p class="text-xs muted mt-2" style="line-height:1.65">${d}</p>
            </div>`).join('')}
        </div>
        <div class="cta-band mt-5" style="margin-top:46px">
          <h2 style="font-size:clamp(24px,3.2vw,34px);font-weight:800;letter-spacing:-0.03em">Ready to analyze your next meeting?</h2>
          <p style="max-width:560px;margin:10px auto 24px;opacity:.92;font-size:15px">Upload a transcript, MP3/WAV/M4A recording, or MP4 video and get a verified report in seconds.</p>
          <div class="row" style="justify-content:center;gap:12px">
            <a href="#/analyze" class="btn" style="background:#fff;color:#312e81;font-weight:800;padding:12px 24px">${ic('sparkles', 15)} Analyze New Meeting</a>
            <a href="#/dashboard" class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.32);padding:12px 22px">Open Dashboard ${ic('arrowR', 14)}</a>
          </div>
        </div>
      </section>`;
    document.getElementById('theme-btn').onclick = toggleTheme;
    document.querySelectorAll('[data-jump-tab]').forEach((b) => {
      b.onclick = () => { state.analyzeTab = b.dataset.jumpTab; state.selectedFile = null; nav('#/analyze'); };
    });
    document.getElementById('landing-demo').onclick = async () => {
      try {
        const rep = await api('/api/meetings/demo?sample_id=q4-product-launch', { method: 'POST' });
        toast('Demo sample transcript analyzed!');
        nav(`#/reports/${rep.id}`);
      } catch (e) { toast(e.message, 'error'); }
    };
  }

  // ---- 2. LOGIN / SIGNUP ----
  function renderAuth(mode = 'login') {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-card">
          <div class="auth-brand">
            <div>
              <div class="brand" style="color:#fff" onclick="location.hash='#/'">
                <div class="brand-mark" style="background:rgba(255,255,255,0.2)">${ic('brain', 20)}</div>
                <span style="font-size:20px;font-weight:800">MinuteXAI</span>
              </div>
              <h2 style="margin-top:42px;font-size:28px;line-height:1.15;font-weight:800">Never lose a decision or follow-up again.</h2>
              <p style="margin-top:14px;font-size:13.5px;opacity:0.9;line-height:1.6">Sign in to manage meeting reports, confirm extracted decisions, track team ownership, and evaluate AI extraction accuracy.</p>
            </div>
            <div style="background:rgba(255,255,255,0.14);border-radius:14px;padding:14px;font-size:12px">Salted scrypt password hashing &amp; HMAC-signed bearer tokens backed by FastAPI.</div>
          </div>
          <div style="padding:36px">
            <div class="mode-tabs" style="grid-template-columns:1fr 1fr">
              <button class="mode-tab ${mode === 'login' ? 'active' : ''}" id="tab-login">Sign In</button>
              <button class="mode-tab ${mode === 'signup' ? 'active' : ''}" id="tab-signup">Create Account</button>
            </div>
            <h1 style="font-size:22px;font-weight:800;margin-top:22px">${mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <p class="text-xs muted mt-1">${mode === 'login' ? 'Access your saved meeting reports.' : 'Start analyzing meetings with MinuteXAI.'}</p>
            <div id="auth-err" class="banner banner-rose mt-3" style="display:none"></div>
            <form id="auth-form" class="col mt-4">
              ${mode === 'signup' ? `
                <div><label class="label">Full Name</label><input class="input" name="full_name" required placeholder="Priya Nair" /></div>
                <div><label class="label">Role</label><input class="input" name="role" value="Product Lead" /></div>` : ''}
              <div><label class="label">Email</label><input class="input" name="email" type="email" required placeholder="you@company.com" /></div>
              <div><label class="label">Password</label><input class="input" name="password" type="password" required minlength="6" placeholder="Min 6 characters" /></div>
              <button class="btn btn-primary" type="submit" style="margin-top:6px;padding:12px">${mode === 'login' ? 'Sign In' : 'Create Account'} ${ic('arrowR', 15)}</button>
            </form>
            <div style="text-align:center;margin-top:18px"><a href="#/dashboard" class="text-xs bold" style="color:var(--primary)">Continue directly to Dashboard →</a></div>
          </div>
        </div>
      </div>`;
    document.getElementById('tab-login').onclick = () => renderAuth('login');
    document.getElementById('tab-signup').onclick = () => renderAuth('signup');
    document.getElementById('auth-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-err');
      errBox.style.display = 'none';
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      try {
        const res = await api(mode === 'login' ? '/api/auth/login' : '/api/auth/signup', { method: 'POST', body: JSON.stringify(body) });
        localStorage.setItem('meetmind_token', res.token);
        localStorage.setItem('meetmind_user', JSON.stringify(res.user));
        state.user = res.user;
        toast(mode === 'login' ? 'Welcome back!' : 'Account created!');
        nav('#/dashboard');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'flex';
      }
    };
  }

  // ---- 3. DASHBOARD ----
  async function renderDashboard() {
    document.getElementById('app').innerHTML = shellHtml('dashboard', 'Dashboard', 'Overview of analyzed meetings, decisions, and action-item progress',
      `<a href="#/analyze" class="btn btn-primary btn-sm">${ic('sparkles', 14)} Analyze New Meeting</a>`,
      `<div style="text-align:center;padding:60px"><div class="spinner"></div><p class="text-sm muted">Loading metrics...</p></div>`);
    bindShellEvents();
    try {
      const data = await api('/api/dashboard');
      const m = data.metrics;
      const body = `
        <div class="grid g-5">
          ${[
            ['Meetings Analyzed', m.total_meetings, 'file', 'var(--blue-bg);color:var(--blue-tx)', ''],
            ['Decisions Identified', m.total_decisions, 'shield', 'var(--purple-bg);color:var(--purple-tx)', `${m.confirmed_decisions} confirmed`],
            ['Total Action Items', m.total_action_items, 'checkSq', 'var(--grad-soft);color:var(--primary)', ''],
            ['Pending Tasks', m.pending_tasks, 'clock', 'var(--amber-bg);color:var(--amber-tx)', m.overdue_tasks ? `${m.overdue_tasks} overdue` : 'On track'],
            ['Completed Tasks', m.completed_tasks, 'check', 'var(--emerald-bg);color:var(--emerald-tx)', ''],
          ].map(([lbl, val, ico, bg, sub]) => `
            <div class="card lift kpi">
              <div><div class="kpi-label">${lbl}</div><div class="kpi-val">${val}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ''}</div>
              <div class="kpi-icon" style="background:${bg}">${ic(ico, 19)}</div>
            </div>`).join('')}
        </div>
        ${m.needs_review > 0 ? `
          <div class="banner banner-amber mt-4 between">
            <div class="row">${ic('alert', 18)}<div><b>${m.needs_review} item(s) awaiting human review</b><div class="text-xs">AI interpretations and missing owners/deadlines are never auto-confirmed.</div></div></div>
            <a href="#/action-items" class="btn btn-secondary btn-xs">Review Items →</a>
          </div>` : ''}
        <div class="grid g-2-1 mt-5">
          <div class="card p-5">
            <div class="between" style="margin-bottom:14px">
              <div><h2 style="font-size:15px;font-weight:800">Recent Meeting Reports</h2><p class="text-xs muted">Click any report to verify transcript links, review, or export</p></div>
              <a href="#/history" class="text-xs bold" style="color:var(--primary)">View all →</a>
            </div>
            ${data.recent_meetings.length === 0 ? `
              <div class="empty">
                <div style="color:var(--primary)">${ic('file', 30)}</div>
                <h3>No meetings analyzed yet</h3>
                <p>Analyze your first meeting transcript or launch Demo Mode with a realistic sample conversation.</p>
                <div class="row" style="justify-content:center">
                  <a href="#/analyze" class="btn btn-primary btn-sm">${ic('sparkles', 14)} Analyze New Meeting</a>
                  <button class="btn btn-secondary btn-sm" id="dash-demo">${ic('play', 14)} Run Demo Sample</button>
                </div>
              </div>` : data.recent_meetings.map(mt => `
                <a href="#/reports/${mt.id}" class="between meeting-row">
                  <div style="min-width:0">
                    <div class="row" style="gap:7px"><b class="text-sm">${esc(mt.title)}</b><span class="${badgeClass(mt.status)}">${esc(mt.status)}</span>${mt.is_demo ? '<span class="badge b-purple">Demo</span>' : ''}</div>
                    <div class="text-xs muted mt-1">${fmtDate(mt.meeting_date)} • ${(mt.participants || []).length} speakers • ${mt.decisions_count} decisions • ${mt.action_items_count} tasks</div>
                  </div>
                  <span style="color:var(--text-3)">${ic('arrowR', 16)}</span>
                </a>`).join('')}
          </div>
          <div class="col">
            <div class="card p-5" style="background:var(--grad);color:#fff;border:none">
              ${ic('sparkles', 24)}
              <h3 style="font-size:18px;font-weight:800;margin-top:10px">Analyze New Meeting</h3>
              <p class="text-xs" style="opacity:0.9;margin-top:6px;line-height:1.6">Upload TXT/PDF/DOCX, paste transcripts, or upload audio/video recordings for structured extraction.</p>
              <div class="col mt-4" style="gap:8px">
                <a href="#/analyze" class="btn" style="background:#fff;color:#312e81;font-weight:800">Start Analysis ${ic('arrowR', 14)}</a>
                <button class="btn" id="dash-demo-side" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28)">${ic('play', 14)} Try Sample Meeting (Demo)</button>
              </div>
            </div>
            <div class="card p-5">
              <h3 style="font-size:14px;font-weight:800">Measure Extraction Accuracy</h3>
              <p class="text-xs muted mt-1" style="line-height:1.55">Compare MinuteXAI against manually annotated transcripts with Precision, Recall, and F1.</p>
              <a href="#/evaluation" class="btn btn-secondary btn-sm mt-3" style="width:100%">Open Evaluation Module</a>
            </div>
          </div>
        </div>`;
      document.querySelector('.content').innerHTML = body;
      const runDemo = async () => {
        try { const r = await api('/api/meetings/demo?sample_id=q4-product-launch', { method: 'POST' }); toast('Demo report ready!'); nav(`#/reports/${r.id}`); }
        catch (e) { toast(e.message, 'error'); }
      };
      if (document.getElementById('dash-demo')) document.getElementById('dash-demo').onclick = runDemo;
      if (document.getElementById('dash-demo-side')) document.getElementById('dash-demo-side').onclick = runDemo;
    } catch (e) {
      document.querySelector('.content').innerHTML = `<div class="banner banner-rose">${ic('alert', 18)}<div><b>Failed to load dashboard</b><div class="text-xs">${esc(e.message)}</div></div></div>`;
    }
  }

  // ---- 4. ANALYZE PAGE ----
  function renderAnalyze() {
    const tab = state.analyzeTab;
    const d = state.analyzeDraft;
    const sys = state.system;
    const whisperOk = Boolean(sys?.whisper?.available);
    const body = `
      <div class="grid g-2-1">
        <form class="card p-5 col" id="analyze-form" style="gap:16px">
          <div class="mode-tabs">
            <button type="button" class="mode-tab ${tab === 'paste' ? 'active' : ''}" data-mt="paste">Paste Text</button>
            <button type="button" class="mode-tab ${tab === 'file' ? 'active' : ''}" data-mt="file">${ic('file', 14)} Transcript</button>
            <button type="button" class="mode-tab ${tab === 'audio' ? 'active' : ''}" data-mt="audio">${ic('mic', 14)} Upload Audio</button>
            <button type="button" class="mode-tab video-tab ${tab === 'video' ? 'active' : ''}" data-mt="video">${ic('video', 14)} Upload Video</button>
          </div>
          <div class="grid g-3">
            <div style="grid-column:span 2"><label class="label">Meeting Title *</label><input class="input" id="an-title" required value="${esc(d.title)}" placeholder="e.g. Q4 Product Launch Readiness Review" /></div>
            <div><label class="label">Meeting Date *</label><input class="input" id="an-date" type="date" required value="${esc(d.date)}" /></div>
          </div>
          <div class="between" style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:9px 14px">
            <span class="text-xs bold muted">Extraction Engine</span>
            <select class="select" id="an-provider" style="width:auto;padding:6px 10px;font-size:12px">
              <option value="auto" ${d.provider === 'auto' ? 'selected' : ''}>Auto (${sys?.active_llm_engine === 'nlp_local' ? 'Guarded Rule-based NLP' : sys?.active_llm_engine || 'Auto'})</option>
              <option value="nlp_local" ${d.provider === 'nlp_local' ? 'selected' : ''}>Local Rule-based NLP (Zero API key)</option>
              <option value="openai" ${!sys?.openai_configured ? 'disabled' : ''}>OpenAI LLM ${!sys?.openai_configured ? '(not configured)' : ''}</option>
              <option value="gemini" ${!sys?.gemini_configured ? 'disabled' : ''}>Google Gemini ${!sys?.gemini_configured ? '(not configured)' : ''}</option>
            </select>
          </div>
          ${tab === 'paste' ? `
            <div>
              <label class="label">Meeting Transcript (speaker labels &amp; timestamps preserved)</label>
              <textarea class="textarea mono" id="an-text" rows="11" placeholder="[00:00:15] Priya Nair: Good morning everyone.&#10;[00:01:18] Priya Nair: We decided to freeze new features until launch.&#10;[00:02:20] David Kim: I will run the load test benchmark by 2026-12-24.">${esc(d.transcript)}</textarea>
            </div>` : (tab === 'audio' || tab === 'video') ? `
            <div>
              ${!whisperOk ? `<div class="banner banner-amber" style="margin-bottom:12px">${ic('alert', 16)}<div class="text-xs"><b>Whisper speech-to-text is not configured on this server.</b> Uploading audio or video will honestly report the missing Whisper backend instead of fabricating transcripts. Configure <span class="mono">OPENAI_API_KEY</span> or local <span class="mono">faster-whisper</span> in <span class="mono">backend/.env</span>, or use Demo Mode on the right.</div></div>` : ''}
              <div class="grid g-2" style="margin-bottom:12px;gap:12px">
                <button type="button" id="pick-audio-btn" class="upload-option-card" style="cursor:pointer;text-align:left;display:flex;align-items:center;gap:14px;${tab === 'audio' ? 'border-color:rgba(59,130,246,0.85)!important;box-shadow:0 0 0 3px rgba(59,130,246,0.18),0 14px 28px -16px rgba(37,99,235,0.65)!important;' : ''}">
                  <div class="kpi-icon" style="background:linear-gradient(135deg,#2563eb,#3b82f6);color:#fff;box-shadow:0 8px 18px -8px rgba(37,99,235,0.7)">${ic('mic', 20)}</div>
                  <div style="min-width:0">
                    <div class="bold text-sm">Upload Audio</div>
                    <div class="row mt-1" style="gap:5px"><span class="mini-pill blue">MP3 · WAV · M4A</span><span class="mini-pill">Max 50 MB</span></div>
                  </div>
                </button>
                <button type="button" id="pick-video-btn" class="upload-option-card" style="cursor:pointer;text-align:left;display:flex;align-items:center;gap:14px;${tab === 'video' ? 'border-color:rgba(168,85,247,0.9)!important;box-shadow:0 0 0 3px rgba(168,85,247,0.2),0 14px 28px -16px rgba(139,92,246,0.7)!important;' : ''}">
                  <div class="kpi-icon" style="background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;box-shadow:0 8px 18px -8px rgba(139,92,246,0.75)">${ic('video', 20)}</div>
                  <div style="min-width:0">
                    <div class="bold text-sm">Upload Video</div>
                    <div class="row mt-1" style="gap:5px"><span class="mini-pill purple">MP4</span><span class="mini-pill">Auto Audio · 50 MB</span></div>
                  </div>
                </button>
              </div>
              <input type="file" id="an-audio-only" style="display:none" accept=".mp3,.wav,.m4a" />
              <input type="file" id="an-video-only" style="display:none" accept=".mp4" />
              <div class="dropzone" id="dropzone" style="padding:28px 20px">
                <input type="file" id="an-file" style="display:none" accept="${tab === 'video' ? '.mp4' : '.mp3,.wav,.m4a,.mp4'}" />
                <div class="dropzone-icon" style="color:${tab === 'video' ? 'var(--purple-tx)' : 'var(--primary)'}">${ic(tab === 'video' ? 'video' : 'upload', 26)}</div>
                <div class="bold text-sm">${tab === 'video' ? 'Drag &amp; drop an MP4 video meeting here, or click Upload Video' : 'Or drag &amp; drop an audio or MP4 video file here'}</div>
                <div class="text-xs muted mt-1">${tab === 'video' ? 'Video: MP4 • Audio extracted automatically via FFmpeg (Max 50 MB)' : 'Audio: MP3, WAV, M4A • Video: MP4 (Max 50 MB)'}</div>
              </div>
              ${state.selectedFile ? `
                <div class="banner banner-emerald mt-3 between">
                  <span class="text-xs bold">${ic(state.selectedFile.name.toLowerCase().endsWith('.mp4') ? 'video' : 'mic', 14)} ${esc(state.selectedFile.name)} (${fmtBytes(state.selectedFile.size)})</span>
                  <button type="button" class="btn btn-ghost btn-xs" id="clear-file">${ic('x', 13)} Remove</button>
                </div>
                ${state.selectedFile.name.toLowerCase().endsWith('.mp4') ? `
                  <div class="banner banner-blue mt-2" id="video-extract-notice">
                    ${ic('video', 15)}
                    <span class="text-xs bold">Video uploaded. Audio will be extracted automatically for transcription.</span>
                  </div>` : ''}` : ''}
            </div>` : `
            <div>
              <div class="dropzone" id="dropzone">
                <input type="file" id="an-file" style="display:none" accept=".txt,.pdf,.docx,.vtt,.srt,.md" />
                <div class="dropzone-icon" style="color:var(--primary)">${ic('upload', 28)}</div>
                <div class="bold text-sm">Drag &amp; drop your transcript here, or click to browse</div>
                <div class="text-xs muted mt-1">Supports TXT, PDF, DOCX, SRT, VTT, MD (Max 50 MB)</div>
              </div>
              ${state.selectedFile ? `
                <div class="banner banner-emerald mt-3 between">
                  <span class="text-xs bold">${ic('check', 14)} ${esc(state.selectedFile.name)} (${fmtBytes(state.selectedFile.size)})</span>
                  <button type="button" class="btn btn-ghost btn-xs" id="clear-file">${ic('x', 13)} Remove</button>
                </div>` : ''}
            </div>`}
          <div id="an-error"></div>
          <div id="an-progress" style="display:none;background:var(--blue-bg);border:1px solid var(--blue-bd);border-radius:12px;padding:12px 14px">
            <div class="between text-xs bold" style="color:var(--blue-tx)"><span id="an-stage">Processing...</span><span id="an-pct">0%</span></div>
            <div class="progress-wrap"><div class="progress-bar" id="an-bar" style="width:0%"></div></div>
          </div>
          <button type="submit" class="btn btn-primary" id="an-submit" style="padding:12px">${ic('sparkles', 16)} Analyze Meeting &amp; Generate Report</button>
        </form>
        <div class="col">
          <div class="card p-5">
            <h3 style="font-size:14px;font-weight:800">Sample Transcripts (Quick Test)</h3>
            <p class="text-xs muted mt-1">Load a realistic meeting transcript with explicit decisions, tentative interpretations, missing owners/deadlines, and open questions.</p>
            <div class="col mt-3">
              ${state.samples.map((s) => `
                <div style="border:1px solid var(--border);background:var(--surface-2);border-radius:12px;padding:12px">
                  <div class="text-xs bold">${esc(s.title)}</div>
                  <p class="text-xs muted mt-1" style="font-size:11px">${esc(s.description)}</p>
                  <div class="row mt-2" style="gap:6px">
                    <button type="button" class="btn btn-secondary btn-xs" style="flex:1" data-load-sample="${esc(s.id)}">Load Text</button>
                    <button type="button" class="btn btn-primary btn-xs" style="flex:1" data-demo-sample="${esc(s.id)}">${ic('play', 11)} Demo Run</button>
                  </div>
                </div>`).join('')}
            </div>
          </div>
          <div class="card p-5">
            <div class="label">Mandatory Accuracy Rules</div>
            <ul class="text-xs muted" style="list-style:none;display:flex;flex-direction:column;gap:6px">
              <li>• Explicit statements split from AI interpretations</li>
              <li>• Missing owner → <b>Owner not specified</b></li>
              <li>• Missing deadline → <b>Deadline not specified</b></li>
              <li>• Every item linked to exact transcript quote</li>
              <li>• Suggestions never auto-confirm</li>
            </ul>
          </div>
        </div>
      </div>`;

    document.getElementById('app').innerHTML = shellHtml('analyze', 'Analyze New Meeting', 'Upload a transcript, drop a recording, or paste meeting notes', '', body);
    bindShellEvents();

    const syncDraft = () => {
      state.analyzeDraft.title = document.getElementById('an-title')?.value || '';
      state.analyzeDraft.date = document.getElementById('an-date')?.value || todayISO();
      state.analyzeDraft.provider = document.getElementById('an-provider')?.value || 'auto';
      const tx = document.getElementById('an-text');
      if (tx) state.analyzeDraft.transcript = tx.value;
    };

    document.querySelectorAll('[data-mt]').forEach((btn) => {
      btn.onclick = () => { syncDraft(); state.analyzeTab = btn.dataset.mt; state.selectedFile = null; renderAnalyze(); };
    });

    const dz = document.getElementById('dropzone');
    const fi = document.getElementById('an-file');
    const pickFile = (file, modeOverride) => {
      if (!file) return;
      const ext = file.name.includes('.') ? '.' + file.name.split('.').pop().toLowerCase() : '';
      const mode = modeOverride || tab;
      const allowed = mode === 'video' ? ['.mp4'] : mode === 'audio' ? ['.mp3', '.wav', '.m4a', '.mp4'] : ['.txt', '.pdf', '.docx', '.vtt', '.srt', '.md'];
      if (!allowed.includes(ext)) { toast(`Unsupported file type ${ext}. Allowed: ${allowed.join(', ')}`, 'error'); return; }
      if (file.size > 50 * 1024 * 1024) { toast('File exceeds 50 MB limit.', 'error'); return; }
      syncDraft();
      if (ext === '.mp4') state.analyzeTab = 'video';
      else if (['.mp3', '.wav', '.m4a'].includes(ext)) state.analyzeTab = 'audio';
      state.selectedFile = file;
      if (!state.analyzeDraft.title) state.analyzeDraft.title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      renderAnalyze();
    };
    const pickAudioBtn = document.getElementById('pick-audio-btn');
    const pickVideoBtn = document.getElementById('pick-video-btn');
    const audioOnlyInput = document.getElementById('an-audio-only');
    const videoOnlyInput = document.getElementById('an-video-only');
    if (pickAudioBtn && audioOnlyInput) {
      pickAudioBtn.onclick = () => audioOnlyInput.click();
      audioOnlyInput.onchange = () => pickFile(audioOnlyInput.files[0], 'audio');
    }
    if (pickVideoBtn && videoOnlyInput) {
      pickVideoBtn.onclick = () => videoOnlyInput.click();
      videoOnlyInput.onchange = () => pickFile(videoOnlyInput.files[0], 'video');
    }
    if (dz && fi) {
      dz.onclick = () => fi.click();
      fi.onchange = () => pickFile(fi.files[0]);
      dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('drag'); };
      dz.ondragleave = () => dz.classList.remove('drag');
      dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('drag'); pickFile(e.dataTransfer.files[0]); };
    }
    const cf = document.getElementById('clear-file');
    if (cf) cf.onclick = () => { syncDraft(); state.selectedFile = null; renderAnalyze(); };

    document.querySelectorAll('[data-load-sample]').forEach((b) => {
      b.onclick = () => {
        const s = state.samples.find((x) => x.id === b.dataset.loadSample);
        if (!s) return;
        state.analyzeTab = 'paste';
        state.analyzeDraft = { ...state.analyzeDraft, title: s.title, date: s.meeting_date, transcript: s.transcript };
        renderAnalyze(); toast(`Loaded: ${s.title}`, 'info');
      };
    });
    document.querySelectorAll('[data-demo-sample]').forEach((b) => {
      b.onclick = async () => {
        try {
          const rep = await api(`/api/meetings/demo?sample_id=${b.dataset.demoSample}`, { method: 'POST' });
          toast('Demo meeting analyzed!'); nav(`#/reports/${rep.id}`);
        } catch (e) { toast(e.message, 'error'); }
      };
    });

    document.getElementById('analyze-form').onsubmit = async (e) => {
      e.preventDefault();
      syncDraft();
      const errEl = document.getElementById('an-error');
      const prog = document.getElementById('an-progress');
      const bar = document.getElementById('an-bar');
      const pct = document.getElementById('an-pct');
      const stage = document.getElementById('an-stage');
      const btn = document.getElementById('an-submit');
      errEl.innerHTML = '';
      const setP = (p, s) => { prog.style.display = 'block'; bar.style.width = `${p}%`; pct.textContent = `${p}%`; stage.textContent = s; };
      btn.disabled = true;
      try {
        let rep;
        if (tab === 'paste') {
          if (state.analyzeDraft.transcript.trim().length < 20) throw new Error('Please paste at least 20 characters of transcript text.');
          setP(45, 'Parsing speaker labels & extracting decisions/tasks...');
          rep = await api('/api/meetings/analyze-text', {
            method: 'POST',
            body: JSON.stringify({ title: state.analyzeDraft.title.trim(), meeting_date: state.analyzeDraft.date, transcript: state.analyzeDraft.transcript.trim(), provider: state.analyzeDraft.provider }),
          });
        } else {
          const isMediaTab = (tab === 'audio' || tab === 'video');
          if (!state.selectedFile) throw new Error(`Please select a ${tab === 'video' ? 'MP4 video' : tab === 'audio' ? 'recording' : 'transcript'} file first.`);
          const fd = new FormData();
          fd.append('title', state.analyzeDraft.title.trim());
          fd.append('meeting_date', state.analyzeDraft.date);
          fd.append('provider', state.analyzeDraft.provider);
          fd.append('file', state.selectedFile);
          const isVideo = state.selectedFile.name.toLowerCase().endsWith('.mp4');
          setP(15, isMediaTab ? (isVideo ? 'Uploading MP4 video for automatic audio extraction...' : 'Uploading recording for Whisper transcription...') : 'Uploading transcript file...');
          rep = await uploadWithProgress(isMediaTab ? '/api/meetings/analyze-audio' : '/api/meetings/analyze-file', fd, (p) => setP(Math.min(85, Math.max(15, p)), p >= 99 ? (isMediaTab ? (isVideo ? 'Extracting audio with FFmpeg & transcribing with Whisper...' : 'Transcribing audio locally with Whisper (may take 30–90s for long recordings)...') : 'Analyzing conversation...') : 'Uploading...'));
        }
        setP(100, 'Complete!');
        state.selectedFile = null;
        toast('Analysis complete! Please review flagged items.');
        nav(`#/reports/${rep.id}`);
      } catch (err) {
        prog.style.display = 'none';
        const isWhisper = err?.detail?.code === 'WHISPER_UNAVAILABLE';
        errEl.innerHTML = `<div class="banner banner-rose">${ic('alert', 18)}<div><b>Analysis could not complete</b><div class="text-xs mt-1">${esc(err.message)}</div>${isWhisper ? `<button type="button" class="btn btn-secondary btn-xs mt-2" id="err-demo">${ic('play', 12)} Launch Working Demo Mode</button>` : ''}</div></div>`;
        const ed = document.getElementById('err-demo');
        if (ed) ed.onclick = async () => { const r = await api('/api/meetings/demo?sample_id=q4-product-launch', { method: 'POST' }); toast('Demo report generated!'); nav(`#/reports/${r.id}`); };
      } finally { btn.disabled = false; }
    };
  }

  // ---- 5. REPORT PAGE (6 TABS + HUMAN REVIEW + JUMP HIGHLIGHT) ----
  async function loadAndRenderReport(id, keepTab = false) {
    if (!keepTab) state.reportTab = 'overview';
    try {
      state.report = await api(`/api/meetings/${id}`);
      renderReport();
    } catch (e) {
      document.getElementById('app').innerHTML = shellHtml('history', 'Report Not Found', '', '', `<div class="card p-6"><p>${esc(e.message)}</p><a href="#/history" class="btn btn-primary btn-sm mt-3">Back to History</a></div>`);
      bindShellEvents();
    }
  }

  function renderReport() {
    const mt = state.report;
    if (!mt) return;
    const explicit = mt.decisions.filter((d) => d.classification === 'explicit');
    const interps = mt.decisions.filter((d) => d.classification === 'interpretation');
    const tabs = [
      ['overview', 'Overview', null],
      ['summary', 'Summary', null],
      ['decisions', 'Decisions', mt.decisions.length],
      ['actions', 'Action Items', mt.action_items.length],
      ['unresolved', 'Unresolved Points', mt.unresolved_points.length],
      ['transcript', 'Transcript', (mt.transcript?.segments || []).length],
    ];
    let panel = '';

    if (state.reportTab === 'overview') {
      panel = `
        <div class="grid g-4">
          <div class="card p-4"><div class="kpi-label">Explicit Decisions</div><div class="kpi-val">${explicit.length}</div><div class="kpi-sub">${explicit.filter((d) => d.status === 'Confirmed').length} confirmed</div></div>
          <div class="card p-4"><div class="kpi-label">AI Interpretations</div><div class="kpi-val" style="color:var(--amber-tx)">${interps.length}</div><div class="kpi-sub">Require confirmation</div></div>
          <div class="card p-4"><div class="kpi-label">Action Items</div><div class="kpi-val">${mt.action_items.length}</div><div class="kpi-sub">${mt.action_items.filter((a) => a.owner === 'Owner not specified').length} missing owner</div></div>
          <div class="card p-4"><div class="kpi-label">Unresolved Points</div><div class="kpi-val">${mt.unresolved_points.length}</div><div class="kpi-sub">Open questions / pending</div></div>
        </div>
        <div class="grid g-2-1 mt-4">
          <div class="card p-5">
            <h3 style="font-size:15px;font-weight:800">Executive Summary</h3>
            <p class="text-sm mt-2" style="color:var(--text-2);line-height:1.65">${esc(mt.short_summary)}</p>
            ${(mt.highlights || []).length ? `<div class="label mt-4">Key Highlights</div><ul style="list-style:none;display:flex;flex-direction:column;gap:6px">${mt.highlights.map((h) => `<li class="text-xs" style="color:var(--text-2)">✓ ${esc(h)}</li>`).join('')}</ul>` : ''}
          </div>
          <div class="card p-5 col">
            <div><div class="label">Meeting Date</div><div class="bold text-sm">${fmtDate(mt.meeting_date)}</div><div class="text-xs muted">${mt.transcript?.word_count || 0} words • ${(mt.transcript?.segments || []).length} segments</div></div>
            <div><div class="label">Participants (${(mt.participants || []).length})</div><div class="row" style="gap:6px">${(mt.participants || []).length ? mt.participants.map((p) => `<span class="badge b-info">${esc(p)}</span>`).join('') : '<span class="text-xs muted">No speaker labels detected</span>'}</div></div>
            <div><div class="label">Topics</div><div class="row" style="gap:6px">${(mt.topics || []).map((t) => `<span class="badge">${esc(t)}</span>`).join('')}</div></div>
          </div>
        </div>`;
    } else if (state.reportTab === 'summary') {
      panel = `<div class="card p-6 col" style="gap:18px">
        <div><h3 style="font-size:16px;font-weight:800">Short Summary</h3><p class="text-sm mt-2" style="color:var(--text-2);line-height:1.65">${esc(mt.short_summary)}</p></div>
        <div style="border-top:1px solid var(--border);padding-top:16px"><h3 style="font-size:16px;font-weight:800">Detailed Summary</h3><p class="text-sm mt-2" style="color:var(--text-2);line-height:1.65">${esc(mt.detailed_summary)}</p></div>
        <div style="border-top:1px solid var(--border);padding-top:16px"><div class="label">Main Topics Discussed</div><div class="row">${(mt.topics || []).map((t) => `<span class="badge b-purple">${esc(t)}</span>`).join('')}</div></div>
      </div>`;
    } else if (state.reportTab === 'decisions') {
      const renderDecCard = (d, isInterp) => `
        <div class="card p-5 col" style="${isInterp ? 'border-color:var(--amber-bd);' : ''}${d.status === 'Rejected' ? 'opacity:.6' : ''}">
          <div class="between" style="align-items:flex-start">
            <div style="flex:1;min-width:220px">
              <div class="row" style="gap:6px">
                <span class="${badgeClass(d.status)}">${esc(d.status)}</span>
                ${isInterp ? `<span class="badge b-needs-review">Suggested interpretation – needs confirmation</span>` : `<span class="badge b-confirmed">Explicit Decision</span>`}
                <span class="text-xs muted">Confidence: ${Math.round((d.confidence || 0) * 100)}%</span>
              </div>
              <p class="bold text-sm mt-2">${esc(d.description)}</p>
              ${d.notes ? `<p class="text-xs muted mt-1">Note: ${esc(d.notes)}</p>` : ''}
            </div>
            <div class="row" style="gap:6px">
              ${d.status !== 'Confirmed' ? `<button class="btn btn-success btn-xs" data-dec-st="${d.id}" data-st="Confirmed">${ic('check', 12)} Confirm</button>` : ''}
              <button class="btn btn-secondary btn-xs" data-dec-edit="${d.id}">${ic('edit', 12)} Edit</button>
              ${d.status !== 'Rejected' ? `<button class="btn btn-danger btn-xs" data-dec-st="${d.id}" data-st="Rejected">${ic('x', 12)} Reject</button>` : ''}
            </div>
          </div>
          <div class="ref-box">
            <span class="ref-quote">${d.speaker ? `<b>${esc(d.speaker)}</b> ` : ''}${d.timestamp ? `[${esc(d.timestamp)}]: ` : ''}${d.transcript_reference ? `“${esc(d.transcript_reference)}”` : esc(d.reference_status)}</span>
            <button class="btn btn-ghost btn-xs" style="color:var(--primary)" data-jump="${esc(d.segment_id || '')}">${ic('link', 12)} View in Transcript</button>
          </div>
        </div>`;
      panel = `
        <div class="between"><p class="text-xs muted">Explicit decisions and AI interpretations are strictly separated.</p><button class="btn btn-primary btn-xs" id="add-dec-btn">${ic('plus', 13)} Add Decision</button></div>
        <h3 style="font-size:14px;font-weight:800;margin-top:14px;margin-bottom:8px">Explicit Decisions (${explicit.length})</h3>
        <div class="col">${explicit.length ? explicit.map((d) => renderDecCard(d, false)).join('') : '<div class="card p-5 text-xs muted">No explicit decisions found.</div>'}</div>
        <h3 style="font-size:14px;font-weight:800;color:var(--amber-tx);margin-top:18px;margin-bottom:8px">AI Interpretations Requiring Confirmation (${interps.length})</h3>
        <div class="col">${interps.length ? interps.map((d) => renderDecCard(d, true)).join('') : '<div class="card p-5 text-xs muted">No tentative interpretations flagged.</div>'}</div>`;
    } else if (state.reportTab === 'actions') {
      panel = `
        <div class="between"><p class="text-xs muted">Confirm, edit owners/deadlines, complete, reject, or add missed tasks manually.</p><button class="btn btn-primary btn-xs" id="add-task-btn">${ic('plus', 13)} Add Task Manually</button></div>
        <div class="col mt-3">
          ${mt.action_items.length ? mt.action_items.map((a) => `
            <div class="card p-5 col" style="${a.is_overdue ? 'border-color:var(--rose-bd);' : ''}${a.status === 'Rejected' ? 'opacity:.6' : ''}">
              <div class="between" style="align-items:flex-start">
                <div style="flex:1;min-width:220px">
                  <div class="row" style="gap:6px">
                    <span class="${badgeClass(a.status)}">${esc(a.status)}</span>
                    <span class="${badgeClass(a.priority)}">${esc(a.priority)}</span>
                    ${a.is_overdue ? '<span class="badge b-overdue">Overdue</span>' : ''}
                    ${a.is_ai_suggested ? '<span class="badge b-needs-review">Suggested – needs confirmation</span>' : ''}
                  </div>
                  <p class="bold text-sm mt-2">${esc(a.description)}</p>
                  <div class="row text-xs mt-1" style="gap:16px">
                    <span><b>Owner:</b> <span style="${a.owner === 'Owner not specified' ? 'color:var(--amber-tx);font-weight:700' : ''}">${esc(a.owner)}</span></span>
                    <span><b>Deadline:</b> <span style="${a.deadline === 'Deadline not specified' ? 'color:var(--amber-tx);font-weight:700' : ''}">${esc(a.deadline)}</span></span>
                  </div>
                </div>
                <div class="row" style="gap:6px">
                  ${a.status !== 'Completed' ? `<button class="btn btn-success btn-xs" data-act-done="${a.id}">${ic('check', 12)} Done</button>` : ''}
                  <button class="btn btn-secondary btn-xs" data-act-edit="${a.id}">${ic('edit', 12)} Edit</button>
                  ${a.status !== 'Rejected' ? `<button class="btn btn-danger btn-xs" data-act-rej="${a.id}">${ic('x', 12)}</button>` : ''}
                  <button class="icon-btn" style="width:30px;height:30px" data-act-del="${a.id}" title="Delete">${ic('trash', 13)}</button>
                </div>
              </div>
              <div class="ref-box">
                <span class="ref-quote">${a.speaker ? `<b>${esc(a.speaker)}</b> ` : ''}${a.timestamp ? `[${esc(a.timestamp)}]: ` : ''}${a.transcript_reference ? `“${esc(a.transcript_reference)}”` : esc(a.reference_status)}</span>
                <button class="btn btn-ghost btn-xs" style="color:var(--primary)" data-jump="${esc(a.segment_id || '')}">${ic('link', 12)} View in Transcript</button>
              </div>
            </div>`).join('') : '<div class="card p-5 text-xs muted">No action items extracted.</div>'}
        </div>`;
    } else if (state.reportTab === 'unresolved') {
      panel = `<div class="col">
        ${mt.unresolved_points.length ? mt.unresolved_points.map((u) => `
          <div class="card p-5 col">
            <div class="between" style="align-items:flex-start">
              <div><div class="row" style="gap:6px"><span class="badge b-purple">${esc(u.point_type)}</span><span class="${badgeClass(u.status)}">${esc(u.status)}</span></div><p class="bold text-sm mt-2">${esc(u.description)}</p></div>
              <div class="row" style="gap:6px">
                <button class="btn btn-secondary btn-xs" data-unr-st="${u.id}" data-st="Resolved">Resolve</button>
                <button class="btn btn-danger btn-xs" data-unr-st="${u.id}" data-st="Rejected">Dismiss</button>
              </div>
            </div>
            <div class="ref-box">
              <span class="ref-quote">${u.speaker ? `<b>${esc(u.speaker)}</b> ` : ''}${u.timestamp ? `[${esc(u.timestamp)}]: ` : ''}“${esc(u.transcript_reference || u.reference_status)}”</span>
              <button class="btn btn-ghost btn-xs" style="color:var(--primary)" data-jump="${esc(u.segment_id || '')}">${ic('link', 12)} View in Transcript</button>
            </div>
          </div>`).join('') : '<div class="card p-5 text-xs muted">No unresolved points flagged.</div>'}
      </div>`;
    } else if (state.reportTab === 'transcript') {
      panel = `<div class="card p-5 col">
        <div class="between" style="border-bottom:1px solid var(--border);padding-bottom:10px">
          <h3 style="font-size:15px;font-weight:800">Source Transcript (${(mt.transcript?.segments || []).length} segments)</h3>
          <span class="text-xs muted">${mt.transcript?.has_timestamps ? 'Timestamps preserved' : 'No timestamps'} • ${esc(mt.transcript?.transcription_engine || 'Text input')}</span>
        </div>
        ${(mt.transcript?.segments || []).map((s) => `
          <div class="seg-card ${state.highlightSeg === s.segment_id ? 'highlight' : ''}" id="${esc(s.segment_id)}">
            <div class="row text-xs" style="gap:8px;margin-bottom:4px">
              <b style="color:var(--primary)">${esc(s.speaker)}</b>
              ${s.timestamp ? `<span class="badge mono" style="font-size:10px;padding:1px 6px">${esc(s.timestamp)}</span>` : ''}
              <span class="mono muted" style="margin-left:auto;font-size:10px">${esc(s.segment_id)}</span>
            </div>
            <p class="text-sm">${esc(s.text)}</p>
          </div>`).join('')}
      </div>`;
    }

    const body = `
      <div class="between">
        <a href="#/history" class="text-xs bold muted">← Back to Meeting History</a>
        <div class="row" style="gap:6px"><span class="${badgeClass(mt.status)}">${esc(mt.status)}</span>${mt.is_demo ? '<span class="badge b-purple">Demo Sample</span>' : ''}<span class="badge">${esc(mt.analysis_engine)}</span></div>
      </div>
      ${(mt.warnings || []).length ? `<div class="banner banner-amber mt-3">${ic('alert', 16)}<div class="text-xs"><b>Accuracy Guardrail Notes (${mt.warnings.length})</b><ul style="margin:4px 0 0 16px">${mt.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div></div>` : ''}
      <div class="tabs mt-4">${tabs.map(([id, lbl, cnt]) => `<button class="tab-btn ${state.reportTab === id ? 'active' : ''}" data-rtab="${id}">${lbl}${cnt !== null ? ` <span class="tab-pill">${cnt}</span>` : ''}</button>`).join('')}</div>
      <div class="mt-4">${panel}</div>`;

    const actions = `
      <button class="btn btn-secondary btn-xs" id="rep-regen">${ic('refresh', 13)} Regenerate</button>
      <button class="btn btn-secondary btn-xs" id="rep-csv">${ic('down', 13)} CSV</button>
      <button class="btn btn-primary btn-xs" id="rep-pdf">${ic('down', 13)} PDF Report</button>`;

    document.getElementById('app').innerHTML = shellHtml('history', mt.title, `${fmtDate(mt.meeting_date)} • ${mt.analysis_mode_label}`, actions, body);
    bindShellEvents();

    document.querySelectorAll('[data-rtab]').forEach((b) => { b.onclick = () => { state.reportTab = b.dataset.rtab; renderReport(); }; });
    document.getElementById('rep-regen').onclick = async () => {
      try { state.report = await api(`/api/meetings/${mt.id}/regenerate`, { method: 'POST', body: JSON.stringify({ refresh_summary: true }) }); toast('Report regenerated from reviewed items!'); renderReport(); }
      catch (e) { toast(e.message, 'error'); }
    };
    document.getElementById('rep-csv').onclick = () => downloadFile(`/api/meetings/${mt.id}/export/csv`, `MinuteXAI_Actions_${mt.id}.csv`).then(() => toast('CSV exported.')).catch((e) => toast(e.message, 'error'));
    document.getElementById('rep-pdf').onclick = () => downloadFile(`/api/meetings/${mt.id}/export/pdf`, `MinuteXAI_Report_${mt.id}.pdf`).then(() => toast('PDF report downloaded.')).catch((e) => toast(e.message, 'error'));

    document.querySelectorAll('[data-jump]').forEach((b) => {
      b.onclick = () => {
        const sid = b.dataset.jump;
        if (!sid) { toast('Reference unavailable – needs review', 'info'); return; }
        state.reportTab = 'transcript'; state.highlightSeg = sid; renderReport();
        setTimeout(() => document.getElementById(sid)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
        setTimeout(() => { state.highlightSeg = null; }, 4500);
      };
    });

    document.querySelectorAll('[data-dec-st]').forEach((b) => {
      b.onclick = async () => { await api(`/api/decisions/${b.dataset.decSt}`, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.st }) }); toast(`Decision marked ${b.dataset.st}.`); loadAndRenderReport(mt.id, true); };
    });
    document.querySelectorAll('[data-dec-edit]').forEach((b) => {
      b.onclick = () => {
        const dec = mt.decisions.find((x) => x.id === Number(b.dataset.decEdit));
        openModal('Edit Decision', `
          <form id="edit-dec-f" class="col">
            <div><label class="label">Description</label><textarea class="textarea" name="description" rows="3" required>${esc(dec.description)}</textarea></div>
            <div class="grid g-2">
              <div><label class="label">Classification</label><select class="select" name="classification"><option value="explicit" ${dec.classification === 'explicit' ? 'selected' : ''}>Explicit Decision</option><option value="interpretation" ${dec.classification === 'interpretation' ? 'selected' : ''}>Suggested Interpretation</option></select></div>
              <div><label class="label">Status</label><select class="select" name="status"><option ${dec.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option><option ${dec.status === 'Needs Review' ? 'selected' : ''}>Needs Review</option><option ${dec.status === 'Rejected' ? 'selected' : ''}>Rejected</option></select></div>
            </div>
            <div><label class="label">Notes</label><input class="input" name="notes" value="${esc(dec.notes || '')}" placeholder="Reviewer notes..." /></div>
            <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-sm">Save Changes</button></div>
          </form>`, () => {
          document.getElementById('edit-dec-f').onsubmit = async (e) => {
            e.preventDefault(); const body = Object.fromEntries(new FormData(e.target).entries());
            await api(`/api/decisions/${dec.id}`, { method: 'PATCH', body: JSON.stringify(body) });
            closeModal(); toast('Decision updated.'); loadAndRenderReport(mt.id, true);
          };
        });
      };
    });
    const adb = document.getElementById('add-dec-btn');
    if (adb) adb.onclick = () => openModal('Add Decision Manually', `
      <form id="new-dec-f" class="col">
        <div><label class="label">Decision</label><textarea class="textarea" name="description" rows="2" required></textarea></div>
        <div><label class="label">Transcript Quote (Optional)</label><input class="input" name="transcript_reference" /></div>
        <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-sm">Add Decision</button></div>
      </form>`, () => {
      document.getElementById('new-dec-f').onsubmit = async (e) => {
        e.preventDefault(); const body = Object.fromEntries(new FormData(e.target).entries());
        await api(`/api/meetings/${mt.id}/decisions`, { method: 'POST', body: JSON.stringify({ ...body, classification: 'explicit', status: 'Confirmed' }) });
        closeModal(); toast('Decision added.'); loadAndRenderReport(mt.id, true);
      };
    });

    const openTaskModal = (item = null) => openModal(item ? 'Edit Action Item' : 'Add Action Item Manually', `
      <form id="task-f" class="col">
        <div><label class="label">Task Description</label><input class="input" name="description" required value="${esc(item?.description || '')}" /></div>
        <div class="grid g-2">
          <div><label class="label">Owner</label><input class="input" name="owner" value="${esc(item?.owner || 'Owner not specified')}" /></div>
          <div><label class="label">Deadline</label><input class="input" name="deadline" value="${esc(item?.deadline || 'Deadline not specified')}" placeholder="YYYY-MM-DD" /></div>
        </div>
        <div class="grid g-2">
          <div><label class="label">Priority</label><select class="select" name="priority"><option ${item?.priority === 'High' ? 'selected' : ''}>High</option><option ${!item || item?.priority === 'Medium' ? 'selected' : ''}>Medium</option><option ${item?.priority === 'Low' ? 'selected' : ''}>Low</option></select></div>
          <div><label class="label">Status</label><select class="select" name="status"><option ${!item || item?.status === 'Pending' ? 'selected' : ''}>Pending</option><option ${item?.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option><option ${item?.status === 'Needs Review' ? 'selected' : ''}>Needs Review</option><option ${item?.status === 'Completed' ? 'selected' : ''}>Completed</option><option ${item?.status === 'Rejected' ? 'selected' : ''}>Rejected</option></select></div>
        </div>
        <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-sm">Save Task</button></div>
      </form>`, () => {
      document.getElementById('task-f').onsubmit = async (e) => {
        e.preventDefault(); const body = Object.fromEntries(new FormData(e.target).entries());
        if (item) await api(`/api/action-items/${item.id}`, { method: 'PATCH', body: JSON.stringify(body) });
        else await api('/api/action-items', { method: 'POST', body: JSON.stringify({ ...body, meeting_id: mt.id }) });
        closeModal(); toast(item ? 'Task updated.' : 'Task added.'); loadAndRenderReport(mt.id, true);
      };
    });
    const atb = document.getElementById('add-task-btn'); if (atb) atb.onclick = () => openTaskModal(null);
    document.querySelectorAll('[data-act-edit]').forEach((b) => { b.onclick = () => openTaskModal(mt.action_items.find((x) => x.id === Number(b.dataset.actEdit))); });
    document.querySelectorAll('[data-act-done]').forEach((b) => { b.onclick = async () => { await api(`/api/action-items/${b.dataset.actDone}`, { method: 'PATCH', body: JSON.stringify({ status: 'Completed' }) }); toast('Marked completed.'); loadAndRenderReport(mt.id, true); }; });
    document.querySelectorAll('[data-act-rej]').forEach((b) => { b.onclick = async () => { await api(`/api/action-items/${b.dataset.actRej}`, { method: 'PATCH', body: JSON.stringify({ status: 'Rejected' }) }); toast('Item rejected.'); loadAndRenderReport(mt.id, true); }; });
    document.querySelectorAll('[data-act-del]').forEach((b) => { b.onclick = async () => { await api(`/api/action-items/${b.dataset.actDel}`, { method: 'DELETE' }); toast('Task deleted.'); loadAndRenderReport(mt.id, true); }; });
    document.querySelectorAll('[data-unr-st]').forEach((b) => { b.onclick = async () => { await api(`/api/unresolved/${b.dataset.unrSt}`, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.st }) }); toast(`Updated to ${b.dataset.st}.`); loadAndRenderReport(mt.id, true); }; });
  }

  // ---- 6. ACTION ITEMS PAGE ----
  async function renderActionItems() {
    const f = state.taskFilters;
    const qs = new URLSearchParams();
    if (f.owner !== 'All') qs.set('owner', f.owner);
    if (f.priority !== 'All') qs.set('priority', f.priority);
    if (f.status !== 'All') qs.set('status', f.status);
    if (f.search.trim()) qs.set('search', f.search.trim());
    qs.set('sort_by', f.sort_by);
    const data = await api(`/api/action-items?${qs}`);
    const items = data.items || [];
    const owners = data.owners || [];
    const body = `
      <div class="card p-4">
        <div class="grid g-4">
          <input class="input" id="tf-search" placeholder="Search tasks..." value="${esc(f.search)}" />
          <select class="select" id="tf-owner"><option value="All">All Owners</option>${owners.map((o) => `<option value="${esc(o)}" ${f.owner === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
          <select class="select" id="tf-prio"><option value="All">All Priorities</option>${['High', 'Medium', 'Low'].map((p) => `<option ${f.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
          <div class="row" style="gap:6px;flex-wrap:nowrap">
            <select class="select" id="tf-stat"><option value="All">All Status</option>${['Needs Review', 'Pending', 'Confirmed', 'Completed', 'Rejected'].map((s) => `<option ${f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
            <select class="select" id="tf-sort"><option value="deadline_asc" ${f.sort_by === 'deadline_asc' ? 'selected' : ''}>Due Soon</option><option value="deadline_desc" ${f.sort_by === 'deadline_desc' ? 'selected' : ''}>Due Late</option><option value="priority" ${f.sort_by === 'priority' ? 'selected' : ''}>Priority</option></select>
          </div>
        </div>
      </div>
      <div class="card mt-4" style="overflow:hidden">
        ${items.length === 0 ? `<div class="empty" style="border:none"><h3>No matching action items</h3><p>Analyze a meeting or change your filters.</p><a href="#/analyze" class="btn btn-primary btn-sm">Analyze New Meeting</a></div>` : `
        <div class="table-wrap"><table>
          <thead><tr><th>Task</th><th>Owner</th><th>Deadline</th><th>Priority</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>
            ${items.map((a) => `
              <tr class="${a.is_overdue ? 'overdue' : ''}">
                <td>
                  <div class="row" style="align-items:flex-start;flex-wrap:nowrap">
                    <button class="chk ${a.status === 'Completed' ? 'done' : ''}" data-chk="${a.id}" data-next="${a.status === 'Completed' ? 'Pending' : 'Completed'}">${a.status === 'Completed' ? ic('check', 12) : ''}</button>
                    <div><div class="bold ${a.status === 'Completed' ? 'strike' : ''}">${esc(a.description)}</div><a href="#/reports/${a.meeting_id}" class="text-xs" style="color:var(--primary)">${esc(a.meeting_title)}</a></div>
                  </div>
                </td>
                <td class="text-xs" style="${a.owner === 'Owner not specified' ? 'color:var(--amber-tx);font-weight:700' : ''}">${esc(a.owner)}</td>
                <td class="text-xs" style="${a.is_overdue ? 'color:var(--rose-tx);font-weight:700' : a.deadline === 'Deadline not specified' ? 'color:var(--amber-tx)' : ''}">${a.is_overdue ? '⚠ ' : ''}${esc(a.deadline)}</td>
                <td><span class="${badgeClass(a.priority)}">${esc(a.priority)}</span></td>
                <td><span class="${badgeClass(a.status)}">${esc(a.status)}</span></td>
                <td style="text-align:right;white-space:nowrap">
                  <button class="icon-btn" style="width:30px;height:30px" data-te="${a.id}">${ic('edit', 13)}</button>
                  <button class="icon-btn" style="width:30px;height:30px" data-td="${a.id}">${ic('trash', 13)}</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table></div>`}
      </div>`;
    document.getElementById('app').innerHTML = shellHtml('actions', 'Action Item Management', 'Filter, sort, complete, and export tasks across all meetings',
      `<button class="btn btn-secondary btn-xs" id="all-csv">${ic('down', 13)} Export CSV</button><button class="btn btn-primary btn-xs" id="all-add">${ic('plus', 13)} New Task</button>`, body);
    bindShellEvents();
    const bindF = () => {
      state.taskFilters.search = document.getElementById('tf-search').value;
      state.taskFilters.owner = document.getElementById('tf-owner').value;
      state.taskFilters.priority = document.getElementById('tf-prio').value;
      state.taskFilters.status = document.getElementById('tf-stat').value;
      state.taskFilters.sort_by = document.getElementById('tf-sort').value;
      renderActionItems();
    };
    ['tf-owner', 'tf-prio', 'tf-stat', 'tf-sort'].forEach((id) => { document.getElementById(id).onchange = bindF; });
    document.getElementById('tf-search').onkeydown = (e) => { if (e.key === 'Enter') bindF(); };
    document.getElementById('all-csv').onclick = () => downloadFile('/api/action-items/export/csv', 'MinuteXAI_All_Action_Items.csv').then(() => toast('Exported CSV.')).catch((e) => toast(e.message, 'error'));
    document.querySelectorAll('[data-chk]').forEach((b) => { b.onclick = async () => { await api(`/api/action-items/${b.dataset.chk}`, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.next }) }); toast(`Task marked ${b.dataset.next}.`); renderActionItems(); }; });
    document.querySelectorAll('[data-td]').forEach((b) => { b.onclick = async () => { await api(`/api/action-items/${b.dataset.td}`, { method: 'DELETE' }); toast('Task deleted.'); renderActionItems(); }; });
    const openT = (item) => openModal(item ? 'Edit Action Item' : 'New Action Item', `
      <form id="gtf" class="col">
        <div><label class="label">Task</label><input class="input" name="description" required value="${esc(item?.description || '')}" /></div>
        <div class="grid g-2"><div><label class="label">Owner</label><input class="input" name="owner" value="${esc(item?.owner || 'Owner not specified')}" /></div><div><label class="label">Deadline</label><input class="input" name="deadline" value="${esc(item?.deadline || 'Deadline not specified')}" /></div></div>
        <div class="grid g-2"><div><label class="label">Priority</label><select class="select" name="priority"><option ${item?.priority === 'High' ? 'selected' : ''}>High</option><option ${!item || item?.priority === 'Medium' ? 'selected' : ''}>Medium</option><option ${item?.priority === 'Low' ? 'selected' : ''}>Low</option></select></div><div><label class="label">Status</label><select class="select" name="status"><option ${!item || item?.status === 'Pending' ? 'selected' : ''}>Pending</option><option ${item?.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option><option ${item?.status === 'Needs Review' ? 'selected' : ''}>Needs Review</option><option ${item?.status === 'Completed' ? 'selected' : ''}>Completed</option><option ${item?.status === 'Rejected' ? 'selected' : ''}>Rejected</option></select></div></div>
        <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-sm">Save</button></div>
      </form>`, () => {
      document.getElementById('gtf').onsubmit = async (e) => {
        e.preventDefault(); const b = Object.fromEntries(new FormData(e.target).entries());
        try {
          if (item) await api(`/api/action-items/${item.id}`, { method: 'PATCH', body: JSON.stringify(b) });
          else await api('/api/action-items', { method: 'POST', body: JSON.stringify(b) });
          closeModal(); toast('Saved.'); renderActionItems();
        } catch (err) { toast(err.message, 'error'); }
      };
    });
    document.getElementById('all-add').onclick = () => openT(null);
    document.querySelectorAll('[data-te]').forEach((b) => { b.onclick = () => openT(items.find((x) => x.id === Number(b.dataset.te))); });
  }

  // ---- 7. HISTORY PAGE ----
  async function renderHistory() {
    const qs = state.historySearch.trim() ? `?search=${encodeURIComponent(state.historySearch.trim())}` : '';
    const meetings = await api(`/api/meetings${qs}`);
    const body = `
      <form class="card p-4 row" id="hs-form">
        <input class="input" id="hs-input" style="flex:1" placeholder="Search by title, summary, topic, or speaker..." value="${esc(state.historySearch)}" />
        <button class="btn btn-secondary btn-sm" type="submit">${ic('search', 14)} Search</button>
      </form>
      ${meetings.length === 0 ? `<div class="empty mt-4"><h3>No meetings found</h3><p>Analyze a meeting to build your searchable archive.</p><a href="#/analyze" class="btn btn-primary btn-sm">Analyze New Meeting</a></div>` : `
      <div class="grid eval-grid mt-4">
        ${meetings.map((m) => `
          <div class="card lift p-5 col" style="justify-content:space-between">
            <div>
              <div class="between" style="align-items:flex-start"><a href="#/reports/${m.id}" style="font-size:15px;font-weight:800">${esc(m.title)}</a><span class="${badgeClass(m.status)}">${esc(m.status)}</span></div>
              <div class="text-xs muted mt-1">${fmtDate(m.meeting_date)} • ${(m.participants || []).length} speakers • ${esc(m.source_type)}</div>
              <p class="text-xs mt-3" style="color:var(--text-2);line-height:1.55">${esc(m.short_summary)}</p>
              <div class="row mt-3" style="gap:6px"><span class="badge b-info">${m.decisions_count} Decisions</span><span class="badge b-purple">${m.action_items_count} Tasks (${m.completed_tasks_count} done)</span><span class="badge">${m.unresolved_count} Unresolved</span></div>
            </div>
            <div class="between" style="border-top:1px solid var(--border);padding-top:10px">
              <button class="btn btn-ghost btn-xs" style="color:var(--rose-tx)" data-mdel="${m.id}" data-mtit="${esc(m.title)}">${ic('trash', 13)} Delete</button>
              <a href="#/reports/${m.id}" class="text-xs bold" style="color:var(--primary)">Open Report →</a>
            </div>
          </div>`).join('')}
      </div>`}`;
    document.getElementById('app').innerHTML = shellHtml('history', 'Meeting History', 'Search, reopen, or manage saved meeting reports', `<a href="#/analyze" class="btn btn-primary btn-xs">${ic('sparkles', 13)} Analyze New</a>`, body);
    bindShellEvents();
    document.getElementById('hs-form').onsubmit = (e) => { e.preventDefault(); state.historySearch = document.getElementById('hs-input').value; renderHistory(); };
    document.querySelectorAll('[data-mdel]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(`Delete "${b.dataset.mtit}"?`)) return;
        await api(`/api/meetings/${b.dataset.mdel}`, { method: 'DELETE' });
        toast('Meeting deleted.'); renderHistory();
      };
    });
  }

  // ---- 8. EVALUATION PAGE ----
  async function renderEvaluation() {
    state.evalHistory = await api('/api/evaluation');
    if (!state.evalResult && state.evalHistory.length) state.evalResult = state.evalHistory[0];
    const ed = state.evalDraft;
    const m = state.evalResult?.metrics;
    const body = `
      <div class="card p-5">
        <div class="between" style="margin-bottom:10px"><h3 style="font-size:14px;font-weight:800">Pre-Annotated Sample Benchmarks</h3><span class="text-xs muted">Click to populate transcript + ground truth</span></div>
        <div class="grid g-3">
          ${state.samples.map((s) => `<button class="card p-4" style="text-align:left;cursor:pointer;background:var(--surface-2)" data-ev-sample="${esc(s.id)}"><div class="text-xs bold">${esc(s.title)}</div><div class="muted mt-1" style="font-size:11px">${(s.ground_truth?.decisions || []).length} decisions • ${(s.ground_truth?.action_items || []).length} tasks</div></button>`).join('')}
        </div>
      </div>
      <div class="grid eval-grid mt-4">
        <form class="card p-5 col" id="ev-form">
          <h3 style="font-size:15px;font-weight:800">1. Transcript &amp; Ground Truth</h3>
          <div class="grid g-3"><input class="input" id="ev-title" style="grid-column:span 2" value="${esc(ed.title)}" /><input class="input" id="ev-date" type="date" value="${esc(ed.date)}" /></div>
          <div><label class="label">Sample Transcript</label><textarea class="textarea mono" id="ev-tx" rows="7" required placeholder="Select a sample above or paste transcript...">${esc(ed.transcript)}</textarea></div>
          <div><label class="label">Ground-Truth Decisions (one per line)</label><textarea class="textarea" id="ev-dec" rows="3">${esc(ed.gtDecisions)}</textarea></div>
          <div>
            <div class="between" style="margin-bottom:6px"><label class="label" style="margin:0">Ground-Truth Action Items</label><button type="button" class="btn btn-ghost btn-xs" style="color:var(--primary)" id="ev-add-row">${ic('plus', 12)} Add row</button></div>
            <div class="col" style="gap:6px;max-height:200px;overflow-y:auto" id="ev-rows">
              ${ed.gtActions.map((r, i) => `
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr 28px;gap:6px">
                  <input class="input" style="padding:7px;font-size:11.5px" data-evr="${i}" data-f="description" value="${esc(r.description)}" placeholder="Task" />
                  <input class="input" style="padding:7px;font-size:11.5px" data-evr="${i}" data-f="owner" value="${esc(r.owner)}" placeholder="Owner" />
                  <input class="input" style="padding:7px;font-size:11.5px" data-evr="${i}" data-f="deadline" value="${esc(r.deadline)}" placeholder="Deadline" />
                  <button type="button" class="btn btn-ghost btn-xs" data-evdel="${i}">${ic('trash', 12)}</button>
                </div>`).join('')}
            </div>
          </div>
          <div class="between" style="background:var(--surface-2);padding:10px 14px;border-radius:11px"><span class="text-xs bold">Match Threshold: <b id="ev-th-val">${Number(ed.threshold).toFixed(2)}</b></span><input type="range" id="ev-th" min="0.15" max="0.85" step="0.05" value="${ed.threshold}" style="width:150px" /></div>
          <button type="submit" class="btn btn-primary">${ic('play', 14)} Run Precision &amp; Recall Evaluation</button>
        </form>
        <div class="col">
          <div class="card p-5 col">
            <div class="between"><h3 style="font-size:15px;font-weight:800">2. Evaluation Metrics</h3>${state.evalResult ? `<span class="badge">${esc(state.evalResult.analysis_engine)}</span>` : ''}</div>
            ${!m ? `<div class="empty"><p>Pick a sample benchmark and click <b>Run Evaluation</b> to compute Precision, Recall, F1, Owner Accuracy, and Deadline Accuracy.</p></div>` : `
              <div style="background:var(--grad);color:#fff;border-radius:16px;padding:18px;text-align:center">
                <div style="font-size:11px;font-weight:700;opacity:.85;text-transform:uppercase;letter-spacing:.06em">Overall Combined Metrics (Micro)</div>
                <div class="grid g-3 mt-3" style="gap:8px">
                  <div><div style="font-size:21px;font-weight:850">${fmtPct(m.overall.precision)}</div><div style="font-size:11px;opacity:.85">Precision</div></div>
                  <div><div style="font-size:21px;font-weight:850">${fmtPct(m.overall.recall)}</div><div style="font-size:11px;opacity:.85">Recall</div></div>
                  <div><div style="font-size:21px;font-weight:850">${fmtPct(m.overall.f1_score)}</div><div style="font-size:11px;opacity:.85">F1 Score</div></div>
                </div>
              </div>
              <div class="grid g-2" style="gap:10px">
                <div class="card p-4" style="padding:14px 12px"><div class="text-xs bold">Decision Extraction</div><div style="display:flex;justify-content:space-between;gap:6px;margin-top:8px;text-align:center;font-size:12.5px"><div><b>${fmtPct(m.decisions.precision)}</b><div class="muted" style="font-size:10px">Prec</div></div><div><b>${fmtPct(m.decisions.recall)}</b><div class="muted" style="font-size:10px">Rec</div></div><div><b>${fmtPct(m.decisions.f1_score)}</b><div class="muted" style="font-size:10px">F1</div></div></div><div class="muted mt-2" style="font-size:10.5px;text-align:center">TP:${m.decisions.true_positives} FP:${m.decisions.false_positives} FN:${m.decisions.false_negatives}</div></div>
                <div class="card p-4" style="padding:14px 12px"><div class="text-xs bold">Action-Item Extraction</div><div style="display:flex;justify-content:space-between;gap:6px;margin-top:8px;text-align:center;font-size:12.5px"><div><b>${fmtPct(m.action_items.precision)}</b><div class="muted" style="font-size:10px">Prec</div></div><div><b>${fmtPct(m.action_items.recall)}</b><div class="muted" style="font-size:10px">Rec</div></div><div><b>${fmtPct(m.action_items.f1_score)}</b><div class="muted" style="font-size:10px">F1</div></div></div><div class="muted mt-2" style="font-size:10.5px;text-align:center">TP:${m.action_items.true_positives} FP:${m.action_items.false_positives} FN:${m.action_items.false_negatives}</div></div>
                <div class="card p-4" style="padding:14px 12px"><div class="text-xs bold">Owner Accuracy</div><div style="font-size:22px;font-weight:850;color:var(--emerald-tx);margin-top:4px">${fmtPct(m.owner_accuracy.accuracy)}</div><div class="text-xs muted">${m.owner_accuracy.correct}/${m.owner_accuracy.total} matched correct</div></div>
                <div class="card p-4" style="padding:14px 12px"><div class="text-xs bold">Deadline Accuracy</div><div style="font-size:22px;font-weight:850;color:var(--emerald-tx);margin-top:4px">${fmtPct(m.deadline_accuracy.accuracy)}</div><div class="text-xs muted">${m.deadline_accuracy.correct}/${m.deadline_accuracy.total} matched correct</div></div>
              </div>
              <div class="banner banner-blue"><div class="text-xs"><b>Formulas:</b> Precision = TP / (TP + FP) • Recall = TP / (TP + FN) • F1 = 2×(P×R)/(P+R)<br/>${esc(m.disclaimer)}</div></div>
              ${(m.decisions.matches || []).length ? `<div class="card p-4" style="background:var(--emerald-bg);border-color:var(--emerald-bd)"><div class="text-xs bold" style="color:var(--emerald-tx)">Matched Decisions — TP (${m.decisions.matches.length})</div>${m.decisions.matches.map((dm) => `<div class="text-xs mt-1">✓ ${esc(dm.ground_truth)} <span class="mono muted">(sim ${dm.similarity})</span></div>`).join('')}</div>` : ''}
              ${(m.action_items.matches || []).length ? `<div class="card p-4"><div class="text-xs bold" style="margin-bottom:6px">Matched Action Items — TP (${m.action_items.matches.length})</div><div class="col" style="gap:6px;max-height:200px;overflow-y:auto">${m.action_items.matches.map((mt) => `<div style="border:1px solid var(--border);background:var(--surface-2);border-radius:10px;padding:9px;font-size:11.5px"><div class="between"><b>${esc(mt.ground_truth)}</b><span class="mono" style="color:var(--primary)">sim ${mt.similarity}</span></div><div class="row mt-1" style="gap:12px"><span>${mt.owner_correct ? '✓' : '✗'} Owner: <b>${esc(mt.pred_owner)}</b> (gt: ${esc(mt.gt_owner)})</span><span>${mt.deadline_correct ? '✓' : '✗'} Deadline: <b>${esc(mt.pred_deadline)}</b> (gt: ${esc(mt.gt_deadline)})</span></div></div>`).join('')}</div></div>` : ''}
              ${((m.decisions.false_negative_items || []).length || (m.action_items.false_negative_items || []).length || (m.decisions.false_positive_items || []).length || (m.action_items.false_positive_items || []).length) ? `
                <div class="grid g-2">
                  <div class="card p-4" style="background:var(--amber-bg);border-color:var(--amber-bd)">
                    <div class="text-xs bold" style="color:var(--amber-tx)">Missed Items — FN (${(m.decisions.false_negative_items || []).length + (m.action_items.false_negative_items || []).length})</div>
                    ${(m.decisions.false_negative_items || []).map((d) => `<div class="text-xs mt-1">• [Decision] ${esc(d)}</div>`).join('')}
                    ${(m.action_items.false_negative_items || []).map((a) => `<div class="text-xs mt-1">• [Task] ${esc(a.description)}</div>`).join('')}
                  </div>
                  <div class="card p-4" style="background:var(--rose-bg);border-color:var(--rose-bd)">
                    <div class="text-xs bold" style="color:var(--rose-tx)">Extra / Incorrect — FP (${(m.decisions.false_positive_items || []).length + (m.action_items.false_positive_items || []).length})</div>
                    ${(m.decisions.false_positive_items || []).map((d) => `<div class="text-xs mt-1">• [Decision] ${esc(d)}</div>`).join('')}
                    ${(m.action_items.false_positive_items || []).map((a) => `<div class="text-xs mt-1">• [Task] ${esc(a.description)}</div>`).join('')}
                  </div>
                </div>` : ''}`}
          </div>
          ${state.evalHistory.length ? `<div class="card p-5"><div class="label">Saved Evaluation History (${state.evalHistory.length})</div><div class="col" style="gap:6px;max-height:170px;overflow-y:auto">${state.evalHistory.map((h) => `<button class="between" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface-2);cursor:pointer;font-size:12px" data-evh="${h.id}"><b>${esc(h.title)}</b><span style="color:var(--primary);font-weight:700">F1: ${fmtPct(h.metrics?.overall?.f1_score)}</span></button>`).join('')}</div></div>` : ''}
        </div>
      </div>`;
    document.getElementById('app').innerHTML = shellHtml('evaluation', 'Evaluation & Performance', 'Precision, Recall, F1 Score, Owner & Deadline Accuracy', '', body);
    bindShellEvents();
    const syncEv = () => {
      ed.title = document.getElementById('ev-title').value;
      ed.date = document.getElementById('ev-date').value;
      ed.transcript = document.getElementById('ev-tx').value;
      ed.gtDecisions = document.getElementById('ev-dec').value;
      ed.threshold = Number(document.getElementById('ev-th').value);
      document.querySelectorAll('[data-evr]').forEach((el) => { ed.gtActions[Number(el.dataset.evr)][el.dataset.f] = el.value; });
    };
    document.getElementById('ev-th').oninput = (e) => { document.getElementById('ev-th-val').textContent = Number(e.target.value).toFixed(2); };
    document.getElementById('ev-add-row').onclick = () => { syncEv(); ed.gtActions.push({ description: '', owner: 'Owner not specified', deadline: 'Deadline not specified' }); renderEvaluation(); };
    document.querySelectorAll('[data-evdel]').forEach((b) => { b.onclick = () => { syncEv(); ed.gtActions.splice(Number(b.dataset.evdel), 1); renderEvaluation(); }; });
    document.querySelectorAll('[data-ev-sample]').forEach((b) => {
      b.onclick = () => {
        const s = state.samples.find((x) => x.id === b.dataset.evSample);
        if (!s) return;
        state.evalDraft = { title: `${s.title} — Benchmark`, date: s.meeting_date, transcript: s.transcript, gtDecisions: (s.ground_truth.decisions || []).join('\n'), gtActions: (s.ground_truth.action_items || []).map((a) => ({ ...a })), threshold: ed.threshold };
        toast(`Loaded benchmark: ${s.title}`, 'info'); renderEvaluation();
      };
    });
    document.querySelectorAll('[data-evh]').forEach((b) => { b.onclick = () => { state.evalResult = state.evalHistory.find((x) => x.id === Number(b.dataset.evh)); renderEvaluation(); }; });
    document.getElementById('ev-form').onsubmit = async (e) => {
      e.preventDefault(); syncEv();
      try {
        state.evalResult = await api('/api/evaluation/run', {
          method: 'POST',
          body: JSON.stringify({ title: ed.title, meeting_date: ed.date, transcript: ed.transcript, ground_truth_decisions: ed.gtDecisions.split('\n').map((x) => x.trim()).filter(Boolean), ground_truth_action_items: ed.gtActions.filter((a) => a.description.trim()), similarity_threshold: ed.threshold }),
        });
        toast('Evaluation completed!'); renderEvaluation();
      } catch (err) { toast(err.message, 'error'); }
    };
  }

  // ---- 9. SETTINGS PAGE ----
  function renderSettings() {
    const s = state.system;
    const body = `
      <div class="grid g-2">
        <div class="card p-5 col">
          <h3 style="font-size:15px;font-weight:800">Appearance</h3>
          <div class="between" style="padding:14px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2)">
            <div><div class="bold text-sm">Dark Mode</div><div class="text-xs muted">Switch between light SaaS and deep navy theme</div></div>
            <button class="btn btn-secondary btn-xs" id="set-theme">${state.dark ? 'Switch to Light' : 'Switch to Dark'}</button>
          </div>
          <div style="padding:14px;border-radius:12px;border:1px solid var(--border)">
            <div class="label">Account</div>
            ${state.user ? `<div class="bold text-sm">${esc(state.user.full_name)}</div><div class="text-xs muted">${esc(state.user.email)} • ${esc(state.user.role)}</div>` : `<div class="text-xs muted">Guest workspace mode. API keys are never exposed to the browser.</div>`}
          </div>
        </div>
        <div class="card p-5 col">
          <h3 style="font-size:15px;font-weight:800">Backend AI &amp; Infrastructure Status</h3>
          <div class="between" style="padding:12px;border:1px solid var(--border);border-radius:12px"><div><b class="text-sm">Analysis Engine</b><div class="text-xs muted">Configure OPENAI_API_KEY or GEMINI_API_KEY in backend/.env</div></div><span class="badge b-confirmed">${esc(s?.active_llm_engine || 'nlp_local')}</span></div>
          <div class="between" style="padding:12px;border:1px solid var(--border);border-radius:12px"><div><b class="text-sm">Whisper Speech-to-Text</b><div class="text-xs muted">OpenAI Whisper API or local faster-whisper + ffmpeg</div></div><span class="badge ${s?.whisper?.available ? 'b-confirmed' : 'b-needs-review'}">${s?.whisper?.available ? esc(s.whisper.backend) : 'Not configured'}</span></div>
          <div class="between" style="padding:12px;border:1px solid var(--border);border-radius:12px"><div><b class="text-sm">Database</b><div class="text-xs muted">Switch to Supabase/PostgreSQL via DATABASE_URL</div></div><span class="badge b-info">${esc((s?.database_dialect || 'sqlite').toUpperCase())}</span></div>
        </div>
        <div class="card p-5" style="grid-column:1 / -1">
          <h3 style="font-size:15px;font-weight:800;margin-bottom:12px">Mandatory Accuracy Guardrails (Always Active)</h3>
          <div class="grid g-4">${(s?.accuracy_guardrails || []).map((r) => `<div style="padding:11px;border-radius:11px;background:var(--emerald-bg);border:1px solid var(--emerald-bd);color:var(--emerald-tx);font-size:12px;font-weight:600">✓ ${esc(r)}</div>`).join('')}</div>
        </div>
      </div>`;
    document.getElementById('app').innerHTML = shellHtml('settings', 'Settings', 'Appearance, AI engine configuration, Whisper, and database status', '', body);
    bindShellEvents();
    document.getElementById('set-theme').onclick = toggleTheme;
  }

  // ---- Router ----
  async function render() {
    const r = currentRoute();
    if (r.page === 'landing') return renderLanding();
    if (r.page === 'login') return renderAuth('login');
    if (r.page === 'dashboard') return renderDashboard();
    if (r.page === 'analyze') return renderAnalyze();
    if (r.page === 'report') return loadAndRenderReport(r.id);
    if (r.page === 'actions') return renderActionItems();
    if (r.page === 'history') return renderHistory();
    if (r.page === 'evaluation') return renderEvaluation();
    if (r.page === 'settings') return renderSettings();
  }

  async function boot() {
    try {
      const [sys, samples] = await Promise.all([api('/api/system/status'), api('/api/samples')]);
      state.system = sys;
      state.samples = samples;
    } catch { /* ignore */ }
    window.addEventListener('hashchange', render);
    render();
  }

  boot();
})();
