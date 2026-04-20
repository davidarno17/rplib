/* ───────── Render + interactivity ───────── */

let MODE = 'jobs';           // 'jobs' | 'cats'
let JOB_STYLE = 'chips';     // 'chips' | 'plain'
let LOCKED = 'show';         // 'show' | 'hide'
let PREVIEW = 6;             // 6 | 10 | 'all'

/* Sync-enabled state, keyed by state-type+key.
   Per-report sync uses key = report name.
   Per-integration uses key = int provider. */
const ENABLED = new Set();   // e.g. 'sync:Bundle item vs Non-bundle item sales', 'int:Ship Station'

function isEnabled(r) {
  if (r.state === 'ready') return true;
  if (r.state === 'sync') return ENABLED.has('sync:'+r.n) || ENABLED.has('sync:*'); // '*' would be global
  if (r.state === 'int')  return ENABLED.has('int:'+(r.int||''));
  return true;
}

/* ───────── State tag HTML ───────── */
function stateTag(r) {
  if (isEnabled(r)) return '';
  if (r.state === 'sync') {
    return `<span class="state-tag sync" title="Requires enabling data sync">
      <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M2 6a4 4 0 017-2.5M10 6a4 4 0 01-7 2.5M9 3v2H7M3 9V7h2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      Sync off</span>`;
  }
  if (r.state === 'int') {
    return `<span class="state-tag int" title="Requires 3rd-party integration">
      <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M4 3v3M8 3v3M3 6h6v2a3 3 0 01-6 0V6z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
      ${r.int || 'Connect'}</span>`;
  }
  return '';
}

/* ───────── Report line ───────── */
function renderReportItem(r) {
  if (LOCKED === 'hide' && !isEnabled(r)) return '';
  const locked = !isEnabled(r);
  const lockedClass = locked ? (r.state === 'sync' ? 'locked-sync' : 'locked-int') : '';
  const isStarred = STARRED.has(r.n);
  return `
    <a class="report-item ${lockedClass}" data-name="${r.n.toLowerCase()}" data-state="${r.state}">
      <span class="bullet"></span>
      <span class="name">${r.n}</span>
      ${stateTag(r)}
      <svg class="star ${isStarred?'starred':''}" data-star="${r.n}" width="14" height="14" viewBox="0 0 16 16" fill="${isStarred?'currentColor':'none'}"><path d="M8 2l1.8 3.8 4.2.6-3 3 .7 4.2L8 11.6 4.3 13.6l.7-4.2-3-3 4.2-.6L8 2z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
    </a>`;
}

/* ───────── Sidebar ───────── */
function renderSidebar() {
  const nav = document.getElementById('nav');
  const label = document.getElementById('side-label');

  if (MODE === 'jobs') {
    label.textContent = 'Questions';
    nav.innerHTML = `
      <a class="active" data-scroll="all"><span class="label"><svg class="cat-icon" viewBox="0 0 16 16" fill="none"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>All questions</span></span><span class="count">${JOBS.length}</span></a>
    ` + JOBS.map(j => `
      <a data-job="${j.id}"><span class="label">${(ICONS[j.icon]||ICONS.chart).replace('<svg','<svg class="cat-icon"')}<span>${j.title}</span></span><span class="count">${j.reports.length}</span></a>
    `).join('');
    nav.querySelectorAll('[data-job]').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const job = JOBS.find(j => j.id === a.dataset.job);
        openDrawer(job);
      });
    });
    nav.querySelector('[data-scroll="all"]').addEventListener('click', e => {
      e.preventDefault();
      window.scrollTo({top:0,behavior:'smooth'});
    });
  } else {
    label.textContent = 'Categories';
    nav.innerHTML = `
      <a class="active" data-scroll="all"><span class="label"><svg class="cat-icon" viewBox="0 0 16 16" fill="none"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>All reports</span></span><span class="count">${totalReports()}</span></a>
    ` + CATEGORIES.map(c => `
      <a data-scroll="${c.id}"><span class="label">${(ICONS[c.icon]||ICONS.chart).replace('<svg','<svg class="cat-icon"')}<span>${c.name}</span></span><span class="count">${c.reports.length}</span></a>
    `).join('');
    nav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        nav.querySelectorAll('a').forEach(x => x.classList.remove('active'));
        a.classList.add('active');
        const tgt = a.dataset.scroll;
        if (tgt === 'all') { window.scrollTo({top:0,behavior:'smooth'}); return; }
        const el = document.getElementById('sec-' + tgt);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 16;
          window.scrollTo({top:y, behavior:'smooth'});
        }
      });
    });
  }
  document.getElementById('starred-count').textContent = STARRED.size;
}

