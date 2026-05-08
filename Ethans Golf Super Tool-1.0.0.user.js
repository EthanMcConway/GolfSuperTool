// ==UserScript==
// @name         Ethan's Golf Super Tool (v1.0.0)
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Subset of the Escalation Super Tool for the Golf team - Change Date, Change Location, Change Payment Type, and CSV Bulk Void only.
// @match        https://us.merchantos.com/*
// @match        https://eu.merchantos.com/*
// @grant        GM_xmlhttpRequest
// @connect      throbbing-cloud-d5a4.srv-support-retail.workers.dev
// ==/UserScript==

(function () {
  'use strict';

  // ---------- Usage Logging (shared-secret, no Google login required) ----------
  const GST_WORKER_URL = 'https://throbbing-cloud-d5a4.srv-support-retail.workers.dev';
  const GST_LOG_SECRET = '40805581757029833562';
  const GST_LOG_USER   = 'Golf';

  function logToolUsage(toolName, details = {}, result = '') {
    try {
      const accountId = document.querySelector('#help_account_id var')?.textContent?.trim() || '';

      GM_xmlhttpRequest({
        method: 'POST',
        url: `${GST_WORKER_URL}/tool-usage`,
        headers: {
          'Content-Type': 'application/json',
          'X-Tool-Secret': GST_LOG_SECRET
        },
        data: JSON.stringify({
          user: GST_LOG_USER,
          tool: `Golf · ${toolName}`,
          accountId: accountId,
          timestamp: new Date().toISOString(),
          details: details,
          result: result
        }),
        onload: (res) => {
          console.log('[GST] Usage log response:', res.status, res.responseText);
          if (res.status >= 400) console.warn(`[GST] Logging server returned ${res.status}: ${res.responseText}`);
        },
        onerror: (err) => console.warn('[GST] Usage log network error', err)
      });
    } catch (e) {
      console.warn('[GST] Logging failed:', e);
    }
  }

  // ---------- Panel Styles (with golf-green accents) ----------
  function injectPanelStyles() {
    if (document.getElementById('gst-panel-styles')) return;
    const style = document.createElement('style');
    style.id = 'gst-panel-styles';
    style.textContent = `
      #gst-tool-wrapper .gst-brand-bar {
        background: linear-gradient(135deg, #2e7d32 0%, #4caf50 60%, #8bc34a 100%);
        color: #fff;
        padding: 14px 18px;
        border-radius: 6px 6px 0 0;
        display: flex; align-items: center; gap: 12px;
        box-shadow: 0 2px 6px rgba(46,125,50,0.18);
      }
      #gst-tool-wrapper .gst-brand-flag {
        width: 32px; height: 32px; border-radius: 50%;
        background: #fff; color: #2e7d32;
        display: inline-flex; align-items: center; justify-content: center;
        font-size: 18px; font-weight: 700;
        box-shadow: inset 0 0 0 2px #c8e6c9;
      }
      #gst-tool-wrapper .gst-brand-title { font-size: 18px; font-weight: 700; letter-spacing: 0.2px; }
      #gst-tool-wrapper .gst-brand-tag { font-size: 12px; opacity: 0.92; margin-top: 2px; font-style: italic; }
      #gst-tool-wrapper .gst-brand-spacer { flex: 1; }
      #gst-tool-wrapper .gst-brand-version { font-size: 11px; opacity: 0.85; background: rgba(255,255,255,0.15); padding: 3px 8px; border-radius: 12px; }

      #gst-tool-wrapper { background: linear-gradient(180deg, #f4faf4 0%, #ffffff 60px); padding-bottom: 8px; border-radius: 6px; }
      #gst-tool-wrapper h2 { display: none; }
      #gst-tool-wrapper .options li button { transition: border-color 0.15s, background 0.15s; }
      #gst-tool-wrapper .options li button:hover { border-color: #4caf50 !important; }

      #gst-tool-panel { background: #fff; border: 1px solid #ddd; border-radius: 6px; overflow: hidden; }
      #gst-tool-panel:empty { display: none; }
      .gst-panel-header {
        background: linear-gradient(to bottom, #f1f8f1, #e8f3e8);
        border-bottom: 1px solid #c8e0c8;
        padding: 12px 16px; display: flex; align-items: center; gap: 10px;
      }
      .gst-panel-header h3 { margin: 0; font-size: 14px; font-weight: 600; color: #1b5e20; }
      .gst-panel-header i { font-size: 16px; color: #2e7d32; }
      .gst-panel-close {
        margin-left: auto; background: none; border: none; cursor: pointer;
        font-size: 22px; line-height: 1; color: #888; padding: 0 4px;
        transition: color 0.15s;
      }
      .gst-panel-close:hover { color: #c62828; }

      /* Make tile labels & explanations behave: keep labels on one line, hide hover tooltips. */
      #gst-tool-wrapper .options li button span { white-space: nowrap; }
      #gst-tool-wrapper .options li .explanation { display: none !important; }
      .gst-panel-body { padding: 16px; }
      .gst-section { margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #eee; }
      .gst-section:last-child { margin-bottom: 0; padding-bottom: 0; border-bottom: none; }
      .gst-section-title { font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
      .gst-row { display: flex; align-items: flex-start; margin-bottom: 12px; gap: 12px; }
      .gst-row:last-child { margin-bottom: 0; }
      .gst-label { width: 160px; flex-shrink: 0; font-size: 13px; color: #555; padding-top: 6px; }
      .gst-field { flex: 1; min-width: 0; }
      .gst-hint { font-size: 11px; color: #888; margin-top: 4px; line-height: 1.4; }
      .gst-field input[type="text"], .gst-field input[type="number"], .gst-field input[type="date"], .gst-field input[type="datetime-local"], .gst-field select, .gst-field textarea { width: 100%; max-width: 400px; }
      .gst-field textarea { min-height: 80px; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
      .gst-field-narrow input, .gst-field-narrow select { max-width: 180px; }
      .gst-inline { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .gst-status { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: #f4faf4; border: 1px solid #d6ebd6; border-radius: 4px; margin: 12px 0; }
      .gst-status img { width: 28px; height: 28px; object-fit: contain; }
      .gst-status-text { font-size: 13px; color: #666; }
      .gst-status-text.working { color: #b86e00; font-weight: 500; }
      .gst-status-text.done { color: #2e7d32; font-weight: 500; }
      .gst-status-text.fail { color: #c62828; font-weight: 500; }
      .gst-status-progress { margin-left: auto; font-size: 12px; color: #888; font-family: ui-monospace, Consolas, monospace; }
      .gst-actions { display: flex; gap: 8px; flex-wrap: wrap; padding-top: 12px; border-top: 1px solid #eee; margin-top: 16px; }
      .gst-info { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; background: #e8f5e9; border: 1px solid #b8d8b8; border-radius: 4px; font-size: 12px; color: #1b5e20; margin-bottom: 12px; }
      .gst-warning { background: #fef5e7; border-color: #f5d79e; color: #7d5a00; }
    `;
    document.head.appendChild(style);
  }

  // ---------- Helpers ----------
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const STATE_IMAGES = {
    // Golfer lining up a swing
    idle:    'https://media.tenor.com/b6w3cxJ9j3UAAAAi/golf.gif',
    // Adam Scott's swing — loops while a tool is running
    working: 'https://media1.tenor.com/m/8XfJQVA3G0oAAAAd/adam-scott-golf.gif',
    // Ball putted into the hole
    done:    'https://c.tenor.com/GoXFc63LPswAAAAd/tenor.gif',
    // Missed shot
    fail:    'https://c.tenor.com/eauAJzh7-CIAAAAd/tenor.gif'
  };

  // Preload all status GIFs so swaps render instantly instead of waiting on the first network fetch.
  Object.values(STATE_IMAGES).forEach(url => { const i = new Image(); i.src = url; });

  const STATUS_LABELS = {
    idle:    'Ready',
    working: 'Processing…',
    done:    'Done!',
    fail:    'Failed'
  };

  const statusCache = {};
  function updateStatus(state, toolPrefix = '') {
    const imgId = toolPrefix ? `statusImg-${toolPrefix}` : 'statusImg';
    const textId = toolPrefix ? `statusText-${toolPrefix}` : 'statusText';
    if (!statusCache[toolPrefix]) {
      const img = document.getElementById(imgId);
      const text = document.getElementById(textId);
      if (img && text) statusCache[toolPrefix] = { img, text }; else return;
    }
    const { img, text } = statusCache[toolPrefix];
    img.src = STATE_IMAGES[state] || STATE_IMAGES.idle;
    text.textContent = STATUS_LABELS[state] || STATUS_LABELS.idle;
    text.className = `gst-status-text ${state}`;
  }
  function clearStatusCache() { Object.keys(statusCache).forEach(key => delete statusCache[key]); }

  function withErrorBoundary(handler, context = 'operation') {
    return async function (...args) {
      try { return await handler.apply(this, args); }
      catch (error) { console.error(`[GST Error in ${context}]:`, error); alert(`Error during ${context}. Check console.`); throw error; }
    };
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  async function processInParallel(items, handler, { concurrency = 2, onProgress = null } = {}) {
    const results = [];
    const executing = [];

    for (let i = 0; i < items.length; i++) {
      if (i > 0 && i % 50 === 0) {
        console.log('[GST] Batch pause to drain network queue...');
        await sleep(2000);
      }

      const item = items[i];
      const promise = handler(item, i).then(result => {
        executing.splice(executing.indexOf(promise), 1);
        if (onProgress) onProgress(i + 1, items.length, result);
        return result;
      });

      results.push(promise);
      executing.push(promise);

      if (executing.length >= concurrency) {
        await Promise.race(executing);
      }
    }

    return Promise.allSettled(results);
  }

  function waitFor(sel, timeout = 8000) {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const tick = () => {
        const el = document.querySelector(sel);
        if (el) return resolve(el);
        if (Date.now() - start > timeout) return reject(new Error('Timeout waiting for ' + sel));
        requestAnimationFrame(tick);
      };
      tick();
    });
  }

  async function fetchText(url, opts = {}) {
    const res = await fetch(url, { credentials: 'same-origin', ...opts });
    const text = await res.text();
    return { ok: res.ok, status: res.status, statusText: res.statusText, text, headers: res.headers };
  }

  async function fetchJson(url, opts = {}) {
    const { ok, status, statusText, text } = await fetchText(url, opts);
    if (!ok) throw new Error(`HTTP ${status} ${statusText} for ${url}`);
    try { return JSON.parse(text); } catch { throw new Error('Non-JSON response'); }
  }

  function toParams(obj) { return new URLSearchParams(obj).toString(); }

  function parseCSV(text) {
    if (text && text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    const lines = (text || '').split(/\r?\n/);
    const rows = [];
    for (const line of lines) {
      if (line === '') continue;
      const out = [];
      let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
          else { inQ = !inQ; }
        } else if (ch === ',' && !inQ) { out.push(cur); cur = ''; }
        else { cur += ch; }
      }
      out.push(cur);
      rows.push(out);
    }
    return rows;
  }

  function downloadCSV(content, filename) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // ---------- Data fetchers ----------
  const shopCache = {};

  async function fetchPaymentTypes() {
    const res = await fetch('/?name=admin.listings.payment_types&form_name=listing', { credentials: 'same-origin' });
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return Array.from(doc.querySelectorAll("a[href*='admin.views.payment_type&id=']")).map(a => {
      const match = a.href.match(/id=(\d+)/);
      return match ? { id: match[1], name: a.textContent.trim() } : null;
    }).filter(Boolean);
  }

  async function fetchShopJson(accountId) {
    if (shopCache[accountId]) return shopCache[accountId];
    const data = await fetchJson(`/API/Account/${accountId}/Shop.json?limit=100&offset=0&load_relations=all`);
    shopCache[accountId] = data;
    return data;
  }

  async function fetchShops(accountId) {
    const data = await fetchShopJson(accountId);
    let shops = data.Shop ?? [];
    if (!Array.isArray(shops) && shops && typeof shops === 'object') shops = [shops];
    return (shops || []).map(s => ({
      shopID: String(s.shopID ?? '').trim(),
      name: String(s.name ?? `Shop ${s.shopID}`).trim()
    })).filter(s => s.shopID);
  }

  // ---------- Sidebar link ----------
  function ensureSidebarLink() {
    const settingsLink = document.querySelector('[data-test="sidebar-settings-link"]');
    if (!settingsLink || document.getElementById('gst-sidebar-link')) return;
    const btn = settingsLink.cloneNode(true);
    btn.id = 'gst-sidebar-link';
    btn.href = '/?form_name=golf_tools';
    const label = btn.querySelector('div.e1jkg5vu1');
    if (label) label.textContent = "Ethan's Golf Super Tool";
    const icon = btn.querySelector('figure');
    if (icon) icon.innerHTML = '<i class="icon-flag"></i>';
    settingsLink.parentElement.insertAdjacentElement('afterend', btn);
  }

  // ---------- Main container ----------
  function renderHomeInto(container) {
    injectPanelStyles();

    const prev = container.querySelector('#gst-tool-wrapper');
    if (prev) prev.remove();

    const article = document.createElement('article');
    article.className = 'section';
    article.id = 'gst-tool-wrapper';

    article.innerHTML = `
      <div class="gst-brand-bar">
        <div class="gst-brand-flag">⛳</div>
        <div>
          <div class="gst-brand-title">Ethan's Golf Super Tool</div>
        </div>
        <div class="gst-brand-spacer"></div>
        <div class="gst-brand-version">v1.0.0</div>
      </div>

      <h2>Ethan's Golf Super Tool</h2>
      <ul class="options">
        <li>
          <button id="tool-payment"><i class="icon-credit-card"></i><span>Payment Type</span></button>
        </li>
        <li>
          <button id="tool-location"><i class="icon-globe"></i><span>Sale Location</span></button>
        </li>
        <li>
          <button id="tool-time"><i class="icon-calendar"></i><span>Sale Date</span></button>
        </li>
        <li>
          <button id="tool-bulk-void"><i class="icon-remove-sign"></i><span>Bulk Void</span></button>
        </li>
      </ul>
      <div id="gst-tool-panel" style="margin-top: 2rem;"></div>
    `;
    container.appendChild(article);
    container.style.display = 'block';
    container.classList.add('cirrus');

    const panelEl = article.querySelector('#gst-tool-panel');
    if (panelEl) {
      panelEl.addEventListener('click', (e) => {
        if (e.target.closest('.gst-panel-close')) panelEl.innerHTML = '';
      });
    }
  }

  function showToolPanel(renderFn) {
    renderFn();
    const panel = document.getElementById('gst-tool-panel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- Tool: Payment ----------
  function renderPaymentTool(paymentTypes) {
    const panel = document.getElementById('gst-tool-panel');
    if (!panel) return;
    clearStatusCache();

    panel.innerHTML = `
      <div class="gst-panel-header">
        <i class="icon-credit-card"></i>
        <h3>Change Payment Type</h3>
        <button class="gst-panel-close" type="button" title="Close" aria-label="Close panel">×</button>
      </div>
      <div class="gst-panel-body">
        <div class="gst-row">
          <div class="gst-label">Payment ID</div>
          <div class="gst-field gst-field-narrow">
            <input type="number" id="payId" class="view_view data_control" placeholder="e.g. 12345">
          </div>
        </div>

        <div class="gst-row">
          <div class="gst-label">Transaction ID</div>
          <div class="gst-field gst-field-narrow">
            <input type="number" id="txId" class="view_view data_control" placeholder="e.g. 67890">
          </div>
        </div>

        <div class="gst-row">
          <div class="gst-label">New Payment Type</div>
          <div class="gst-field">
            <select id="paymentSelect" class="view_view data_control" style="max-width:280px">
              ${paymentTypes.map(pt => `<option value="${escapeHtml(pt.id)}">${escapeHtml(pt.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="gst-status">
          <img id="statusImg-payment" src="${STATE_IMAGES.idle}">
          <span id="statusText-payment" class="gst-status-text">Ready</span>
        </div>

        <div class="gst-actions">
          <button id="runBtn" class="gui-def-button">Update Payment Type</button>
        </div>
      </div>
    `;

    document.getElementById('runBtn').addEventListener('click', withErrorBoundary(async () => {
      const transactionId = document.getElementById('txId').value;
      const paymentId = document.getElementById('payId').value;
      const paymentTypeId = document.getElementById('paymentSelect').value;
      if (!transactionId || !paymentId || !paymentTypeId) { alert('Please fill in all fields.'); return; }

      updateStatus('working', 'payment');

      const payload = new URLSearchParams({
        ajax: '1',
        form_name: 'listing.editfield',
        col: 'payment_type_id',
        ids: `a:2:{s:22:"transaction_payment_id";i:${paymentId};s:14:"transaction_id";i:${transactionId};}`,
        value: paymentTypeId,
        pannel_id: 'admin_utilities_payments_view',
        ajax_listing: JSON.stringify({
          draw_all: false, draw_tab_only: false, name: 'admin.utilities.payments',
          is_child_list: '1', saved_search: { transaction_id: transactionId },
          sort: 'create_time', sort_dir: 'ASC', count: 1, page: 1, page_count: 1,
          tab: 'single', display_search: true, display_advanced: false,
          page_size: 15, max_size: 100, page_controls: true, title: 'Adjust Payments', deleted_rows: null
        })
      });

      const res = await fetch(`/ajax_forms.php?ajax=1&no_cache=${Date.now()}&form_name=listing.editfield`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: payload
      });
      const json = await res.json().catch(() => ({}));
      updateStatus(json.success ? 'done' : 'fail', 'payment');
      if (!json.success) { console.error('Update failed:', json); alert('Update failed – check console.'); }
      logToolUsage('Change Payment Type', { paymentId, transactionId, paymentTypeId }, json.success ? 'Success' : 'Failed');
    }, 'payment type update'));
  }

  // ---------- Tool: Location ----------
  function renderLocationTool(shops) {
    const panel = document.getElementById('gst-tool-panel');
    if (!panel) return;
    clearStatusCache();

    const today = new Date().toISOString().slice(0, 10);

    panel.innerHTML = `
      <div class="gst-panel-header">
        <i class="icon-globe"></i>
        <h3>Change Sale Location</h3>
        <button class="gst-panel-close" type="button" title="Close" aria-label="Close panel">×</button>
      </div>
      <div class="gst-panel-body">
        <div class="gst-row">
          <div class="gst-label">Transaction IDs</div>
          <div class="gst-field">
            <textarea id="locTxIds" class="view_view data_control" style="width:100%;max-width:450px;height:80px" placeholder="Comma or space separated"></textarea>
            <div id="loadCounts" class="gst-hint"></div>
          </div>
        </div>

        <div class="gst-section">
          <div class="gst-section-title">Auto-load from Report</div>

          <div class="gst-row">
            <div class="gst-label">Source Shop</div>
            <div class="gst-field">
              <select id="fromShopSelect" class="view_view data_control" style="max-width:280px">
                ${shops.map(s => `<option value="${escapeHtml(s.shopID)}">${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="gst-row">
            <div class="gst-label">Date Range</div>
            <div class="gst-field">
              <div class="gst-inline">
                <input type="date" id="startDate" class="view_view data_control" value="" style="width:150px">
                <span>to</span>
                <input type="date" id="endDate" class="view_view data_control" value="${today}" style="width:150px">
                <button id="loadIdsBtn" class="gui-def-button">Load IDs</button>
              </div>
              <div class="gst-hint">Uses All Transactions report: Completed sales from Source Shop.</div>
            </div>
          </div>
        </div>

        <div class="gst-row">
          <div class="gst-label">Destination Shop</div>
          <div class="gst-field">
            <select id="newShopSelect" class="view_view data_control" style="max-width:280px">
              ${shops.map(s => `<option value="${escapeHtml(s.shopID)}">${escapeHtml(s.name)}</option>`).join('')}
            </select>
            <div class="gst-hint">Transactions will be moved to this location.</div>
          </div>
        </div>

        <div class="gst-status">
          <img id="statusImg-location" src="${STATE_IMAGES.idle}">
          <span id="statusText-location" class="gst-status-text">Ready</span>
          <span id="progress" class="gst-status-progress"></span>
        </div>

        <div class="gst-actions">
          <button id="locRunBtn" class="gui-def-button">Update Location</button>
        </div>
      </div>
    `;

    const loadBtn = document.getElementById('loadIdsBtn');
    const fromShopSel = document.getElementById('fromShopSelect');
    const startDateEl = document.getElementById('startDate');
    const endDateEl = document.getElementById('endDate');
    const idsEl = document.getElementById('locTxIds');
    const countsEl = document.getElementById('loadCounts');

    loadBtn.addEventListener('click', withErrorBoundary(async () => {
      const shopId = fromShopSel.value;
      const startDate = startDateEl.value || '';
      const endDate = endDateEl.value || today;

      const url = new URL('/exports.php', location.origin);
      url.search = toParams({
        form_name: 'listing', name: 'reports.sales.listings.raw_transactions',
        __tab: 'single', __sort: 'transaction_id', __sort_dir: 'DESC',
        start_date: startDate || 'false', end_date: endDate,
        hide_incomplete: 'on', hide_nonsales: 'off', show_external_sources_only: 'off',
        shop_id: shopId, ajax: '0'
      });

      try {
        countsEl.textContent = 'Loading...';
        loadBtn.disabled = true;

        const res = await fetch(url.toString(), { credentials: 'same-origin' });
        if (!res.ok) throw new Error(`Export failed: ${res.status} ${res.statusText}`);
        const csv = await res.text();
        const rows = parseCSV(csv);
        if (!rows.length) throw new Error('Empty export');

        const header = rows[0].map(h => h.trim().toLowerCase());
        let idIdx = header.indexOf('id');
        if (idIdx === -1) idIdx = header.indexOf('transaction_id');
        if (idIdx === -1) idIdx = header.findIndex(h => /(^|\b)id(\b|$)/.test(h));
        if (idIdx === -1 && rows[1]) {
          const guess = rows[1].findIndex(v => /^\d+$/.test((v || '').trim()));
          if (guess >= 0) idIdx = guess;
        }
        if (idIdx === -1) throw new Error('Could not locate ID column in CSV');

        const seen = new Set();
        const ids = [];
        for (let i = 1; i < rows.length; i++) {
          const raw = (rows[i][idIdx] || '').trim();
          if (/^\d+$/.test(raw) && !seen.has(raw)) { seen.add(raw); ids.push(raw); }
        }
        if (!ids.length) throw new Error('No IDs found for those filters');

        idsEl.value = ids.join(', ');
        countsEl.textContent = `✓ Loaded ${ids.length} IDs from "${fromShopSel.options[fromShopSel.selectedIndex].text}"`;
      } catch (e) {
        console.error(e);
        countsEl.textContent = `Error: ${e.message}`;
        alert('Could not load IDs. See console.');
      } finally {
        loadBtn.disabled = false;
      }
    }, 'location ID loading'));

    document.getElementById('locRunBtn').addEventListener('click', withErrorBoundary(async () => {
      const txIds = idsEl.value.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);
      const newShopId = document.getElementById('newShopSelect').value;
      const progress = document.getElementById('progress');
      if (!txIds.length || !newShopId) { alert('Fill all fields.'); return; }

      if (fromShopSel.value === newShopId) {
        const shopName = fromShopSel.options[fromShopSel.selectedIndex].text;
        if (!confirm(`Source Shop and Destination Shop are both set to "${shopName}".\n\nThis would move transactions to the same location they are in. Continue anyway?`)) return;
      }

      updateStatus('working', 'location');

      const results = await processInParallel(txIds, async (tx) => {
        const payload = new URLSearchParams({
          form_name: 'view.dofunction',
          ajax_view: JSON.stringify({
            name: 'transaction.views.transaction', record_id: tx, tab: 'details',
            title: `Transaction Details : ID: ${tx}`, count: 0, rec_num: 0, type: 'view'
          }),
          fnc: 'save',
          key_values: JSON.stringify({
            view_id: '', primary_id: tx, new_time_stamp: '', customer_id: '',
            employee_id: '1', register_id: '1', shop_id: newShopId, printed_note: '', internal_note: ''
          })
        });

        const res = await fetch(`/ajax_forms.php?ajax=1&no_cache=${Date.now()}&form_name=view.dofunction`, {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: payload
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return { success: true, id: tx };
      }, {
        concurrency: 5,
        onProgress: (completed, total) => { progress.textContent = `${completed}/${total}`; }
      });

      const ok = results.filter(r => r.status === 'fulfilled').length;
      const fail = results.filter(r => r.status === 'rejected').length;
      progress.textContent = `✓ ${ok} success, ${fail} failed`;
      updateStatus('done', 'location');
      logToolUsage('Change Sale Location', { count: txIds.length, newShopId }, `${ok} success, ${fail} failed`);
      if (fail > 0) alert('Some updates failed. Check console.');
    }, 'location update'));
  }

  // ---------- Tool: Time / Date ----------
  function renderTimeTool() {
    const panel = document.getElementById('gst-tool-panel');
    if (!panel) return;
    clearStatusCache();

    panel.innerHTML = `
      <div class="gst-panel-header">
        <i class="icon-calendar"></i>
        <h3>Change Sale Date</h3>
        <button class="gst-panel-close" type="button" title="Close" aria-label="Close panel">×</button>
      </div>
      <div class="gst-panel-body">
        <div class="gst-row">
          <div class="gst-label">Transaction IDs</div>
          <div class="gst-field">
            <input type="text" id="timeTxIds" class="view_view data_control" style="width:100%;max-width:350px" placeholder="e.g. 123, 456, 789">
            <div class="gst-hint">Comma-separated list.</div>
          </div>
        </div>

        <div class="gst-row">
          <div class="gst-label">New Tee-Time</div>
          <div class="gst-field gst-field-narrow">
            <input type="datetime-local" id="newTime" class="view_view data_control">
          </div>
        </div>

        <div class="gst-status">
          <img id="statusImg-time" src="${STATE_IMAGES.idle}">
          <span id="statusText-time" class="gst-status-text">Ready</span>
        </div>

        <div class="gst-actions">
          <button id="timeRunBtn" class="gui-def-button">Update Date</button>
        </div>
      </div>
    `;

    document.getElementById('timeRunBtn').addEventListener('click', async () => {
      const txIds = document.getElementById('timeTxIds').value.split(',').map(s => s.trim()).filter(Boolean);
      const timeStr = document.getElementById('newTime').value;
      if (!txIds.length || !timeStr) { alert('Fill all fields.'); return; }

      updateStatus('working', 'time');
      for (const tx of txIds) {
        const payload = new URLSearchParams({
          form_name: 'view.dofunction',
          ajax_view: JSON.stringify({
            name: 'transaction.views.transaction', record_id: tx, tab: 'details',
            title: `Transaction Details : ID: ${tx}`, count: 0, rec_num: 0, type: 'view'
          }),
          fnc: 'set_time_stamp_fnc',
          key_values: JSON.stringify({
            view_id: '', primary_id: tx, new_time_stamp: timeStr.replace('T', ' ') + ':00',
            customer_id: '', employee_id: '1', register_id: '1', shop_id: '1', printed_note: '', internal_note: ''
          })
        });

        await fetch(`/ajax_forms.php?ajax=1&no_cache=${Date.now()}&form_name=view.dofunction`, {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: payload
        });
      }
      updateStatus('done', 'time');
      logToolUsage('Change Sale Date', { txCount: txIds.length, newTime: timeStr }, 'Done');
    });
  }

  // ---------- Tool: Bulk Void (CSV) ----------
  function renderBulkVoidTool() {
    const panel = document.getElementById('gst-tool-panel');
    if (!panel) return;
    clearStatusCache();

    panel.innerHTML = `
      <div class="gst-panel-header">
        <i class="icon-remove-sign"></i>
        <h3>Bulk Void Sales (CSV)</h3>
        <button class="gst-panel-close" type="button" title="Close" aria-label="Close panel">×</button>
      </div>
      <div class="gst-panel-body">
        <div class="gst-info gst-warning">
          <i class="icon-warning-sign"></i>
          <div>Warning: Voids are permanent. This tool is rate-limited to prevent system blocks (Approx 3 sales/sec).</div>
        </div>

        <div class="gst-row">
          <div class="gst-label">Upload CSV</div>
          <div class="gst-field">
            <input type="file" id="voidCsvFile" accept=".csv" class="view_view data_control">
            <div id="csvFileInfo" class="gst-hint">Select a CSV file containing a column 'id', 'sale_id', or 'transaction_id'.</div>
          </div>
        </div>

        <div class="gst-row">
          <div class="gst-label">Void Reason</div>
          <div class="gst-field">
            <input type="text" id="voidReason" class="view_view data_control" placeholder="(Optional) e.g. Duplicate Import">
          </div>
        </div>

        <div class="gst-status">
          <img id="statusImg-void" src="${STATE_IMAGES.idle}">
          <span id="statusText-void" class="gst-status-text">Ready</span>
          <span id="voidProgress" class="gst-status-progress"></span>
        </div>

        <div class="gst-actions">
          <button id="runBulkVoid" class="gui-def-button danger" disabled>Void Sales</button>
          <button id="stopBulkVoid" class="gui-def-button" style="display:none;">Stop</button>
          <button id="dlFailedVoid" class="gui-def-button" style="display:none;">Download Failed IDs</button>
        </div>
      </div>
    `;

    const fileInput = document.getElementById('voidCsvFile');
    const fileInfo = document.getElementById('csvFileInfo');
    const runBtn = document.getElementById('runBulkVoid');
    const stopBtn = document.getElementById('stopBulkVoid');
    const dlFailedBtn = document.getElementById('dlFailedVoid');
    const reasonEl = document.getElementById('voidReason');
    const progEl = document.getElementById('voidProgress');

    let loadedIds = [];

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      fileInfo.textContent = 'Parsing CSV...';
      runBtn.disabled = true;

      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target.result;
        const rows = parseCSV(text);
        if (rows.length < 1) { fileInfo.textContent = 'Empty file.'; return; }

        const header = rows[0].map(h => h.toLowerCase().trim());
        let colIdx = header.findIndex(h => h === 'id' || h === 'sale_id' || h === 'transaction_id' || h === 'system_id');
        if (colIdx === -1) {
          const row0Val = rows[0][0];
          const row1Val = rows.length > 1 ? rows[1][0] : null;
          if (/^\d+$/.test(row0Val)) colIdx = 0;
          else if (row1Val && /^\d+$/.test(row1Val)) colIdx = 0;
          else colIdx = 0;
        }

        const ids = [];
        const startRow = (colIdx === 0 && !/^\d+$/.test(rows[0][0])) ? 1 : 0;

        for (let i = startRow; i < rows.length; i++) {
          const val = (rows[i][colIdx] || '').trim();
          if (/^\d+$/.test(val)) ids.push(val);
        }

        loadedIds = [...new Set(ids)];
        fileInfo.textContent = `✓ Ready: ${loadedIds.length} unique Sale IDs found.`;
        runBtn.disabled = loadedIds.length === 0;
      };
      reader.readAsText(file);
    });

    runBtn.addEventListener('click', async () => {
      if (!loadedIds.length) return;
      if (!confirm(`Are you sure you want to VOID ${loadedIds.length} sales?\n\nThis will take approximately ${Math.ceil(loadedIds.length / 200)} minutes.`)) return;

      updateStatus('working', 'void');
      runBtn.disabled = true;
      fileInput.disabled = true;
      dlFailedBtn.style.display = 'none';
      stopBtn.style.display = 'inline-block';
      stopBtn.disabled = false;
      stopBtn.textContent = 'Stop';

      let aborted = false;
      const controller = new AbortController();
      stopBtn.onclick = () => {
        aborted = true;
        controller.abort();
        stopBtn.disabled = true;
        stopBtn.textContent = 'Stopping…';
      };

      const reason = reasonEl.value || '';
      const failedIds = [];
      let skippedCount = 0;

      await processInParallel(loadedIds, async (saleId) => {
        if (aborted) return { success: false, id: saleId, aborted: true };

        const body = new URLSearchParams({
          form_name: 'view.dofunction',
          fnc: 'void_sale_fnc',
          ajax_view: JSON.stringify({ name: 'transaction.views.transaction', record_id: saleId, tab: 'void', title: `Voiding ${saleId}`, type: 'view', count: 1, rec_num: 1 }),
          key_values: JSON.stringify({ view_id: '', primary_id: String(saleId), void_reason: reason }),
          pannel_id: 'view'
        });

        let attempts = 0;
        while (attempts < 3) {
          if (aborted) return { success: false, id: saleId, aborted: true };
          try {
            const res = await fetch(`/ajax_forms.php?ajax=1&no_cache=${Date.now()}&form_name=view.dofunction`, {
              method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body, signal: controller.signal
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return { success: true };
          } catch (e) {
            if (aborted || e.name === 'AbortError') return { success: false, id: saleId, aborted: true };
            attempts++;
            if (attempts >= 3) return { success: false, id: saleId, error: e.message };
            await sleep(2000);
          }
        }
      }, {
        concurrency: 2,
        onProgress: (done, total, result) => {
          progEl.textContent = `${done} / ${total}`;
          if (result && !result.success) {
            if (result.aborted) skippedCount++;
            else failedIds.push(result.id);
          }
        }
      });

      const distinctFailures = [...new Set(failedIds)];
      const successCount = loadedIds.length - distinctFailures.length - skippedCount;

      progEl.textContent = aborted
        ? `■ Stopped. ${successCount} voided, ${distinctFailures.length} failed, ${skippedCount} skipped`
        : `✓ Done. ${successCount} success, ${distinctFailures.length} failed`;
      updateStatus('done', 'void');
      logToolUsage(
        'CSV Bulk Void',
        { count: loadedIds.length, success: successCount, failed: distinctFailures.length, skipped: skippedCount, aborted },
        aborted ? 'Stopped' : 'Done'
      );
      runBtn.disabled = false;
      fileInput.disabled = false;
      stopBtn.style.display = 'none';
      stopBtn.disabled = false;
      stopBtn.textContent = 'Stop';

      if (distinctFailures.length > 0) {
        dlFailedBtn.style.display = 'inline-block';
        dlFailedBtn.onclick = () => {
          const csv = 'sale_id\n' + distinctFailures.join('\n');
          downloadCSV(csv, 'failed_voids.csv');
        };
      }
    });
  }

  // ---------- Wire the top-level buttons ----------
  function hookToolButtons(paymentTypes, shops) {
    const wrapper = document.getElementById('gst-tool-wrapper');
    if (!wrapper) return;
    const payBtn = wrapper.querySelector('#tool-payment');
    const locBtn = wrapper.querySelector('#tool-location');
    const timeBtn = wrapper.querySelector('#tool-time');
    const bulkVoidBtn = wrapper.querySelector('#tool-bulk-void');

    if (payBtn) payBtn.addEventListener('click', () => showToolPanel(() => renderPaymentTool(paymentTypes)));
    if (locBtn) locBtn.addEventListener('click', () => showToolPanel(() => renderLocationTool(shops)));
    if (timeBtn) timeBtn.addEventListener('click', () => showToolPanel(renderTimeTool));
    if (bulkVoidBtn) bulkVoidBtn.addEventListener('click', () => showToolPanel(renderBulkVoidTool));
  }

  let toolsInitialized = false;

  async function mountIfGstPage() {
    const url = new URL(location.href);
    if (url.searchParams.get('form_name') !== 'golf_tools') return;

    if (toolsInitialized) return;
    toolsInitialized = true;

    console.log('[GST] Lazy-loading Golf tools on first access...');

    const container = await waitFor('#react-page').catch(() => document.querySelector('#react-page') || document.body);
    renderHomeInto(container);

    const accountId = document.querySelector('#help_account_id var')?.textContent?.trim();
    const [paymentTypes, shops] = await Promise.all([
      fetchPaymentTypes(),
      accountId ? fetchShops(accountId) : Promise.resolve([])
    ]);
    hookToolButtons(paymentTypes, shops);

    console.log('[GST] Golf tools loaded successfully');
  }

  // ---------- Boot + SPA keep-alive ----------
  ensureSidebarLink();

  if (new URL(location.href).searchParams.get('form_name') === 'golf_tools') {
    mountIfGstPage();
  }

  let observerTimeout;
  const obs = new MutationObserver(() => {
    if (observerTimeout) return;
    observerTimeout = setTimeout(() => {
      observerTimeout = null;

      ensureSidebarLink();

      const url = new URL(location.href);
      const isGstPage = url.searchParams.get('form_name') === 'golf_tools';

      if (isGstPage && !document.getElementById('gst-tool-wrapper')) {
        mountIfGstPage();
      }
    }, 100);
  });

  const targetNode = document.querySelector('#react-page') || document.body;
  obs.observe(targetNode, { childList: true, subtree: true });
})();
