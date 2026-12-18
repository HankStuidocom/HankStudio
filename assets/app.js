/**
 * HankStudio — Smooth Client-Side Workflow & Interactive Workbench
 */
(() => {
  if (window.__hankStudioLoaded) return;
  window.__hankStudioLoaded = true;

  const PAGE_CACHE = new Map();
  let isNavigating = false;
  let STUDIO_DATA = null;

  const DEFAULT_SEARCH_INDEX = [
    { title: 'Home', subtitle: 'Overview, featured apps & free tools', category: 'Page', url: 'index.html' },
    { title: 'Products', subtitle: 'Software catalog & platform filters', category: 'Page', url: 'products.html' },
    { title: 'Web Tools', subtitle: 'Browser-based utilities & studio web apps', category: 'Page', url: 'free-tools.html' },
    { title: 'Downloads', subtitle: 'Installers, releases & checksums', category: 'Page', url: 'downloads.html' },
    { title: 'About HankStudio', subtitle: 'Story, principles & studio overview', category: 'Page', url: 'about.html' },
    { title: 'Contact', subtitle: 'Send a message or support request', category: 'Page', url: 'contact.html' },
    { title: 'GroceryMom v2.5', subtitle: 'Household grocery budgets & offline lists', category: 'Product', url: 'products.html#grocerymom' },
    { title: 'AttendEase v8.5', subtitle: 'Student attendance & safe bunk tracker', category: 'Product', url: 'products.html#attendease' },
    { title: 'Velxora PDF Editor v1.2', subtitle: 'Fast, open-source PDF editor', category: 'Product', url: 'products.html#velxora' },
    { title: 'Form Review Tool', subtitle: 'Clean form inspection & validation utility', category: 'Product', url: 'products.html#form-review' },
    { title: 'Text & Word Counter', subtitle: 'Live words, characters & reading time', category: 'Tool', url: 'free-tools.html#word-counter', tool: 'word-counter' },
    { title: 'JSON Formatter & Validator', subtitle: 'Format, minify & validate JSON', category: 'Tool', url: 'free-tools.html#json-formatter', tool: 'json-formatter' },
    { title: 'Quick Calculator', subtitle: 'Fast keyboard-friendly expression math', category: 'Tool', url: 'free-tools.html#calculator', tool: 'calculator' },
    { title: 'Image Compressor', subtitle: 'Compress PNG/JPEG/WebP in your browser', category: 'Tool', url: 'free-tools.html#image-compressor', tool: 'image-compressor' },
    { title: 'Image Converter', subtitle: 'Convert between PNG, JPEG & WebP locally', category: 'Tool', url: 'free-tools.html#image-converter', tool: 'image-converter' },
    { title: 'PDF Merge & PDF to JPG', subtitle: 'Open Velxora PDF Editor or Downloads', category: 'Tool', url: 'free-tools.html#pdf-merge', tool: 'pdf-merge' }
  ];

  /* -------------------- Utilities -------------------- */
  function getPageFile(urlStr) {
    try {
      const u = new URL(urlStr, window.location.href);
      const seg = u.pathname.split('/').pop() || 'index.html';
      return seg === '' ? 'index.html' : seg;
    } catch {
      return 'index.html';
    }
  }

  function ensureProgressBar() {
    let bar = document.getElementById('hs-progress-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'hs-progress-bar';
      document.body.appendChild(bar);
    }
    return bar;
  }

  function startProgress() {
    const bar = ensureProgressBar();
    bar.style.opacity = '1';
    bar.style.width = '35%';
    requestAnimationFrame(() => {
      bar.style.width = '78%';
    });
  }

  function finishProgress() {
    const bar = ensureProgressBar();
    bar.style.width = '100%';
    setTimeout(() => {
      bar.style.opacity = '0';
      setTimeout(() => { bar.style.width = '0%'; }, 200);
    }, 140);
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('hs-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'hs-toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'hs-toast';
    const dot = document.createElement('span');
    dot.className = `hs-toast-dot ${type}`;
    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(dot);
    toast.appendChild(text);
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('hs-show'));
    setTimeout(() => {
      toast.classList.remove('hs-show');
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  /* -------------------- Theme Persistence -------------------- */
  function applySavedTheme() {
    const saved = localStorage.getItem('hs-theme') || 'dark';
    const isDark = saved === 'dark';
    document.documentElement.classList.toggle('dark', isDark);

    const darkBtn = document.getElementById('theme-dark-btn');
    const lightBtn = document.getElementById('theme-light-btn');
    if (darkBtn && lightBtn) {
      darkBtn.setAttribute('aria-pressed', String(isDark));
      lightBtn.setAttribute('aria-pressed', String(!isDark));
    }
  }

  function bindThemeButtons() {
    const darkBtn = document.getElementById('theme-dark-btn');
    const lightBtn = document.getElementById('theme-light-btn');
    if (darkBtn && !darkBtn.dataset.hsBound) {
      darkBtn.dataset.hsBound = '1';
      darkBtn.addEventListener('click', () => {
        localStorage.setItem('hs-theme', 'dark');
        applySavedTheme();
        showToast('Dark theme enabled', 'info');
      });
    }
    if (lightBtn && !lightBtn.dataset.hsBound) {
      lightBtn.dataset.hsBound = '1';
      lightBtn.addEventListener('click', () => {
        localStorage.setItem('hs-theme', 'light');
        applySavedTheme();
        showToast('Light mode preview enabled', 'info');
      });
    }
  }

  /* -------------------- Sidebar Active Sync -------------------- */
  function updateSidebarActive(pageFile) {
    const navLinks = document.querySelectorAll('#app-sidebar nav a[href]');
    navLinks.forEach((link) => {
      const target = getPageFile(link.getAttribute('href'));
      const active = target === pageFile;
      if (!active) {
        link.classList.remove('bg-accent-tint', 'border-accent-border');
      }
      link.classList.toggle('bg-surface-elevated', active);
      link.classList.toggle('text-on-surface', active);
      link.classList.toggle('border', active);
      link.classList.toggle('border-border', active);
      link.classList.toggle('text-on-surface-secondary', !active);
      link.classList.toggle('hover:text-on-surface', !active);
      link.classList.toggle('hover:bg-surface-elevated', !active);
      const iconEl = link.querySelector('svg, i[data-lucide]');
      if (iconEl) {
        iconEl.classList.toggle('text-accent', active);
        iconEl.classList.toggle('text-accent-hover', false);
        iconEl.classList.toggle('text-on-surface-secondary', !active);
      }
      if (active) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function closeMobileDrawer() {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (sidebar && backdrop) {
      sidebar.classList.add('-translate-x-full');
      backdrop.classList.add('hidden');
    }
  }

  /* -------------------- Enhanced Ctrl+K Search -------------------- */
  function upgradeSearchModal() {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('modal-search-input');
    if (!modal || !input) return;

    const listContainer = modal.querySelector('.p-gutter-sm');
    if (!listContainer) return;

    let selectedIdx = 0;

    function getSearchIndex() {
      if (!STUDIO_DATA) return DEFAULT_SEARCH_INDEX;
      const basePages = DEFAULT_SEARCH_INDEX.filter(i => i.category === 'Page');
      const prods = (STUDIO_DATA.products || []).map(p => ({
        title: `${p.name} ${p.version}`,
        subtitle: p.description,
        category: 'Product',
        url: `products.html#${p.id}`
      }));
      const tools = (STUDIO_DATA.freeTools || []).map(t => ({
        title: t.name,
        subtitle: t.description,
        category: 'Tool',
        url: `free-tools.html#${t.id}`,
        tool: t.id
      }));
      return [...basePages, ...prods, ...tools];
    }

    function renderResults(query) {
      const idxList = getSearchIndex();
      const q = (query || '').trim().toLowerCase();
      const matches = q
        ? idxList.filter((item) =>
            item.title.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
          )
        : idxList.slice(0, 7);

      selectedIdx = 0;
      listContainer.innerHTML = '';

      if (matches.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'px-gutter-md py-gutter-lg text-center text-body-sm text-on-surface-secondary';
        empty.textContent = `No results for "${query}"`;
        listContainer.appendChild(empty);
        return;
      }

      matches.slice(0, 8).forEach((item, idx) => {
        const a = document.createElement('a');
        a.href = item.url;
        a.className = `search-item flex items-center justify-between px-gutter-md py-gutter-sm rounded-DEFAULT hover:bg-surface-elevated text-on-surface transition-colors ${idx === 0 ? 'bg-surface-elevated' : ''}`;
        a.innerHTML = `
          <div class="flex flex-col">
            <span class="font-label text-label-md text-on-surface">${item.title}</span>
            <span class="font-body text-label-sm text-on-surface-muted">${item.subtitle}</span>
          </div>
          <span class="font-label text-label-sm text-on-surface-secondary px-2 py-0.5 rounded-sm bg-canvas border border-border">${item.category}</span>
        `;
        a.addEventListener('click', (e) => {
          modal.classList.add('hidden');
          if (item.tool) {
            e.preventDefault();
            openToolWorkbench(item.tool);
          }
        });
        listContainer.appendChild(a);
      });
    }

    if (!input.dataset.hsBound) {
      input.dataset.hsBound = '1';
      input.addEventListener('input', () => renderResults(input.value));
      input.addEventListener('keydown', (e) => {
        const items = Array.from(listContainer.querySelectorAll('.search-item'));
        if (!items.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIdx = (selectedIdx + 1) % items.length;
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIdx = (selectedIdx - 1 + items.length) % items.length;
        } else if (e.key === 'Enter') {
          e.preventDefault();
          items[selectedIdx]?.click();
          return;
        } else {
          return;
        }
        items.forEach((el, i) => el.classList.toggle('bg-surface-elevated', i === selectedIdx));
        items[selectedIdx]?.scrollIntoView({ block: 'nearest' });
      });
    }

    renderResults('');
  }

  /* -------------------- Interactive Free Tools Workbench -------------------- */
  function ensureWorkbenchModal() {
    let modal = document.getElementById('hs-tool-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'hs-tool-modal';
    modal.className = 'fixed inset-0 z-50 bg-canvas/80 backdrop-blur-sm flex items-center justify-center p-4 hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="w-full max-w-2xl bg-surface border border-border rounded-lg overflow-hidden shadow-2xl">
        <div class="flex items-center justify-between px-5 py-4 border-b border-border bg-surface-elevated">
          <div>
            <h3 id="hs-tool-title" class="font-headline text-title-md text-on-surface">Tool</h3>
            <p id="hs-tool-desc" class="font-body text-body-sm text-on-surface-secondary">Client-side utility</p>
          </div>
          <button id="hs-tool-close" type="button" class="px-2.5 py-1 rounded-DEFAULT bg-canvas border border-border text-label-sm text-on-surface-secondary hover:text-on-surface">Esc</button>
        </div>
        <div id="hs-tool-body" class="p-5 max-h-[75vh] overflow-y-auto"></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
    modal.querySelector('#hs-tool-close').addEventListener('click', () => {
      modal.classList.add('hidden');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        modal.classList.add('hidden');
      }
    });

    return modal;
  }

  function openToolWorkbench(toolId) {
    const modal = ensureWorkbenchModal();
    const titleEl = modal.querySelector('#hs-tool-title');
    const descEl = modal.querySelector('#hs-tool-desc');
    const bodyEl = modal.querySelector('#hs-tool-body');

    if (toolId === 'word-counter' || toolId === 'text-counter') {
      titleEl.textContent = 'Text & Word Counter';
      descEl.textContent = 'Count words, characters, sentences, lines, and estimated reading time in real time.';
      bodyEl.innerHTML = `
        <textarea id="hs-wc-input" rows="7" placeholder="Paste or type your text here..." class="w-full bg-canvas border border-border rounded-DEFAULT p-3 text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-accent focus:outline-none"></textarea>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div class="bg-canvas border border-border rounded-DEFAULT p-3"><div class="text-label-sm text-on-surface-secondary">Words</div><div id="hs-wc-words" class="text-headline-md font-bold text-on-surface mt-1">0</div></div>
          <div class="bg-canvas border border-border rounded-DEFAULT p-3"><div class="text-label-sm text-on-surface-secondary">Characters</div><div id="hs-wc-chars" class="text-headline-md font-bold text-on-surface mt-1">0</div></div>
          <div class="bg-canvas border border-border rounded-DEFAULT p-3"><div class="text-label-sm text-on-surface-secondary">Sentences</div><div id="hs-wc-sentences" class="text-headline-md font-bold text-on-surface mt-1">0</div></div>
          <div class="bg-canvas border border-border rounded-DEFAULT p-3"><div class="text-label-sm text-on-surface-secondary">Read Time</div><div id="hs-wc-read" class="text-headline-md font-bold text-accent-hover mt-1">0s</div></div>
        </div>
        <div class="flex justify-end gap-2 mt-4">
          <button id="hs-wc-clear" type="button" class="px-3 py-1.5 rounded-DEFAULT bg-canvas border border-border text-label-md text-on-surface-secondary hover:text-on-surface">Clear</button>
          <button id="hs-wc-copy" type="button" class="px-4 py-1.5 rounded-DEFAULT bg-primary hover:bg-accent text-on-primary text-label-md">Copy Text</button>
        </div>
      `;
      const ta = bodyEl.querySelector('#hs-wc-input');
      const update = () => {
        const v = ta.value;
        const words = v.trim() ? v.trim().split(/\s+/).length : 0;
        const chars = v.length;
        const sentences = v.trim() ? (v.match(/[.!?]+(\s|$)/g) || []).length || 1 : 0;
        const sec = Math.ceil((words / 200) * 60);
        bodyEl.querySelector('#hs-wc-words').textContent = words;
        bodyEl.querySelector('#hs-wc-chars').textContent = chars;
        bodyEl.querySelector('#hs-wc-sentences').textContent = sentences;
        bodyEl.querySelector('#hs-wc-read').textContent = sec >= 60 ? `${Math.ceil(sec / 60)}m` : `${sec}s`;
      };
      ta.addEventListener('input', update);
      bodyEl.querySelector('#hs-wc-clear').addEventListener('click', () => { ta.value = ''; update(); });
      bodyEl.querySelector('#hs-wc-copy').addEventListener('click', () => {
        navigator.clipboard?.writeText(ta.value);
        showToast('Copied text to clipboard', 'success');
      });
    } else if (toolId === 'json-formatter') {
      titleEl.textContent = 'JSON Formatter & Validator';
      descEl.textContent = 'Format, minify, and validate JSON locally in your browser.';
      bodyEl.innerHTML = `
        <textarea id="hs-json-input" rows="8" placeholder='{"studio": "HankStudio", "fast": true}' class="w-full font-mono text-body-sm bg-canvas border border-border rounded-DEFAULT p-3 text-on-surface placeholder:text-on-surface-muted focus:border-accent focus:outline-none"></textarea>
        <div id="hs-json-status" class="mt-2 text-label-sm text-on-surface-secondary">Ready</div>
        <div class="flex flex-wrap justify-end gap-2 mt-4">
          <button id="hs-json-minify" type="button" class="px-3 py-1.5 rounded-DEFAULT bg-canvas border border-border text-label-md text-on-surface-secondary hover:text-on-surface">Minify</button>
          <button id="hs-json-format" type="button" class="px-4 py-1.5 rounded-DEFAULT bg-primary hover:bg-accent text-on-primary text-label-md">Format JSON</button>
          <button id="hs-json-copy" type="button" class="px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-border text-label-md text-on-surface">Copy</button>
        </div>
      `;
      const ta = bodyEl.querySelector('#hs-json-input');
      const status = bodyEl.querySelector('#hs-json-status');
      const run = (pretty) => {
        try {
          const parsed = JSON.parse(ta.value);
          ta.value = pretty ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed);
          status.textContent = 'Valid JSON';
          status.className = 'mt-2 text-label-sm text-badge-text';
        } catch (err) {
          status.textContent = `Invalid JSON: ${err.message}`;
          status.className = 'mt-2 text-label-sm text-red-400';
        }
      };
      bodyEl.querySelector('#hs-json-format').addEventListener('click', () => run(true));
      bodyEl.querySelector('#hs-json-minify').addEventListener('click', () => run(false));
      bodyEl.querySelector('#hs-json-copy').addEventListener('click', () => {
        navigator.clipboard?.writeText(ta.value);
        showToast('JSON copied to clipboard', 'success');
      });
    } else if (toolId === 'calculator') {
      titleEl.textContent = 'Quick Calculator';
      descEl.textContent = 'Fast arithmetic evaluator with instant keyboard support.';
      bodyEl.innerHTML = `
        <div class="bg-canvas border border-border rounded-DEFAULT p-4 mb-4">
          <input id="hs-calc-input" type="text" placeholder="e.g. (125 * 4) + 18%" class="w-full bg-transparent text-right font-mono text-headline-md text-on-surface focus:outline-none" />
          <div id="hs-calc-result" class="text-right font-mono text-body-md text-accent-hover mt-1">0</div>
        </div>
        <div class="grid grid-cols-4 gap-2">
          ${['7','8','9','/','4','5','6','*','1','2','3','-','0','.','C','+'].map(k =>
            `<button type="button" data-key="${k}" class="hs-calc-btn py-2.5 rounded-DEFAULT bg-canvas border border-border hover:bg-surface-elevated font-mono text-title-sm text-on-surface">${k}</button>`
          ).join('')}
        </div>
      `;
      const inp = bodyEl.querySelector('#hs-calc-input');
      const res = bodyEl.querySelector('#hs-calc-result');
      const evaluate = () => {
        const expr = inp.value.replace(/[^0-9+\-*/().%\s]/g, '').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
        if (!expr.trim()) { res.textContent = '0'; return; }
        try {
          const val = Function(`"use strict"; return (${expr})`)();
          res.textContent = Number.isFinite(val) ? String(Math.round(val * 1e10) / 1e10) : 'Error';
        } catch {
          res.textContent = '…';
        }
      };
      inp.addEventListener('input', evaluate);
      bodyEl.querySelectorAll('.hs-calc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.key;
          if (k === 'C') inp.value = '';
          else inp.value += k;
          evaluate();
          inp.focus();
        });
      });
    } else if (toolId === 'image-compressor' || toolId === 'image-converter') {
      const isConv = toolId === 'image-converter';
      titleEl.textContent = isConv ? 'Image Converter' : 'Image Compressor';
      descEl.textContent = '100% private client-side processing via HTML5 Canvas. Nothing leaves your device.';
      bodyEl.innerHTML = `
        <div class="flex flex-col gap-4">
          <input id="hs-img-file" type="file" accept="image/*" class="block w-full text-body-sm text-on-surface-secondary file:mr-4 file:py-2 file:px-4 file:rounded-DEFAULT file:border file:border-border file:bg-canvas file:text-on-surface hover:file:bg-surface-elevated" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="flex flex-col gap-1 text-label-sm text-on-surface-secondary">
              Output Format
              <select id="hs-img-format" class="bg-canvas border border-border rounded-DEFAULT px-3 py-2 text-body-sm text-on-surface">
                <option value="image/webp">WebP (Smallest)</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG (Lossless)</option>
              </select>
            </label>
            <label class="flex flex-col gap-1 text-label-sm text-on-surface-secondary">
              Quality: <span id="hs-img-qval" class="text-on-surface font-mono">80%</span>
              <input id="hs-img-quality" type="range" min="10" max="100" value="80" class="accent-violet-500 mt-2" />
            </label>
          </div>
          <div id="hs-img-info" class="text-body-sm text-on-surface-secondary bg-canvas border border-border rounded-DEFAULT p-3 hidden"></div>
          <div class="flex justify-end">
            <a id="hs-img-download" class="hidden px-4 py-2 rounded-DEFAULT bg-primary hover:bg-accent text-on-primary text-label-md cursor-pointer">Download Processed Image</a>
          </div>
        </div>
      `;
      const fileInp = bodyEl.querySelector('#hs-img-file');
      const fmtSel = bodyEl.querySelector('#hs-img-format');
      const qualInp = bodyEl.querySelector('#hs-img-quality');
      const qVal = bodyEl.querySelector('#hs-img-qval');
      const infoEl = bodyEl.querySelector('#hs-img-info');
      const dlLink = bodyEl.querySelector('#hs-img-download');
      let currentFile = null;

      const processImage = () => {
        if (!currentFile) return;
        const img = new Image();
        const url = URL.createObjectURL(currentFile);
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          canvas.getContext('2d').drawImage(img, 0, 0);
          const mime = fmtSel.value;
          const q = Number(qualInp.value) / 100;
          canvas.toBlob((blob) => {
            URL.revokeObjectURL(url);
            if (!blob) return;
            const ext = mime.split('/')[1];
            const outUrl = URL.createObjectURL(blob);
            dlLink.href = outUrl;
            dlLink.download = currentFile.name.replace(/\.[^.]+$/, '') + '.' + ext;
            dlLink.classList.remove('hidden');
            const origKB = (currentFile.size / 1024).toFixed(1);
            const newKB = (blob.size / 1024).toFixed(1);
            const saved = Math.max(0, Math.round((1 - blob.size / currentFile.size) * 100));
            infoEl.classList.remove('hidden');
            infoEl.textContent = `Dimensions: ${img.width}×${img.height}px • Original: ${origKB} KB → Output: ${newKB} KB (${saved}% smaller)`;
          }, mime, q);
        };
        img.src = url;
      };

      qualInp.addEventListener('input', () => {
        qVal.textContent = `${qualInp.value}%`;
        processImage();
      });
      fmtSel.addEventListener('change', processImage);
      fileInp.addEventListener('change', () => {
        currentFile = fileInp.files[0];
        processImage();
      });
    } else {
      titleEl.textContent = 'PDF Tools — Powered by Velxora';
      descEl.textContent = '';
      bodyEl.innerHTML = `
        <div class="flex justify-start">
          <a href="https://github.com/HankStuidocom/VELXORA-Open-PDF-Editor" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-primary hover:bg-accent text-on-primary text-label-md">Open Website</a>
        </div>
      `;
    }

    modal.classList.remove('hidden');
    const firstInput = bodyEl.querySelector('textarea, input');
    if (firstInput) firstInput.focus();
  }

  /* -------------------- Dynamic Data Renderer -------------------- */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const DATA_CACHE_KEY = 'hs_cached_studio_data';

  function readCachedStudioData() {
    try {
      const raw = localStorage.getItem(DATA_CACHE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  }

  function writeCachedStudioData(data) {
    try {
      localStorage.setItem(DATA_CACHE_KEY, JSON.stringify(data));
    } catch {}
  }

  async function loadStudioData(forceFresh = false) {
    if (STUDIO_DATA && !forceFresh) return STUDIO_DATA;
    const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
    if (!isLocal) {
      try {
        const apiRes = await fetch(
          `https://api.github.com/repos/HankStuidocom/HankStudio/contents/data/studio-data.json?ref=main&t=${Date.now()}`,
          { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' }
        );
        if (apiRes.ok) {
          STUDIO_DATA = await apiRes.json();
          writeCachedStudioData(STUDIO_DATA);
          return STUDIO_DATA;
        }
      } catch {}
    }
    try {
      const res = await fetch(`data/studio-data.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        STUDIO_DATA = await res.json();
        writeCachedStudioData(STUDIO_DATA);
      }
    } catch {}
    return STUDIO_DATA;
  }

  const DL_STORAGE_KEY = 'hs_downloaded_apps';

  function getDownloadedApps() {
    try {
      const raw = localStorage.getItem(DL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }

  function saveDownloadedApps(list) {
    localStorage.setItem(DL_STORAGE_KEY, JSON.stringify(list));
  }

  function recordDownload(product) {
    if (!product) return;
    const list = getDownloadedApps();
    const idx = list.findIndex((a) => a.id === product.id || a.name === product.name);
    const entry = {
      id: product.id,
      name: product.name,
      installedVersion: product.version,
      sizeMb: product.sizeMb || '',
      logoUrl: product.logoUrl || '',
      icon: product.icon || 'package',
      downloadUrl: product.downloadUrl || '',
      launchUrl: product.launchUrl || product.downloadUrl || '',
      downloadedAt: new Date().toISOString()
    };
    if (idx >= 0) list[idx] = entry;
    else list.unshift(entry);
    saveDownloadedApps(list);
    showToast(`${product.name} (${product.version}) added to Downloads`, 'success');
  }

  const CUSTOM_ICON_SVGS = {
    'cricket-bat': '<path d="M19 3l2 2-3.5 3.5-2-2L19 3z"/><path d="M15.5 6.5l2 2-8.5 8.5a2 2 0 0 1-2.83 0l-1.17-1.17a2 2 0 0 1 0-2.83L15.5 6.5z"/><circle cx="18" cy="18" r="2.5"/>',
    'attendance': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>'
  };

  function triggerStreamDownload(url, fallbackName) {
    let resolvedUrl = url;
    if (url.startsWith('uploads/') && /web\.app$|firebaseapp\.com$/i.test(window.location.hostname)) {
      resolvedUrl = `https://hankstuidocom.github.io/HankStudio/${url}`;
    }
    const link = document.createElement('a');
    link.href = resolvedUrl;
    link.style.display = 'none';
    if (url.startsWith('uploads/')) {
      link.download = url.split('/').pop() || fallbackName || 'download';
    }
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function renderLogoHtml(logoUrl, iconName, boxClass = 'w-11 h-11', iconClass = 'w-5 h-5') {
    if (logoUrl && (logoUrl.startsWith('http') || logoUrl.startsWith('data:') || logoUrl.startsWith('uploads/') || logoUrl.startsWith('images/'))) {
      return `<img src="${escapeHtml(logoUrl)}" alt="" class="${boxClass} rounded-DEFAULT object-cover border border-border shrink-0 bg-surface-elevated" />`;
    }
    if (CUSTOM_ICON_SVGS[iconName]) {
      return `<div class="${boxClass} rounded-DEFAULT bg-surface-elevated border border-border flex items-center justify-center shrink-0 text-on-surface"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${iconClass}" aria-hidden="true">${CUSTOM_ICON_SVGS[iconName]}</svg></div>`;
    }
    return `<div class="${boxClass} rounded-DEFAULT bg-surface-elevated border border-border flex items-center justify-center shrink-0 text-on-surface"><i data-lucide="${escapeHtml(iconName || 'box')}" class="${iconClass}"></i></div>`;
  }

  function renderDynamicSections(pageFile) {
    if (!STUDIO_DATA) return;

    // Home Page (index.html)
    if (pageFile === 'index.html') {
      const h = STUDIO_DATA.home || {};
      const heroSec = document.querySelector('section[aria-label="Hero"]');
      if (heroSec) {
        const badgeTxt = heroSec.querySelector('[role="status"] span');
        if (badgeTxt && h.badge) badgeTxt.textContent = h.badge;
        const h1 = heroSec.querySelector('h1');
        if (h1 && (h.titlePrefix || h.titleAccent)) {
          h1.innerHTML = `${escapeHtml(h.titlePrefix || 'Hank')}<span class="text-accent-hover">${escapeHtml(h.titleAccent || 'Studio.')}</span>`;
        }
        const priTxt = heroSec.querySelector('a[href="products.html"] span');
        if (priTxt && h.primaryBtn) priTxt.textContent = h.primaryBtn;
        const secTxt = heroSec.querySelector('a[href="free-tools.html"] span');
        if (secTxt && h.secondaryBtn) secTxt.textContent = h.secondaryBtn;
      }

      const featHeading = document.getElementById('featured-products-heading');
      if (featHeading && h.featuredHeading) featHeading.textContent = h.featuredHeading;
      const toolsHeading = document.getElementById('free-tools-heading');
      if (toolsHeading && h.webToolsHeading) toolsHeading.textContent = h.webToolsHeading;
      const toolsImg = document.querySelector('#free-tools img');
      if (toolsImg && h.toolsIllustration) toolsImg.src = h.toolsIllustration;

      // Sidebar Promo Card
      const promoCard = document.querySelector('#app-sidebar a[href="products.html"][data-component-id="button-primary"]')?.closest('div.bg-surface');
      if (promoCard && (h.promoTitle || h.promoText || h.promoBtn)) {
        const pt = promoCard.querySelector('h2, h3, .font-title');
        if (pt && h.promoTitle) pt.textContent = h.promoTitle;
        const pp = promoCard.querySelector('p');
        if (pp && h.promoText) pp.textContent = h.promoText;
        const pb = promoCard.querySelector('a span');
        if (pb && h.promoBtn) pb.textContent = h.promoBtn;
      }

      // Newsletter section
      const nlForm = document.getElementById('newsletter-form');
      if (nlForm && (h.newsletterTitle || h.newsletterSubtitle)) {
        const nlSec = nlForm.closest('section');
        if (nlSec) {
          const nt = nlSec.querySelector('h2, h3, .font-title, .font-headline');
          if (nt && h.newsletterTitle) nt.textContent = h.newsletterTitle;
          const ns = nlSec.querySelector('p');
          if (ns && h.newsletterSubtitle) ns.textContent = h.newsletterSubtitle;
        }
      }

      // Render Featured Products on Home
      const featGrid = document.querySelector('#products .grid');
      if (featGrid && Array.isArray(STUDIO_DATA.products)) {
        featGrid.innerHTML = STUDIO_DATA.products.slice(0, 4).map((p) => {
          const plats = Array.isArray(p.platforms) ? p.platforms : ['web'];
          const platBadges = plats.slice(0, 2).map((pl) => {
            const label = pl.charAt(0).toUpperCase() + pl.slice(1);
            const iconName = pl === 'android' ? 'smartphone' : pl === 'desktop' ? 'monitor' : 'globe';
            return `<span class="inline-flex items-center gap-1.5"><i data-lucide="${iconName}" class="w-3.5 h-3.5"></i><span class="font-label text-label-sm">${escapeHtml(label)}</span></span>`;
          }).join('');
          return `
            <article class="h-full bg-surface border border-border hover:bg-surface-elevated rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg transition-colors duration-card-hover ease-card-hover">
              <header class="flex items-start gap-gutter-md">
                ${renderLogoHtml(p.logoUrl, p.icon || 'box', 'w-10 h-10', 'w-5 h-5')}
                <div class="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                  <div class="flex items-center justify-between gap-gutter-xs flex-wrap">
                    <h3 class="font-title text-title-sm text-on-surface truncate">${escapeHtml(p.name)}</h3>
                    <div class="flex items-center gap-1 shrink-0">
                      <span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-badge-surface text-badge-text border border-badge-border">${escapeHtml(p.version)}</span>
                      ${p.sizeMb ? `<span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-surface-elevated text-on-surface-secondary border border-border">${escapeHtml(p.sizeMb)}</span>` : ''}
                    </div>
                  </div>
                  <p class="font-body text-body-sm text-on-surface-secondary text-pretty">${escapeHtml(p.description)}</p>
                </div>
              </header>
              <footer class="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-border-subtle">
                <div class="flex items-center gap-gutter-md text-on-surface-secondary">${platBadges}</div>
                <a href="products.html" aria-label="View ${escapeHtml(p.name)} details" class="w-7 h-7 rounded-full border border-border flex items-center justify-center text-on-surface-secondary hover:text-on-surface hover:bg-surface transition-colors">
                  <i data-lucide="chevron-right" class="w-4 h-4"></i>
                </a>
              </footer>
            </article>
          `;
        }).join('');
      }

      // Render Custom Home Blocks (if any added in Developer Console)
      let customContainer = document.getElementById('hs-home-custom-blocks');
      if (Array.isArray(h.customBlocks) && h.customBlocks.length > 0) {
        if (!customContainer) {
          customContainer = document.createElement('section');
          customContainer.id = 'hs-home-custom-blocks';
          customContainer.className = 'grid grid-cols-1 md:grid-cols-2 gap-gutter-lg';
          const mainEl = document.querySelector('main');
          const toolsSec = document.getElementById('free-tools');
          if (mainEl && toolsSec) mainEl.insertBefore(customContainer, toolsSec.nextSibling);
        }
        customContainer.innerHTML = h.customBlocks.map((b) => {
          const hasUrl = Boolean(b.url && /^https?:\/\//i.test(b.url));
          return `
            <div class="bg-surface border border-border rounded-md p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div>
                <h3 class="font-title text-title-md text-on-surface">${escapeHtml(b.title)}</h3>
                <p class="font-body text-body-sm text-on-surface-secondary mt-1">${escapeHtml(b.description)}</p>
              </div>
              ${hasUrl ? `<div><a href="${escapeHtml(b.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-label-md text-accent-hover hover:underline"><span>${escapeHtml(b.linkLabel || 'Open')}</span><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a></div>` : ''}
            </div>
          `;
        }).join('');
      } else if (customContainer) {
        customContainer.remove();
      }
    }

    if (pageFile === 'products.html' && Array.isArray(STUDIO_DATA.products)) {
      const grid = document.querySelector('section[aria-label="Product catalog"]');
      if (grid) {
        grid.innerHTML = STUDIO_DATA.products.map((p) => {
          const plats = Array.isArray(p.platforms) ? p.platforms : ['web'];
          const platBadges = plats.map((pl) => {
            const label = pl.charAt(0).toUpperCase() + pl.slice(1);
            const iconName = pl === 'android' ? 'smartphone' : pl === 'desktop' ? 'monitor' : 'globe';
            return `<span class="inline-flex items-center gap-1.5"><i data-lucide="${iconName}" class="w-3.5 h-3.5"></i><span class="font-label text-label-sm">${escapeHtml(label)}</span></span>`;
          }).join('');
          const dlHref = p.downloadUrl || 'downloads.html';
          return `
            <article data-platforms="${escapeHtml(plats.join(' '))}" class="product-card h-full bg-surface border border-border rounded-md p-gutter-xl flex flex-col justify-between gap-gutter-lg">
              <div class="flex flex-col gap-gutter-lg">
                <header class="flex items-start justify-between gap-gutter-md">
                  <div class="flex items-start gap-gutter-md">
                    ${renderLogoHtml(p.logoUrl, p.icon || 'box', 'w-11 h-11', 'w-5 h-5')}
                    <div class="flex flex-col gap-gutter-xs">
                      <div class="flex items-center gap-gutter-sm flex-wrap">
                        <h2 class="font-title text-title-md text-on-surface">${escapeHtml(p.name)}</h2>
                        <span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-badge-surface text-badge-text border border-badge-border">${escapeHtml(p.version)}</span>
                        ${p.sizeMb ? `<span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-surface-elevated text-on-surface-secondary border border-border">${escapeHtml(p.sizeMb)}</span>` : ''}
                      </div>
                      <p class="font-body text-body-sm text-on-surface-secondary">${escapeHtml(p.description)}</p>
                    </div>
                  </div>
                </header>
              </div>
              <footer class="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-border-subtle">
                <div class="flex items-center gap-gutter-md text-on-surface-secondary">${platBadges}</div>
                <button type="button" data-dl-prod-id="${escapeHtml(p.id)}" class="hs-prod-dl-btn inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-DEFAULT bg-primary hover:bg-accent text-on-primary transition-colors duration-state-change ease-state-change">
                  <span class="font-label text-label-sm">Download</span>
                  <i data-lucide="download" class="w-3.5 h-3.5"></i>
                </button>
              </footer>
            </article>
          `;
        }).join('');
        grid.querySelectorAll('.hs-prod-dl-btn').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            const prod = STUDIO_DATA.products.find((x) => x.id === btn.dataset.dlProdId);
            if (!prod) return;
            recordDownload(prod);
            const url = prod.downloadUrl || '';
            const isWorkerUrl = /\.workers\.dev\/download\//i.test(url) || /\/download\/[a-z0-9_-]+$/i.test(url);
            if (isWorkerUrl || url.startsWith('uploads/')) {
              triggerStreamDownload(url, prod.fileName || prod.name);
              return;
            }
            navigateTo('downloads.html', true);
          });
        });
      }
    }

    if (pageFile === 'downloads.html') {
      const list = document.querySelector('section[aria-label="Available software releases"]');
      if (list) {
        const renderUserDownloads = () => {
          const installed = getDownloadedApps();
          if (installed.length === 0) {
            list.innerHTML = `
              <div class="bg-surface border border-border rounded-md p-8 text-center flex flex-col items-center gap-3">
                <div class="w-12 h-12 rounded-full bg-surface-elevated border border-border flex items-center justify-center text-on-surface-secondary">
                  <i data-lucide="download" class="w-5 h-5"></i>
                </div>
                <h2 class="font-title text-title-md text-on-surface">No downloaded software yet</h2>
                <p class="font-body text-body-sm text-on-surface-secondary max-w-md">
                  When you download an app from Products, it appears here so you can check for updates, launch, or delete it.
                </p>
                <a href="products.html" class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-primary hover:bg-accent text-on-primary font-label text-label-md transition-colors">
                  <span>Browse Products</span>
                  <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </a>
              </div>
            `;
            if (window.lucide) lucide.createIcons();
            return;
          }

          list.innerHTML = installed.map((app) => {
            const latest = (STUDIO_DATA.products || []).find((p) => p.id === app.id || p.name === app.name);
            const hasUpdate = Boolean(latest && latest.version && latest.version !== app.installedVersion);
            const dlUrl = (latest?.downloadUrl && latest.downloadUrl !== 'downloads.html') ? latest.downloadUrl : (app.downloadUrl && app.downloadUrl !== 'downloads.html' ? app.downloadUrl : '');

            return `
              <article data-app-id="${escapeHtml(app.id)}" class="app-row bg-surface border border-border rounded-md p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
                <div class="flex items-center gap-gutter-md">
                  ${renderLogoHtml(latest?.logoUrl || app.logoUrl, latest?.icon || app.icon || 'package', 'w-11 h-11', 'w-5 h-5')}
                  <div class="flex flex-col gap-0.5">
                    <div class="flex flex-wrap items-center gap-gutter-sm">
                      <h2 class="font-title text-title-md text-on-surface">${escapeHtml(latest?.name || app.name)}</h2>
                      <span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-badge-surface text-badge-text border border-badge-border">${escapeHtml(app.installedVersion)}</span>
                      ${app.sizeMb ? `<span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-surface-elevated text-on-surface-secondary border border-border">${escapeHtml(app.sizeMb)}</span>` : ''}
                      ${hasUpdate ? `<span class="font-mono text-mono-xs px-1.5 py-0.5 rounded-sm bg-accent-tint text-accent-hover border border-accent-border">Update: ${escapeHtml(latest.version)}</span>` : ''}
                    </div>
                    <p class="font-body text-body-sm text-on-surface-secondary">${hasUpdate ? `New version ${escapeHtml(latest.version)} is available.` : 'Ready to download or remove.'}</p>
                  </div>
                </div>
                <div class="app-controls flex flex-wrap items-center gap-gutter-sm shrink-0">
                  ${hasUpdate ? `
                    <button type="button" data-dl-update="${escapeHtml(app.id)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-DEFAULT bg-primary hover:bg-accent text-on-primary transition-colors">
                      <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                      <span class="font-label text-label-md">Update</span>
                    </button>
                  ` : ''}
                  <button type="button" data-dl-launch="${escapeHtml(app.id)}" data-dl-file="${escapeHtml(dlUrl)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-DEFAULT bg-surface-elevated border border-border hover:bg-surface text-on-surface transition-colors">
                    <i data-lucide="download" class="w-4 h-4"></i>
                    <span class="font-label text-label-md">Download</span>
                  </button>
                  <button type="button" data-dl-delete="${escapeHtml(app.id)}" aria-label="Delete ${escapeHtml(app.name)}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-DEFAULT bg-surface-elevated border border-border hover:bg-red-950/30 text-on-surface-secondary hover:text-red-400 transition-colors">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                    <span class="font-label text-label-md">Delete</span>
                  </button>
                </div>
              </article>
            `;
          }).join('');

          list.querySelectorAll('[data-dl-launch]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.dataset.dlLaunch;
              const fileUrl = btn.dataset.dlFile;
              const apps = getDownloadedApps();
              const app = apps.find((a) => a.id === id);
              if (!fileUrl) {
                showToast(`No file uploaded yet for ${app?.name || 'this app'}`, 'warn');
                return;
              }
              const isWorkerUrl = /\.workers\.dev\/download\//i.test(fileUrl) || /\/download\/[a-z0-9_-]+$/i.test(fileUrl);
              if (isWorkerUrl || fileUrl.startsWith('uploads/')) {
                triggerStreamDownload(fileUrl, app?.fileName || app?.name);
                showToast(`Downloading ${app?.name || 'file'} to your device`, 'success');
                return;
              }
              // MediaFire / external fallback
              const a = document.createElement('a');
              a.href = fileUrl;
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
              document.body.appendChild(a);
              a.click();
              a.remove();
              showToast(`Opening fallback download for ${app?.name || 'app'}`, 'info');
            });
          });

          list.querySelectorAll('[data-dl-update]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.dataset.dlUpdate;
              const apps = getDownloadedApps();
              const idx = apps.findIndex((a) => a.id === id);
              const latest = (STUDIO_DATA.products || []).find((p) => p.id === id);
              if (idx >= 0 && latest) {
                apps[idx].installedVersion = latest.version;
                apps[idx].sizeMb = latest.sizeMb || apps[idx].sizeMb;
                apps[idx].logoUrl = latest.logoUrl || apps[idx].logoUrl;
                apps[idx].downloadUrl = latest.downloadUrl || apps[idx].downloadUrl;
                saveDownloadedApps(apps);
                showToast(`Updated ${apps[idx].name} to ${latest.version}`, 'success');
                renderUserDownloads();
              }
            });
          });

          list.querySelectorAll('[data-dl-delete]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.dataset.dlDelete;
              const apps = getDownloadedApps();
              const removed = apps.find((a) => a.id === id);
              saveDownloadedApps(apps.filter((a) => a.id !== id));
              showToast(`Deleted ${removed?.name || 'app'} from Downloads`, 'info');
              renderUserDownloads();
            });
          });

          if (window.lucide) lucide.createIcons();
        };

        renderUserDownloads();
      }
    }

    // Web Tools on Main Page (index.html) & Web Tools Page (free-tools.html)
    if (Array.isArray(STUDIO_DATA.freeTools)) {
      if (pageFile === 'index.html') {
        const homeToolsGrid = document.querySelector('#free-tools .lg\\:col-span-9');
        if (homeToolsGrid) {
          homeToolsGrid.innerHTML = STUDIO_DATA.freeTools.map((t) => {
            const hasUrl = Boolean(t.url && /^https?:\/\//i.test(t.url));
            const href = hasUrl ? t.url : `#${t.id}`;
            return `
              <a href="${escapeHtml(href)}" ${hasUrl ? 'target="_blank" rel="noopener noreferrer"' : ''} data-component-id="card-interactive" data-component-type="card" data-component-variant="interactive" class="bg-surface border border-border hover:bg-surface-elevated rounded-DEFAULT px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-xs transition-colors duration-card-hover ease-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <span class="flex items-center gap-gutter-sm min-w-0">
                  ${renderLogoHtml(t.logoUrl, t.icon || 'wrench', 'w-8 h-8', 'w-4 h-4')}
                  <span class="min-w-0 flex flex-col">
                    <span class="font-label text-label-md text-on-surface truncate">${escapeHtml(t.name)}</span>
                    ${t.sizeMb ? `<span class="font-mono text-[10px] text-on-surface-muted">${escapeHtml(t.sizeMb)}</span>` : ''}
                  </span>
                </span>
                <i data-lucide="${hasUrl ? 'external-link' : 'chevron-right'}" class="w-4 h-4 text-on-surface-secondary shrink-0"></i>
              </a>
            `;
          }).join('');
        }
      } else if (pageFile === 'free-tools.html') {
        const toolsDir = document.querySelector('section[aria-label="Online tools directory"]');
        if (toolsDir) {
          toolsDir.innerHTML = STUDIO_DATA.freeTools.map((t) => {
            const hasUrl = Boolean(t.url && /^https?:\/\//i.test(t.url));
            const href = hasUrl ? t.url : `#${t.id}`;
            return `
              <a href="${escapeHtml(href)}" ${hasUrl ? 'target="_blank" rel="noopener noreferrer"' : ''} data-category="${escapeHtml((t.category || 'utility').toLowerCase())}" class="tool-card bg-surface border border-border hover:bg-surface-elevated rounded-md p-gutter-xl flex flex-col justify-between gap-gutter-lg transition-colors duration-card-hover ease-card-hover">
                <div class="flex items-start justify-between gap-gutter-md">
                  ${renderLogoHtml(t.logoUrl, t.icon || 'wrench', 'w-10 h-10', 'w-5 h-5')}
                  <div class="flex items-center gap-1.5">
                    ${t.sizeMb ? `<span class="font-mono text-mono-xs px-2 py-0.5 rounded-sm bg-badge-surface text-badge-text border border-badge-border">${escapeHtml(t.sizeMb)}</span>` : ''}
                    <span class="font-mono text-mono-xs px-2 py-0.5 rounded-sm bg-surface-elevated border border-border text-on-surface-secondary">${escapeHtml(t.category || 'Web')}</span>
                  </div>
                </div>
                <div class="flex flex-col gap-gutter-xs">
                  <div class="flex items-center justify-between gap-2">
                    <h2 class="font-title text-title-md text-on-surface">${escapeHtml(t.name)}</h2>
                    <i data-lucide="${hasUrl ? 'external-link' : 'arrow-right'}" class="w-4 h-4 text-on-surface-secondary shrink-0"></i>
                  </div>
                  <p class="font-body text-body-sm text-on-surface-secondary">${escapeHtml(t.description)}</p>
                </div>
              </a>
            `;
          }).join('');
        }
      }
    }

    // About Page (about.html)
    if (pageFile === 'about.html' && STUDIO_DATA.about) {
      const a = STUDIO_DATA.about;
      const h1 = document.getElementById('about-heading');
      if (h1 && a.heading) h1.textContent = a.heading;
      const missionSection = document.querySelector('section[aria-label="Studio mission and principles"]');
      if (missionSection) {
        const initialsEl = missionSection.querySelector('.rounded-DEFAULT.bg-accent-tint');
        if (initialsEl && a.founderInitials) initialsEl.textContent = a.founderInitials;
        const nameEl = missionSection.querySelector('h2.font-title');
        if (nameEl && a.founderName) nameEl.textContent = a.founderName;
        const roleEl = nameEl?.nextElementSibling;
        if (roleEl && a.founderRole) roleEl.textContent = a.founderRole;
        const badges = missionSection.querySelectorAll('.font-mono.text-mono-xs');
        if (badges[0] && a.badge1) badges[0].textContent = a.badge1;
        if (badges[1] && a.badge2) badges[1].textContent = a.badge2;
        const missionTitleEl = missionSection.querySelector('h3.font-title');
        if (missionTitleEl && a.missionTitle) missionTitleEl.textContent = a.missionTitle;
        const bioPs = missionSection.querySelectorAll('p.font-body.text-body-md');
        if (bioPs[0] && a.bio1) bioPs[0].textContent = a.bio1;
        if (bioPs[1] && a.bio2) bioPs[1].textContent = a.bio2;

        // Update 3 principle cards if present
        if (Array.isArray(a.principles)) {
          const pBtns = missionSection.querySelectorAll('.lg\\:col-span-5 button');
          pBtns.forEach((btn, idx) => {
            if (a.principles[idx]) {
              const t = btn.querySelector('.font-title');
              if (t) t.textContent = a.principles[idx].title;
            }
          });
        }
      }

      // Update bottom 3 stats cards if present
      if (Array.isArray(a.stats)) {
        const statCards = document.querySelectorAll('section[aria-label="Studio overview metrics"] > div');
        statCards.forEach((card, idx) => {
          if (!a.stats[idx]) return;
          const val = card.querySelector('.font-headline, .font-display') || card.children[0];
          const title = card.querySelector('.font-label, .font-title') || card.children[1];
          const sub = card.querySelector('.font-body') || card.children[2];
          if (val) val.textContent = a.stats[idx].value;
          if (title) title.textContent = a.stats[idx].title;
          if (sub) sub.textContent = a.stats[idx].subtitle;
        });
      }
    }
  }

  /* -------------------- Page-Specific Interactive Hooks -------------------- */
  function initPageHooks() {
    applySavedTheme();
    bindThemeButtons();
    renderDynamicSections(getPageFile(window.location.href));
    upgradeSearchModal();

    // Hook tool cards on free-tools.html & index.html
    const toolHashes = ['pdf-merge', 'image-compressor', 'text-counter', 'calculator', 'image-converter', 'json-formatter', 'pdf-to-jpg', 'word-counter'];
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      const h = a.getAttribute('href').slice(1);
      if (toolHashes.includes(h) && !a.dataset.hsToolBound) {
        a.dataset.hsToolBound = '1';
        a.addEventListener('click', (e) => {
          e.preventDefault();
          openToolWorkbench(h);
        });
      } else if ((h === 'youtube' || h === 'discord') && !a.dataset.hsSocialBound) {
        a.dataset.hsSocialBound = '1';
        a.addEventListener('click', (e) => {
          e.preventDefault();
          showToast(`HankStudio ${h.charAt(0).toUpperCase() + h.slice(1)} community link coming soon`, 'info');
        });
      }
    });

    // Firebase Stay Updated (Google Gmail Sign-In + Email Subscribe -> Firestore)
    const FIREBASE_CONFIG = {
      apiKey: 'AIzaSyBdutTgoMOPzzJHDZvVBOD2YsvRbuGyAVE',
      authDomain: 'hankstudio-hub.firebaseapp.com',
      projectId: 'hankstudio-hub',
      storageBucket: 'hankstudio-hub.firebasestorage.app',
      messagingSenderId: '1078680530523',
      appId: '1:1078680530523:web:d241a28a2321899911197e'
    };

    const loadScriptOnce = (src) => new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });

    const ensureFirebase = async () => {
      if (!window.firebase) {
        await loadScriptOnce('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js');
        await loadScriptOnce('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth-compat.js');
        await loadScriptOnce('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore-compat.js');
      }
      if (!firebase.apps.length) {
        firebase.initializeApp(FIREBASE_CONFIG);
      }
      return firebase;
    };

    const saveSubscriberToFirestore = async (fb, { email, displayName = '', uid = '', provider = 'email' }) => {
      const db = fb.firestore();
      const docId = provider === 'google' && uid
        ? uid
        : email.toLowerCase().replace(/[^a-z0-9._-]/g, '_');
      await db.collection('subscribers').doc(docId).set({
        email,
        displayName,
        uid,
        provider,
        subscribedAt: fb.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    };

    // Newsletter form feedback + Google Gmail Sign-In
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm && !newsletterForm.dataset.hsBound) {
      newsletterForm.dataset.hsBound = '1';

      // Add Google Sign-In button next to Subscribe if not already present
      if (!document.getElementById('hs-google-signin-btn')) {
        const gBtn = document.createElement('button');
        gBtn.id = 'hs-google-signin-btn';
        gBtn.type = 'button';
        gBtn.className = 'inline-flex items-center justify-center gap-2 px-gutter-md py-gutter-sm rounded-DEFAULT bg-canvas border border-border hover:bg-surface-elevated text-on-surface text-label-md transition-colors shrink-0';
        gBtn.innerHTML = `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.08H12z"/><path fill="#34A853" d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A9.99 9.99 0 0 0 12 22z"/><path fill="#4A90E2" d="M6.3 13.74A5.99 5.99 0 0 1 6 12c0-.6.11-1.19.3-1.74V7.62H2.89A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.09 4.38l3.21-2.64z"/><path fill="#FBBC05" d="M12 6.06c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.02 14.74 2 12 2A9.99 9.99 0 0 0 2.89 7.62l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"/></svg><span>Gmail Sign In</span>`;
        newsletterForm.appendChild(gBtn);

        const savedUser = localStorage.getItem('hs_gmail_user');
        if (savedUser) {
          gBtn.querySelector('span').textContent = savedUser;
        }

        gBtn.addEventListener('click', async () => {
          try {
            const fb = await ensureFirebase();
            const provider = new fb.auth.GoogleAuthProvider();
            const cred = await fb.auth().signInWithPopup(provider);
            const user = cred.user;
            if (user && user.email) {
              localStorage.setItem('hs_gmail_user', user.email);
              gBtn.querySelector('span').textContent = user.email;
              await saveSubscriberToFirestore(fb, {
                email: user.email,
                displayName: user.displayName || '',
                uid: user.uid,
                provider: 'google'
              }).catch(() => {});
              showToast(`Signed in & subscribed as ${user.email}`, 'success');
            }
          } catch (err) {
            showToast(err?.message || 'Google Sign-In unavailable', 'warn');
          }
        });
      }

      newsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('newsletter-email');
        const label = document.getElementById('subscribe-label');
        const val = email ? email.value.trim() : '';
        if (val) {
          if (label) label.textContent = 'Subscribed ✓';
          try {
            const fb = await ensureFirebase();
            await saveSubscriberToFirestore(fb, { email: val, provider: 'email' });
          } catch {}
          showToast(`Subscribed ${val} to HankStudio updates`, 'success');
          email.value = '';
        }
      });
    }

    // Contact form feedback
    const contactForm = document.getElementById('contact-form');
    if (contactForm && !contactForm.dataset.hsBound) {
      contactForm.dataset.hsBound = '1';
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const status = document.getElementById('contact-status');
        if (status) {
          status.textContent = 'Message sent! Thank you for reaching out to HankStudio.';
          status.classList.remove('hidden');
        }
        showToast('Message sent successfully', 'success');
        contactForm.reset();
      });
    }
  }

  /* -------------------- SPA Navigation Engine -------------------- */
  async function fetchPage(url) {
    const key = getPageFile(url);
    if (PAGE_CACHE.has(key)) return PAGE_CACHE.get(key);
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    PAGE_CACHE.set(key, html);
    return html;
  }

  function runPageScripts(doc) {
    const scripts = Array.from(doc.querySelectorAll('body script'));
    scripts.forEach((s) => {
      if (s.src) return;
      const code = s.textContent || '';
      // Skip the generic DOMContentLoaded wrapper that duplicates sidebar/search listeners
      if (code.includes('DOMContentLoaded') && !code.includes('platform-dropdown-btn') && !code.includes('category-dropdown-btn') && !code.includes('principle-panel-modal')) {
        return;
      }
      try {
        // Run page-specific inline logic safely in an isolated scope
        const wrapped = code.replace(/document\.addEventListener\(['"]DOMContentLoaded['"],\s*\(\)\s*=>\s*\{/, '(() => {').replace(/\}\);\s*$/, '})();');
        new Function(wrapped)();
      } catch (err) {
        console.debug('HankStudio page script note:', err);
      }
    });
  }

  async function navigateTo(url, pushState = true) {
    if (isNavigating) return;
    const targetUrl = new URL(url, window.location.href);
    const targetFile = getPageFile(targetUrl.href);
    const currentFile = getPageFile(window.location.href);

    if (targetFile === currentFile && !targetUrl.hash) {
      closeMobileDrawer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    isNavigating = true;
    startProgress();
    closeMobileDrawer();

    const currentMain = document.querySelector('main');

    try {
      const html = await fetchPage(targetUrl.href);
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const nextMain = doc.querySelector('main');

      if (!nextMain || !currentMain) {
        window.location.href = targetUrl.href;
        return;
      }

      currentMain.replaceWith(nextMain);
      nextMain.classList.add('hs-transition-in');
      document.title = doc.title || document.title;

      // Sync any page-specific modals outside <main> (e.g. about.html)
      document.querySelectorAll('[data-hs-dynamic-modal]').forEach((el) => el.remove());
      doc.querySelectorAll('#principle-panel-modal, #contact-panel-modal').forEach((m) => {
        m.setAttribute('data-hs-dynamic-modal', '1');
        document.body.appendChild(m);
      });

      if (pushState) {
        history.pushState({ url: targetUrl.href }, '', targetUrl.href);
      }

      updateSidebarActive(targetFile);
      runPageScripts(doc);
      initPageHooks();
      if (window.lucide) lucide.createIcons();

      requestAnimationFrame(() => {
        nextMain.classList.remove('hs-transition-in');
      });

      if (targetUrl.hash) {
        const hashTarget = document.getElementById(targetUrl.hash.slice(1));
        if (hashTarget) hashTarget.scrollIntoView({ behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } catch {
      window.location.href = targetUrl.href;
    } finally {
      finishProgress();
      isNavigating = false;
    }
  }

  /* -------------------- Global Event Delegation -------------------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank') return;

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    const dest = new URL(href, window.location.href);
    if (dest.origin !== window.location.origin) return;
    if (!dest.pathname.endsWith('.html') && !dest.pathname.endsWith('/')) return;

    e.preventDefault();
    navigateTo(dest.href, true);
  });

  // Prefetch on hover for instant feel
  document.addEventListener('pointerenter', (e) => {
    const link = e.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    try {
      const dest = new URL(href, window.location.href);
      if (dest.origin === window.location.origin && dest.pathname.endsWith('.html')) {
        fetchPage(dest.href).catch(() => {});
      }
    } catch {}
  }, true);

  window.addEventListener('popstate', () => {
    navigateTo(window.location.href, false);
  });

  // Boot on initial page load
  const boot = async () => {
    const cached = readCachedStudioData();
    if (cached) {
      STUDIO_DATA = cached;
      updateSidebarActive(getPageFile(window.location.href));
      initPageHooks();
      if (window.lucide) lucide.createIcons();

      // Revalidate live studio-data.json in background and update if changed
      const prevJson = JSON.stringify(cached);
      loadStudioData(true).then((fresh) => {
        if (fresh && JSON.stringify(fresh) !== prevJson) {
          initPageHooks();
          if (window.lucide) lucide.createIcons();
        }
      });
    } else {
      await loadStudioData(true);
      updateSidebarActive(getPageFile(window.location.href));
      initPageHooks();
      if (window.lucide) lucide.createIcons();
    }

    // Background prefetch all pages for instant 0ms switching
    const prefetchAll = () => {
      ['index.html', 'products.html', 'free-tools.html', 'downloads.html', 'about.html', 'contact.html'].forEach((p) => {
        if (p !== getPageFile(window.location.href)) {
          fetchPage(p).catch(() => {});
        }
      });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(prefetchAll);
    else setTimeout(prefetchAll, 150);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