/* ───────── Jobs grid (editorial) ───────── */
function renderJobsGrid() {
  const el = document.getElementById('jobs-grid');
  el.dataset.style = JOB_STYLE;
  el.dataset.jobLayout = JOB_LAYOUT;

  el.innerHTML = JOBS.map((j, idx) => {
    const reports = jobReports(j);
    const readyCount = reports.filter(r => r.state === 'ready').length;
    const lockedCount = reports.length - readyCount;
    // a few sample reports, prefer ready ones
    const samples = [...reports.filter(r=>r.state==='ready'), ...reports.filter(r=>r.state!=='ready')].slice(0, 3);

    const chips = reports.filter(r => r.state === 'ready').slice(0, 3);
    const extra = reports.length - chips.length;
    const chipsHTML = JOB_STYLE === 'chips'
      ? `<div class="job-chips">
          ${chips.map(r => `<span class="job-chip">${r.n}</span>`).join('')}
          ${extra > 0 ? `<span class="job-chip more">+${extra} more</span>` : ''}
        </div>`
      : '';

    return `
      <div class="job-card job-${j.color}" data-job="${j.id}">
        <div class="job-top">
          <div class="job-ico">${ICONS[j.icon]||ICONS.chart}</div>
          <div class="job-heading">
            <h3>${j.title}</h3>
            <div class="job-count-inline">
              ${reports.length} reports
            </div>
          </div>
        </div>
        <p class="job-sub">${j.sub}</p>
        ${chipsHTML}
      </div>`;
  }).join('') + `
    <div class="job-card job-help-card">
      <div class="job-top">
        <div class="job-ico" style="background:var(--success-soft);color:#0F7B39;">
          <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H8l-3 2v-2H2V3z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="5.5" cy="7" r="0.8" fill="currentColor"/><circle cx="8" cy="7" r="0.8" fill="currentColor"/><circle cx="10.5" cy="7" r="0.8" fill="currentColor"/></svg>
        </div>
        <div class="job-heading">
          <h3>Can't find your report?</h3>
          <div class="job-count-inline">We'll build it for you</div>
        </div>
      </div>
      <p class="job-sub">Our <strong>live chat support</strong> team can create or modify any report — <strong>absolutely free</strong>.</p>
      <div class="job-help-actions">
        <a class="job-help-chat" href="#">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H8l-3 2v-2H2V3z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
          Chat with us now
        </a>
      </div>
    </div>
  `;

  el.querySelectorAll('.job-card:not(.job-help-card)').forEach(c => {
    c.addEventListener('click', () => {
      const job = JOBS.find(j => j.id === c.dataset.job);
      openDrawer(job);
    });
  });
}

/* ───────── 3rd-party Integrations section ───────── */
let INT_STYLE = 'badge';   // 'badge' | 'border' | 'dot'
let INT_ORDER = 'default'; // 'default' | 'connected' | 'reports'
let JOB_LAYOUT = 'text-first'; // 'default' | 'text-first' | 'no-icon' | 'big-text'

