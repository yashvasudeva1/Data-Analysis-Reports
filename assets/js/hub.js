// hub.js - Shared Navigation, Mobile Drawer & Utilities for Analysis Hub
// Requires reports-data.js to be loaded first (provides REPORTS and HUB_STATS).

// Site root, derived from this script's URL so pages in reports/ link correctly.
const ROOT = new URL('../../', document.currentScript.src).href;

// ── Default User Identity ────────────────────────────────────
const USER_IDENTITY = {
  name:   'Yash Vasudeva',
  email:  'yash@analysis.hub',
  avatar: 'YV',
  role:   'Data Analyst',
  bio:    'Analyzing crime, economic, and climate datasets. Building interactive reports and KPIs.'
};

// ── Shared badge helpers ─────────────────────────────────────
function bClass(s) { return s === 'in_progress' ? 'in-progress' : s; }
function bText(s)  { return s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1); }

document.addEventListener('DOMContentLoaded', () => {

  // ── Navigation: one template for sidebar and mobile drawer ─
  const path = location.pathname;
  const file = path.includes('/reports/') ? 'reports.html' : (path.split('/').pop() || 'index.html');
  const reportCount = (typeof HUB_STATS !== 'undefined') ? HUB_STATS.total : '';
  const link = (href, label, badge) => {
    const current = file === href || file + '.html' === href;
    return `<a href="${ROOT}${href}" class="nav-item${current ? ' active' : ''}"${current ? ' aria-current="page"' : ''}><span class="nav-label">${label}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ''}</a>`;
  };
  const navHTML = `
    <div class="nav-section">
      <p class="nav-eyebrow">Menu</p>
      ${link('index.html', 'Dashboard')}
      ${link('reports.html', 'Reports', reportCount)}
      ${link('datasets.html', 'Datasets')}
      ${link('analytics.html', 'Analytics')}
    </div>
    <div class="sidebar-divider"></div>
    <div class="nav-section">
      <p class="nav-eyebrow">General</p>
      ${link('settings.html', 'Profile')}
      ${link('help.html', 'Help')}
    </div>`;

  const sidebar = document.querySelector('.sidebar');
  if (sidebar) {
    sidebar.setAttribute('aria-label', 'Main');
    sidebar.innerHTML = `<div class="sidebar-logo"><div class="logo-name" translate="no">Analysis Hub</div><div class="logo-sub">Data Reports</div></div>${navHTML}`;
  }

  // ── Skip link ─────────────────────────────────────────────
  const content = document.querySelector('.content');
  if (content) {
    content.id = content.id || 'main-content';
    content.tabIndex = -1;
    content.setAttribute('role', 'main');
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#' + content.id;
    skip.textContent = 'Skip to content';
    document.body.prepend(skip);
  }

  // ── Name canvas charts for screen readers ─────────────────
  document.querySelectorAll('canvas:not([aria-label])').forEach(c => {
    const box = c.closest('.card, .chart-box');
    const title = box && box.querySelector('.card-title, .chart-box-title, h2, h3');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', title ? title.textContent.trim() + ' chart' : 'Chart');
  });

  // ── Mobile Menu Toggle & Navigation Drawer ────────────────
  const topbar = document.querySelector('.topbar');
  if (topbar && !document.querySelector('.mobile-menu-btn')) {
    const menuBtn = document.createElement('button');
    menuBtn.className = 'mobile-menu-btn';
    menuBtn.setAttribute('aria-label', 'Open Menu');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-controls', 'mobile-nav-drawer');
    menuBtn.innerHTML = '&#9776;';
    topbar.insertBefore(menuBtn, topbar.firstChild);

    // <dialog> gives focus trapping, Escape and focus return for free.
    const backdrop = document.createElement('dialog');
    backdrop.className = 'mobile-nav-backdrop';
    backdrop.id = 'mobile-nav-drawer';
    backdrop.setAttribute('aria-label', 'Navigation menu');
    backdrop.innerHTML = `
      <div class="mobile-nav-drawer">
        <div class="mobile-drawer-header">
          <div>
            <div class="logo-name" translate="no">Analysis Hub</div>
            <div class="logo-sub">Data Reports</div>
          </div>
          <button type="button" class="mobile-drawer-close" aria-label="Close menu">&#10005;</button>
        </div>
        ${navHTML}
      </div>`;
    document.body.appendChild(backdrop);

    menuBtn.addEventListener('click', () => {
      backdrop.showModal();
      menuBtn.setAttribute('aria-expanded', 'true');
    });
    backdrop.querySelector('.mobile-drawer-close').addEventListener('click', () => backdrop.close());
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.close(); });
    backdrop.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));
  }

  // ── Global search ──────────────────────────────────────────
  const searchEl = document.getElementById('search-input');
  if (searchEl) {
    searchEl.type = 'search';
    searchEl.name = 'q';
    searchEl.autocomplete = 'off';
    searchEl.setAttribute('aria-label', searchEl.placeholder || 'Search');
    const hint = document.querySelector('.search-kbd');
    if (hint) hint.textContent = '/';
    const handleSearch = (query) => {
      const q = query.trim().toLowerCase();
      document.querySelectorAll('[data-search]').forEach(el => {
        const text = (el.dataset.search || el.textContent).toLowerCase();
        el.style.display = (q === '' || text.includes(q)) ? '' : 'none';
      });
      document.querySelectorAll('.report-card').forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = (q === '' || text.includes(q)) ? '' : 'none';
      });
      document.querySelectorAll('.report-row').forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = (q === '' || text.includes(q)) ? '' : 'none';
      });
      document.querySelectorAll('.cat-row').forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = (q === '' || text.includes(q)) ? '' : 'none';
      });
    };
    searchEl.addEventListener('input', e => handleSearch(e.target.value));
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !e.target.closest('input, textarea, select')) {
        e.preventDefault(); searchEl.focus(); searchEl.select();
      }
      if (e.key === 'Escape' && document.activeElement === searchEl) {
        searchEl.value = ''; handleSearch(''); searchEl.blur();
      }
    });
  }

  // ── Sync topbar search with local filter bar ──────────────
  const reportSearch = document.getElementById('report-search');
  if (searchEl && reportSearch) {
    searchEl.addEventListener('input', e => {
      reportSearch.value = e.target.value;
      reportSearch.dispatchEvent(new Event('input'));
    });
    reportSearch.addEventListener('input', e => { searchEl.value = e.target.value; });
  }

  // ── Label unlabelled report controls, expose tab state ────
  document.querySelectorAll('.content input, .content select').forEach(el => {
    if (el.labels.length || el.hasAttribute('aria-label')) return;
    const label = el.parentElement.querySelector('label') || el.previousElementSibling;
    el.setAttribute('aria-label', (label && label.textContent.trim()) || el.placeholder || el.id);
  });
  const syncPressed = () => document.querySelectorAll('.report-tab, .map-btn')
    .forEach(b => b.setAttribute('aria-pressed', b.classList.contains('active')));
  syncPressed();
  document.addEventListener('click', syncPressed);

  // ── Filter tabs ────────────────────────────────────────────
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.setAttribute('aria-pressed', tab.classList.contains('active'));
    tab.addEventListener('click', () => {
      const group = tab.closest('.filter-tabs');
      if (group) group.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      if (group) group.querySelectorAll('.filter-tab').forEach(t => t.setAttribute('aria-pressed', t === tab));
      const filter = tab.dataset.filter;
      const grid   = tab.dataset.target ? document.getElementById(tab.dataset.target) : null;
      if (!grid) return;
      grid.querySelectorAll('[data-status]').forEach(card => {
        card.style.display = (filter === 'all' || card.dataset.status === filter) ? '' : 'none';
      });
    });
  });

  // ── User Identity Population ───────────────────────────────
  document.querySelectorAll('.user-name').forEach(el => el.textContent = USER_IDENTITY.name);
  document.querySelectorAll('.user-email').forEach(el => el.textContent = USER_IDENTITY.email);
  document.querySelectorAll('.user-avatar').forEach(el => el.textContent = USER_IDENTITY.avatar);

});