function renderIntegrations() {
  const host = document.getElementById('integrations-section');
  if (!host) return;

  // Sort integrations based on order preference
  let sortedIntegs = [...INTEGRATIONS];
  if (INT_ORDER === 'connected') {
    sortedIntegs.sort((a, b) => {
      const ac = ENABLED.has('int:'+a.name) || a.connected ? 1 : 0;
      const bc = ENABLED.has('int:'+b.name) || b.connected ? 1 : 0;
      return bc - ac;
    });
  } else if (INT_ORDER === 'reports') {
    sortedIntegs.sort((a, b) => integrationReports(b).length - integrationReports(a).length);
  }

  // Apply style attribute to host for CSS variants
  host.dataset.intStyle = INT_STYLE;
  host.dataset.intOrder = INT_ORDER;

  const cards = sortedIntegs.map(integ => {
    const reports = integrationReports(integ);
    const connected = ENABLED.has('int:'+integ.name) || integ.connected;
    const statusLabel = connected ? 'Connected' : 'Not connected';
    const fg = integ.fg || '#fff';

    return `
      <div class="int-card ${connected?'connected':''}" data-int="${integ.id}" data-reports="${reports.length}">
        <div class="int-top">
          <div class="int-logo" style="background:${integ.color}; color:${fg};">${integ.initial}</div>
          <div class="int-name-block">
            <div class="int-name">${integ.name}</div>
            <span class="int-status">${statusLabel}</span>
          </div>
        </div>
        <p class="int-meta"><strong>${reports.length}</strong> report${reports.length===1?'':'s'} · ${integ.kind}</p>
        <div class="int-action">
          <span class="int-connect">${connected ? 'View reports' : 'Connect →'}</span>
          <svg class="int-arrow" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M5 3l5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
      </div>`;
  }).join('');

  const totalInt = INTEGRATIONS.reduce((n,i) => n + integrationReports(i).length, 0);
  const connectedCount = INTEGRATIONS.filter(i => ENABLED.has('int:'+i.name) || i.connected).length;

  host.innerHTML = `
    <div class="int-header">
      <div>
        <h2 class="int-title">3rd-party integrations</h2>
        <p class="int-sub">Connect external apps to unlock additional reports.</p>
      </div>
      <div class="int-count"><strong>${connectedCount}</strong> of ${INTEGRATIONS.length} connected</div>
    </div>
    <div class="int-grid">${cards}</div>
  `;

  host.querySelectorAll('.int-card').forEach(c => {
    c.addEventListener('click', () => {
      const integ = INTEGRATIONS.find(i => i.id === c.dataset.int);
      openIntegrationDrawer(integ);
    });
  });
}

/* ───────── Category section ───────── */
function renderCategorySection(cat) {
  const total = cat.reports.length;
  let shown = cat.reports;
  if (LOCKED === 'hide') shown = shown.filter(r => isEnabled({...r, state: r.state||'ready'}));
  const totalShown = shown.length;
  const preview = PREVIEW === 'all' ? shown : shown.slice(0, PREVIEW);
  const remaining = totalShown - preview.length;

  return `
    <section class="section" id="sec-${cat.id}">
      <div class="section-head">
        <div class="left">
          <div class="section-icon ${cat.color}">${ICONS[cat.icon]||ICONS.chart}</div>
          <div class="section-title-row">
            <h2>${cat.name} <span class="count-pill">${totalShown}</span></h2>
            <p>${cat.desc}${cat.integration?` · Requires <strong>${cat.integration}</strong> integration`:''}</p>
          </div>
        </div>
        ${remaining > 0 ? `<a class="view-all" data-expand="${cat.id}">Show all ${totalShown} →</a>` : ''}
      </div>
      <div class="report-grid" data-grid="${cat.id}">
        ${preview.map(r => renderReportItem({...r, state: r.state||'ready'})).join('')}
      </div>
    </section>`;
}

function renderCats(hostId) {
  const container = document.getElementById(hostId);
  if (!container) return;
  // In jobs mode, the category list only shows non-integration categories (integrations have their own section).
  // In cats mode, show everything.
  const cats = MODE === 'jobs'
    ? CATEGORIES.filter(c => !c.reports.some(r => r.state === 'int'))
    : CATEGORIES;
  container.innerHTML = cats.map(renderCategorySection).join('');

  container.querySelectorAll('[data-expand]').forEach(b => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      const id = b.dataset.expand;
      const cat = CATEGORIES.find(c => c.id === id);
      const grid = container.querySelector(`[data-grid="${id}"]`);
      let reports = cat.reports;
      if (LOCKED === 'hide') reports = reports.filter(r => isEnabled({...r, state: r.state||'ready'}));
      grid.innerHTML = reports.map(r => renderReportItem({...r, state: r.state||'ready'})).join('');
      b.remove();
      attachStars(grid);
    });
  });

  attachStars(container);
}

function attachStars(root) {
  root.querySelectorAll('.star').forEach(s => {
    s.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const n = s.dataset.star;
      if (STARRED.has(n)) STARRED.delete(n); else STARRED.add(n);
      renderAll();
    });
  });
}

/* ───────── Drawer ───────── */
let currentJob = null;
const scrim = document.getElementById('scrim');
const drawer = document.getElementById('drawer');

function openDrawer(job) {
  currentJob = job;
  const colorClass = 'job-'+job.color;
  const dico = document.getElementById('drawer-ico');
  dico.className = 'job-ico '+colorClass;
  dico.style.background = '';
  dico.style.color = '';
  dico.innerHTML = ICONS[job.icon]||ICONS.chart;
  document.getElementById('drawer-title').textContent = job.title;
  document.getElementById('drawer-sub').textContent = job.sub;
  renderDrawerBody(job);
  scrim.classList.add('open');
  drawer.classList.add('open');
}
function closeDrawer() {
  currentJob = null;
  scrim.classList.remove('open');
  drawer.classList.remove('open');
}

function openIntegrationDrawer(integ) {
  currentJob = null;
  const reports = integrationReports(integ);
  const connected = ENABLED.has('int:'+integ.name) || integ.connected;
  const fg = integ.fg || '#fff';

  const dico = document.getElementById('drawer-ico');
  dico.className = 'job-ico';
  dico.style.background = integ.color;
  dico.style.color = fg;
  dico.innerHTML = `<span style="font-size:16px;font-weight:700;letter-spacing:-0.02em;">${integ.initial}</span>`;

  document.getElementById('drawer-title').textContent = integ.name;
  document.getElementById('drawer-sub').textContent = `${reports.length} report${reports.length===1?'':'s'} · ${integ.kind}`;

  const body = document.getElementById('drawer-body');
  const key = 'int:'+integ.name;
  let html = '';

  if (connected) {
    html += `<div class="locked-group enabled" style="margin-top:10px;">
      <div class="locked-banner">
        <div class="lb-ico">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M5 10l3 3 7-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div class="lb-text">
          <h4>Connected to ${integ.name}</h4>
          <p>All reports below are flowing live.</p>
        </div>
        <div class="toggle on" data-toggle="${key}">
          <span class="track"></span><span class="thumb"></span>
          <input type="checkbox" checked/>
        </div>
      </div>
      <div class="report-grid" style="grid-template-columns: 1fr;">
        ${reports.map(r => renderReportItem({...r, state: 'ready'})).join('')}
      </div>
    </div>`;
  } else {
    html += `<div class="locked-group int" style="margin-top:10px;">
      <div class="locked-banner int">
        <div class="lb-ico">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 3v5M13 3v5M5 8h10v3a5 5 0 01-5 5v2M5 8v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        </div>
        <div class="lb-text">
          <h4>Connect ${integ.name} to unlock ${reports.length} reports</h4>
          <p>One-time connect. Data will flow automatically after that.</p>
        </div>
        <button class="connect-btn primary" data-connect="${key}">Connect →</button>
      </div>
      <div class="report-grid" style="grid-template-columns: 1fr;">
        ${reports.map(r => renderReportItem(r)).join('')}
      </div>
    </div>`;
  }

  body.innerHTML = html;
  attachStars(body);
  attachToggles(body);

  scrim.classList.add('open');
  drawer.classList.add('open');
}
function openCategoryDrawer(cat) {
  currentJob = null;
  const dico = document.getElementById('drawer-ico');
  dico.className = 'job-ico';
  dico.style.background = '';
  dico.style.color = '';
  const colorClass = cat.color;
  dico.classList.add('section-icon', colorClass);
  dico.innerHTML = ICONS[cat.icon] || ICONS.chart;
  document.getElementById('drawer-title').textContent = cat.name;
  document.getElementById('drawer-sub').textContent = cat.desc;

  const body = document.getElementById('drawer-body');
  const reports = cat.reports.map(r => ({...r, state: r.state || 'ready'}));
  const ready = reports.filter(r => r.state === 'ready');
  const sync = reports.filter(r => r.state === 'sync');
  const int = reports.filter(r => r.state === 'int');

  let html = '';
  if (ready.length) {
    html += `<div class="group-label">Available now · ${ready.length}</div>
      <div class="report-grid" style="grid-template-columns: 1fr; padding: 4px 10px 4px;">
        ${ready.map(r => renderReportItem(r)).join('')}
      </div>`;
  }

  if (sync.length) {
    const syncKey = 'sync:' + cat.id;
    const on = ENABLED.has(syncKey);
    html += `
      <div class="locked-group ${on ? 'enabled' : ''}" data-enable-key="${syncKey}">
        <div class="locked-banner">
          <div class="lb-ico">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M3 10a7 7 0 0112-4.5M17 10a7 7 0 01-12 4.5M15 3v3h-3M5 17v-3h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
          <div class="lb-text">
            <h4>${on ? 'Sync enabled — data is flowing' : 'Turn on sync to unlock ' + sync.length + ' more'}</h4>
            <p>${on ? 'These reports now update alongside your default data.' : 'These reports need an extra sync. It\'s free — we just don\'t sync them by default to keep things fast.'}</p>
          </div>
          <div class="toggle ${on ? 'on' : ''}" data-toggle="${syncKey}">
            <span class="track"></span><span class="thumb"></span>
            <input type="checkbox" ${on ? 'checked' : ''}/>
          </div>
        </div>
        <div class="report-grid" style="grid-template-columns: 1fr;">
          ${sync.map(r => renderReportItem(r)).join('')}
        </div>
      </div>`;
  }

  const byInt = {};
  int.forEach(r => { (byInt[r.int || 'Integration'] ||= []).push(r); });
  Object.entries(byInt).forEach(([name, list]) => {
    const key = 'int:' + name;
    const on = ENABLED.has(key);
    html += `
      <div class="locked-group int ${on ? 'enabled' : ''}" data-enable-key="${key}">
        <div class="locked-banner int">
          <div class="lb-ico">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 3v5M13 3v5M5 8h10v3a5 5 0 01-5 5v2M5 8v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </div>
          <div class="lb-text">
            <h4>${on ? 'Connected to ' + name : 'Connect ' + name + ' to unlock ' + list.length + ' reports'}</h4>
            <p>${on ? 'Reports below are live.' : name + ' account required. One-time connect, data flows automatically after that.'}</p>
          </div>
          ${on
            ? `<div class="toggle int on" data-toggle="${key}"><span class="track"></span><span class="thumb"></span><input type="checkbox" checked/></div>`
            : `<button class="connect-btn primary" data-connect="${key}">Connect →</button>`
          }
        </div>
        <div class="report-grid" style="grid-template-columns: 1fr;">
          ${list.map(r => renderReportItem(r)).join('')}
        </div>
      </div>`;
  });

  // Help footer
  html += `
    <div class="drawer-footer">
      <div class="drawer-help">
        <div class="drawer-help-icon">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H8l-3 2v-2H2V3z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="5.5" cy="7" r="0.8" fill="currentColor"/><circle cx="8" cy="7" r="0.8" fill="currentColor"/><circle cx="10.5" cy="7" r="0.8" fill="currentColor"/></svg>
        </div>
        <div>
          <p>Can't find what you're looking for? Our <strong>live chat support team</strong> can help create or modify any report for you — <strong>absolutely free</strong>.</p>
          <div class="drawer-help-actions">
            <a class="drawer-chat-btn" href="#">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H8l-3 2v-2H2V3z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
              Chat with us now
              <span class="drawer-recommended">Recommended</span>
            </a>
            <a class="drawer-custom-link" href="#">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
              Create custom report
            </a>
          </div>
        </div>
      </div>
    </div>
  `;

  body.innerHTML = html;
  attachStars(body);
  attachToggles(body);

  scrim.classList.add('open');
  drawer.classList.add('open');
}

scrim.addEventListener('click', closeDrawer);
document.getElementById('drawer-close').addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
});

function renderDrawerBody(job) {
  const body = document.getElementById('drawer-body');
  const reports = jobReports(job);
  const ready = reports.filter(r => r.state === 'ready');
  const sync  = reports.filter(r => r.state === 'sync');
  const int   = reports.filter(r => r.state === 'int');

  let html = '';
  if (ready.length) {
    html += `<div class="group-label">Available now · ${ready.length}</div>
      <div class="report-grid" style="grid-template-columns: 1fr; padding: 4px 10px 4px;">
        ${ready.map(r => renderReportItem(r)).join('')}
      </div>`;
  }

  // Sync group — single bundle, toggle enables all synced reports in this job
  if (sync.length) {
    const syncKey = 'sync:'+job.id;
    const on = ENABLED.has(syncKey);
    html += `
      <div class="locked-group ${on?'enabled':''}" data-enable-key="${syncKey}" data-sync-kind="job:${job.id}">
        <div class="locked-banner">
          <div class="lb-ico">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M3 10a7 7 0 0112-4.5M17 10a7 7 0 01-12 4.5M15 3v3h-3M5 17v-3h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
          <div class="lb-text">
            <h4>${on?'Sync enabled — data is flowing':'Turn on sync to unlock '+sync.length+' more'}</h4>
            <p>${on?'These reports now update alongside your default data.':'These reports need an extra sync. It\'s free — we just don\'t sync them by default to keep things fast.'}</p>
          </div>
          <div class="toggle ${on?'on':''}" data-toggle="${syncKey}">
            <span class="track"></span><span class="thumb"></span>
            <input type="checkbox" ${on?'checked':''}/>
          </div>
        </div>
        <div class="report-grid" style="grid-template-columns: 1fr;">
          ${sync.map(r => renderReportItem(r)).join('')}
        </div>
      </div>`;
  }

  // Integration groups — one banner per provider
  const byInt = {};
  int.forEach(r => { (byInt[r.int||'Integration'] ||= []).push(r); });
  Object.entries(byInt).forEach(([name, list]) => {
    const key = 'int:'+name;
    const on = ENABLED.has(key);
    html += `
      <div class="locked-group int ${on?'enabled':''}" data-enable-key="${key}">
        <div class="locked-banner int">
          <div class="lb-ico">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 3v5M13 3v5M5 8h10v3a5 5 0 01-5 5v2M5 8v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </div>
          <div class="lb-text">
            <h4>${on?'Connected to '+name:'Connect '+name+' to unlock '+list.length+' reports'}</h4>
            <p>${on?'Reports below are live.':name+' account required. One-time connect, data flows automatically after that.'}</p>
          </div>
          ${on
            ? `<div class="toggle int on" data-toggle="${key}"><span class="track"></span><span class="thumb"></span><input type="checkbox" checked/></div>`
            : `<button class="connect-btn primary" data-connect="${key}">Connect →</button>`
          }
        </div>
        <div class="report-grid" style="grid-template-columns: 1fr;">
          ${list.map(r => renderReportItem(r)).join('')}
        </div>
      </div>`;
  });

  // Help + CTA footer
  html += `
    <div class="drawer-footer">
      <div class="drawer-help">
        <div class="drawer-help-icon">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H8l-3 2v-2H2V3z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="5.5" cy="7" r="0.8" fill="currentColor"/><circle cx="8" cy="7" r="0.8" fill="currentColor"/><circle cx="10.5" cy="7" r="0.8" fill="currentColor"/></svg>
        </div>
        <div>
          <p>Can't find what you're looking for? Our <strong>live chat support team</strong> can help create or modify any report for you — <strong>absolutely free</strong>.</p>
          <div class="drawer-help-actions">
            <a class="drawer-chat-btn" href="#">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H8l-3 2v-2H2V3z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
              Chat with us now
              <span class="drawer-recommended">Recommended</span>
            </a>
            <a class="drawer-custom-link" href="#">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
              Create custom report
            </a>
          </div>
        </div>
      </div>
    </div>
  `;

  body.innerHTML = html;
  attachStars(body);
  attachToggles(body);
}

function attachToggles(root) {
  root.querySelectorAll('[data-toggle]').forEach(t => {
    t.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const key = t.dataset.toggle;
      if (ENABLED.has(key)) ENABLED.delete(key); else ENABLED.add(key);
      if (currentJob) renderDrawerBody(currentJob);
      renderJobsGrid();
      renderIntegrations();
      renderCats('cats-full');
      applySearch();
    });
  });
  root.querySelectorAll('[data-connect]').forEach(b => {
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const key = b.dataset.connect;
      ENABLED.add(key);
      // Re-render drawer body for either job or integration
      const integName = key.replace(/^int:/, '');
      const integ = INTEGRATIONS.find(i => i.name === integName);
      if (integ && drawer.classList.contains('open') && !currentJob) {
        openIntegrationDrawer(integ);
      } else if (currentJob) {
        renderDrawerBody(currentJob);
      }
      renderJobsGrid();
      renderIntegrations();
      renderCats('cats-full');
      applySearch();
    });
  });
}

/* ───────── Search ───────── */
const search = document.getElementById('search');
search.addEventListener('input', applySearch);

function applySearch() {
  const q = search.value.toLowerCase().trim();
  const items = document.querySelectorAll('.report-item');
  let total = 0;

  items.forEach(it => {
    const hit = !q || it.dataset.name.includes(q);
    it.style.display = hit ? '' : 'none';
    if (hit) total++;
  });

  document.querySelectorAll('.section').forEach(sec => {
    const anyVisible = [...sec.querySelectorAll('.report-item')].some(i => i.style.display !== 'none');
    sec.style.display = (!q || anyVisible) ? '' : 'none';
  });

  if (MODE === 'jobs' && q) {
    document.querySelectorAll('#jobs-grid .job-card').forEach(c => {
      const job = JOBS.find(j => j.id === c.dataset.job);
      const anyMatch = job.reports.some(n => n.toLowerCase().includes(q)) || job.title.toLowerCase().includes(q);
      c.style.display = anyMatch ? '' : 'none';
    });
  } else {
    document.querySelectorAll('#jobs-grid .job-card').forEach(c => c.style.display = '');
  }

  const emptyEl = document.getElementById('empty');
  emptyEl.querySelector('#empty-q').textContent = `"${q}"`;

  const meta = document.getElementById('meta');
  if (q) {
    meta.innerHTML = `<strong>${total}</strong> report${total===1?'':'s'} match <strong>"${q}"</strong>`;
    const anyVis = [...document.querySelectorAll('.report-item')].some(i => i.style.display !== 'none');
    emptyEl.classList.toggle('show', !anyVis);
  } else {
    if (MODE === 'jobs') meta.innerHTML = `<strong>${totalReports()}</strong> reports across <strong>${JOBS.length}</strong> questions`;
    else meta.innerHTML = `<strong>${totalReports()}</strong> reports across <strong>${CATEGORIES.length}</strong> categories`;
    emptyEl.classList.remove('show');
  }
}

/* ───────── Mode switcher ───────── */
function setMode(m) {
  MODE = m;
  document.body.dataset.mode = m;
  document.querySelectorAll('#mode-seg button').forEach(b => b.classList.toggle('active', b.dataset.m === m));
  document.querySelectorAll('#seg-mode button').forEach(b => b.classList.toggle('active', b.dataset.m === m));
  renderSidebar();
  applySearch();
  try { localStorage.setItem('rp-mode', m); } catch(e){}
  window.parent.postMessage({type:'__edit_mode_set_keys', edits:{mode: m}}, '*');
}

document.querySelectorAll('#mode-seg button').forEach(b => {
  b.addEventListener('click', () => setMode(b.dataset.m));
});
document.querySelectorAll('#seg-mode button').forEach(b => {
  b.addEventListener('click', () => setMode(b.dataset.m));
});
document.querySelectorAll('[data-goto-mode]').forEach(b => {
  b.addEventListener('click', () => setMode(b.dataset.gotoMode));
});

document.querySelectorAll('#seg-jobstyle button').forEach(b => {
  b.addEventListener('click', () => {
    JOB_STYLE = b.dataset.s;
    document.querySelectorAll('#seg-jobstyle button').forEach(x => x.classList.toggle('active', x === b));
    renderJobsGrid();
    window.parent.postMessage({type:'__edit_mode_set_keys', edits:{jobStyle: JOB_STYLE}}, '*');
  });
});

document.querySelectorAll('#seg-locked button').forEach(b => {
  b.addEventListener('click', () => {
    LOCKED = b.dataset.l;
    document.querySelectorAll('#seg-locked button').forEach(x => x.classList.toggle('active', x === b));
    renderAll();
  });
});

document.querySelectorAll('#seg-preview button').forEach(b => {
  b.addEventListener('click', () => {
    PREVIEW = b.dataset.p === 'all' ? 'all' : parseInt(b.dataset.p, 10);
    document.querySelectorAll('#seg-preview button').forEach(x => x.classList.toggle('active', x === b));
    renderCats('cats-full');
    applySearch();
  });
});

document.querySelectorAll('#seg-intstyle button').forEach(b => {
  b.addEventListener('click', () => {
    INT_STYLE = b.dataset.is;
    document.querySelectorAll('#seg-intstyle button').forEach(x => x.classList.toggle('active', x === b));
    renderIntegrations();
    window.parent.postMessage({type:'__edit_mode_set_keys', edits:{intStyle: INT_STYLE}}, '*');
  });
});

document.querySelectorAll('#seg-intorder button').forEach(b => {
  b.addEventListener('click', () => {
    INT_ORDER = b.dataset.io;
    document.querySelectorAll('#seg-intorder button').forEach(x => x.classList.toggle('active', x === b));
    renderIntegrations();
    window.parent.postMessage({type:'__edit_mode_set_keys', edits:{intOrder: INT_ORDER}}, '*');
  });
});

document.querySelectorAll('#seg-joblayout button').forEach(b => {
  b.addEventListener('click', () => {
    JOB_LAYOUT = b.dataset.jl;
    document.querySelectorAll('#seg-joblayout button').forEach(x => x.classList.toggle('active', x === b));
    renderJobsGrid();
    window.parent.postMessage({type:'__edit_mode_set_keys', edits:{jobLayout: JOB_LAYOUT}}, '*');
  });
});

function renderCatsCompact() {
  const el = document.getElementById('cats-compact');
  if (!el) return;
  
  // Separate Shopify-native vs integration categories
  const shopifyCats = CATEGORIES.filter(c => !c.reports.some(r => r.state === 'int'));
  const intCats = CATEGORIES.filter(c => c.reports.some(r => r.state === 'int'));

  let html = shopifyCats.map(cat => renderCatCard(cat)).join('');

  if (intCats.length) {
    const connectedCount = INTEGRATIONS.filter(i => ENABLED.has('int:'+i.name) || i.connected).length;
    html += `<div style="grid-column:1/-1;margin:20px 0 8px;">
      <div class="int-header" style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;background:var(--surface);border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow-sm);">
        <div>
          <h2 style="font-size:14px;font-weight:600;letter-spacing:-0.01em;margin:0;color:var(--fg);">3rd-party integrations</h2>
          <p style="font-size:12.5px;color:var(--fg-muted);margin:2px 0 0;line-height:1.45;">Connect external apps to unlock additional reports.</p>
        </div>
        <div style="font-size:12px;color:var(--fg-subtle);font-variant-numeric:tabular-nums;white-space:nowrap;"><strong style="color:var(--fg);font-weight:600;">${connectedCount}</strong> of ${INTEGRATIONS.length} connected</div>
      </div>
    </div>`;
    html += intCats.map(cat => renderCatCard(cat)).join('');
  }

  el.innerHTML = html;

  el.querySelectorAll('.cat-card').forEach(c => {
    c.addEventListener('click', (e) => {
      e.preventDefault();
      const id = c.dataset.scroll;
      const cat = CATEGORIES.find(x => x.id === id);
      if (cat) openCategoryDrawer(cat);
    });
  });
}

function renderCatCard(cat) {
  const total = cat.reports.length;
  return `
    <a class="cat-card" data-scroll="${cat.id}" data-name="${cat.name.toLowerCase()} ${cat.reports.map(r=>r.n).join(' ').toLowerCase()}">
      <div class="cat-card-top">
        <div class="section-icon ${cat.color}" style="width:32px;height:32px;border-radius:9px;">${ICONS[cat.icon]||ICONS.chart}</div>
        <h3>${cat.name}</h3>
      </div>
      <p>${cat.desc}</p>
      <div class="cat-card-count">${total} reports</div>
    </a>`;
}

// Cats view toggle
document.querySelectorAll('#cats-view-seg button').forEach(b => {
  b.addEventListener('click', () => {
    const catsEl = document.querySelector('.m-cats');
    catsEl.dataset.catsView = b.dataset.cv;
    document.querySelectorAll('#cats-view-seg button').forEach(x => x.classList.toggle('active', x === b));
  });
});

function renderAll() {
  renderJobsGrid();
  renderIntegrations();
  renderCats('cats-full');
  renderCatsCompact();
  if (currentJob) renderDrawerBody(currentJob);
  applySearch();
  document.getElementById('starred-count').textContent = STARRED.size;
}

/* ───────── Tweak defaults ───────── */
const DEFAULTS = /*EDITMODE-BEGIN*/{
  "mode": "jobs",
  "jobStyle": "chips",
  "locked": "show",
  "preview": "6",
  "intStyle": "badge",
  "intOrder": "default",
  "jobLayout": "text-first"
}/*EDITMODE-END*/;

window.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === '__activate_edit_mode') document.getElementById('tweaks').classList.add('open');
  else if (d.type === '__deactivate_edit_mode') document.getElementById('tweaks').classList.remove('open');
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    search.focus();
  }
});

/* ───────── Init ───────── */
try {
  const saved = localStorage.getItem('rp-mode');
  if (saved && ['jobs','cats'].includes(saved)) MODE = saved;
} catch(e){}
document.body.dataset.mode = MODE;
document.querySelectorAll('#mode-seg button').forEach(b => b.classList.toggle('active', b.dataset.m === MODE));
document.querySelectorAll('#seg-mode button').forEach(b => b.classList.toggle('active', b.dataset.m === MODE));

renderSidebar();
renderJobsGrid();
renderIntegrations();
renderCats('cats-full');
renderCatsCompact();
applySearch();

window.parent.postMessage({type:'__edit_mode_available'}, '*');
