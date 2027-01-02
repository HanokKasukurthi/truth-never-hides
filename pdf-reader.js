// =============================================
// Truth Never Hides - 3D Flipbook PDF Reader
// Features: 3D Page Flip + Zoom + Bookmarks + Auto Resume + Table of Contents + Fullscreen
// =============================================

(function () {
  const PDFJS_VERSION = '3.11.174';
  const PDFJS_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
  const PDFJS_WORKER = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
  const PAGEFLIP_URL = 'https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.min.js';

  let pdfDoc = null;
  let pageFlip = null;
  let totalPages = 0;
  let currentPdfUrl = '';
  let currentPage = 1;
  let zoomLevel = 1.0;

  let renderedPages = new Set();
  let renderQueue = new Set();
  let isRendering = false;
  let baseWidth = 420;
  let baseHeight = 594;

  const BOOKMARKS_KEY = 'tnh_pdf_bookmarks';
  const PROGRESS_KEY = 'tnh_pdf_progress';

  // ---- Storage Helpers ----
  function getBookmarks() {
    try { return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '{}'); }
    catch { return {}; }
  }
  function saveBookmarks(data) {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(data));
  }
  function getProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}'); }
    catch { return {}; }
  }
  function saveProgress(url, page) {
    const p = getProgress();
    p[url] = page;
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function ensureLibsLoaded() {
    await loadScript(PDFJS_URL);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    await loadScript(PAGEFLIP_URL);
  }

  function createBookModalIfMissing() {
    if (document.getElementById('tnhBookModal')) return;

    const modalHTML = `
      <div id="tnhBookModal" class="tnh-book-overlay" style="display:none;">
        <div class="tnh-book-shell">
          <!-- Royal Minimal Toolbar -->
          <div class="tnh-book-toolbar">
            <div class="tnh-book-title-wrap">
              <button type="button" id="tnhTocBtn" class="tnh-b-btn" title="విషయ సూచిక (Table of Contents)">☰</button>
              <span id="tnhBookTitle" class="tnh-book-title">Book Reader</span>
            </div>

            <div class="tnh-book-controls">
              <!-- Page Navigation -->
              <button type="button" id="tnhBookPrev" class="tnh-b-btn" title="మునుపటి పేజీ">‹</button>
              <div class="tnh-b-pagejump">
                <input type="number" id="tnhBookPageInput" min="1" value="1" />
                <span>/ <strong id="tnhBookTotal">0</strong></span>
              </div>
              <button type="button" id="tnhBookNext" class="tnh-b-btn" title="తరువాతి పేజీ">›</button>

              <span class="tnh-b-divider"></span>

              <!-- Zoom Controls -->
              <button type="button" id="tnhBookZoomOut" class="tnh-b-btn" title="Zoom Out">−</button>
              <span id="tnhBookZoomLabel" class="tnh-b-zoom-label" title="Reset Zoom">100%</span>
              <button type="button" id="tnhBookZoomIn" class="tnh-b-btn" title="Zoom In">+</button>

              <span class="tnh-b-divider"></span>

              <!-- Bookmark Controls -->
              <button type="button" id="tnhBookmarkToggle" class="tnh-b-btn" title="ఈ పేజీని బుక్‌మార్క్ చేయండి">🔖</button>
              <button type="button" id="tnhBookmarkListBtn" class="tnh-b-btn" title="సేవ్ చేసిన బుక్‌మార్క్స్">📑</button>

              <span class="tnh-b-divider"></span>

              <!-- Fullscreen / Download / Close -->
              <button type="button" id="tnhBookFullscreen" class="tnh-b-btn" title="Fullscreen">⛶</button>
              <a id="tnhBookDownload" href="#" target="_blank" download class="tnh-b-btn tnh-b-dl" title="డౌన్‌లోడ్">⬇</a>
              <button type="button" id="tnhBookClose" class="tnh-b-btn tnh-b-close" title="మూసివేయండి">✕</button>
            </div>
          </div>

          <!-- Flipbook Stage -->
          <div class="tnh-book-stage" id="tnhBookStage">
            <div id="tnhBookLoader" class="tnh-book-loader">
              <div class="tnh-b-spinner"></div>
              <p>పుస్తకం తెరుస్తోంది...</p>
            </div>

            <!-- Table of Contents Side Drawer (Left) -->
            <div id="tnhTocPanel" class="tnh-bm-panel tnh-toc-panel" style="display:none;">
              <div class="tnh-bm-header">
                <strong>☰ విషయ సూచిక (Contents)</strong>
                <button type="button" id="tnhTocCloseBtn">✕</button>
              </div>
              <div id="tnhTocList" class="tnh-bm-list">
                <p class="tnh-bm-empty">లోడ్ అవుతోంది...</p>
              </div>
            </div>

            <!-- Bookmarks Side Drawer (Right) -->
            <div id="tnhBookmarkPanel" class="tnh-bm-panel" style="display:none;">
              <div class="tnh-bm-header">
                <strong>📑 బుక్‌మార్క్స్</strong>
                <button type="button" id="tnhBmCloseBtn">✕</button>
              </div>
              <div id="tnhBmList" class="tnh-bm-list"></div>
            </div>

            <button type="button" id="tnhSidePrev" class="tnh-side-arrow left" title="మునుపటి పేజీ">‹</button>
            <div id="tnhZoomWrap" class="tnh-zoom-wrap">
              <div id="tnhFlipBook" class="tnh-flipbook-container"></div>
            </div>
            <button type="button" id="tnhSideNext" class="tnh-side-arrow right" title="తరువాతి పేజీ">›</button>
          </div>

          <div class="tnh-book-hint">
            పేజీ మూలను లాగండి లేదా <strong>‹ ›</strong> నొక్కండి • <strong>☰</strong> విషయ సూచిక • <strong>🔖</strong> బుక్‌మార్క్
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Navigation events
    document.getElementById('tnhBookClose').addEventListener('click', closeBook);
    document.getElementById('tnhBookPrev').addEventListener('click', () => pageFlip?.flipPrev());
    document.getElementById('tnhBookNext').addEventListener('click', () => pageFlip?.flipNext());
    document.getElementById('tnhSidePrev').addEventListener('click', () => pageFlip?.flipPrev());
    document.getElementById('tnhSideNext').addEventListener('click', () => pageFlip?.flipNext());
    document.getElementById('tnhBookFullscreen').addEventListener('click', toggleFullscreen);

    // Zoom events
    document.getElementById('tnhBookZoomIn').addEventListener('click', () => applyZoom(zoomLevel + 0.2));
    document.getElementById('tnhBookZoomOut').addEventListener('click', () => applyZoom(zoomLevel - 0.2));
    document.getElementById('tnhBookZoomLabel').addEventListener('click', () => applyZoom(1.0));

    // Table of Contents events
    document.getElementById('tnhTocBtn').addEventListener('click', toggleTocPanel);
    document.getElementById('tnhTocCloseBtn').addEventListener('click', () => {
      document.getElementById('tnhTocPanel').style.display = 'none';
    });

    // Bookmark events
    document.getElementById('tnhBookmarkToggle').addEventListener('click', toggleCurrentBookmark);
    document.getElementById('tnhBookmarkListBtn').addEventListener('click', toggleBookmarkPanel);
    document.getElementById('tnhBmCloseBtn').addEventListener('click', () => {
      document.getElementById('tnhBookmarkPanel').style.display = 'none';
    });

    // Page jump
    document.getElementById('tnhBookPageInput').addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      if (!pageFlip || isNaN(val)) return;
      const targetIdx = Math.min(Math.max(1, val), totalPages) - 1;
      pageFlip.flip(targetIdx);
    });

    document.getElementById('tnhBookModal').addEventListener('click', (e) => {
      if (e.target.id === 'tnhBookModal') closeBook();
    });

    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('tnhBookModal');
      if (!modal || modal.style.display === 'none') return;
      if (e.key === 'Escape') closeBook();
      if (e.key === 'ArrowLeft') pageFlip?.flipPrev();
      if (e.key === 'ArrowRight') pageFlip?.flipNext();
      if (e.key === '+' || e.key === '=') applyZoom(zoomLevel + 0.2);
      if (e.key === '-') applyZoom(zoomLevel - 0.2);
    });
  }

  function applyZoom(newZoom) {
    zoomLevel = Math.min(2.2, Math.max(0.8, +newZoom.toFixed(2)));
    const wrap = document.getElementById('tnhZoomWrap');
    const stage = document.getElementById('tnhBookStage');
    const label = document.getElementById('tnhBookZoomLabel');
    if (wrap) {
      wrap.style.transform = `scale(${zoomLevel})`;
      wrap.style.transformOrigin = zoomLevel > 1 ? 'top center' : 'center center';
    }
    if (stage) {
      stage.style.overflow = zoomLevel > 1 ? 'auto' : 'hidden';
      stage.style.alignItems = zoomLevel > 1 ? 'flex-start' : 'center';
    }
    if (label) label.innerText = `${Math.round(zoomLevel * 100)}%`;
  }

  // ---- Table of Contents Functions ----
  function toggleTocPanel() {
    const panel = document.getElementById('tnhTocPanel');
    const bmPanel = document.getElementById('tnhBookmarkPanel');
    if (!panel) return;
    if (bmPanel) bmPanel.style.display = 'none';
    const isOpening = panel.style.display === 'none';
    panel.style.display = isOpening ? 'flex' : 'none';
    if (isOpening) loadTableOfContents();
  }

  async function loadTableOfContents() {
    const listEl = document.getElementById('tnhTocList');
    if (!listEl || !pdfDoc) return;
    listEl.innerHTML = `<p class="tnh-bm-empty">విషయ సూచిక లోడ్ అవుతోంది...</p>`;

    try {
      const outline = await pdfDoc.getOutline();
      if (!outline || outline.length === 0) {
        listEl.innerHTML = `<p class="tnh-bm-empty">ఈ PDF లో అంతర్గత విషయ సూచిక (Table of Contents) లేదు.<br>పైన ఉన్న పేజీ నంబర్ బాక్స్‌లో నేరుగా పేజీ నంబర్ ఎంటర్ చేసి వెళ్లవచ్చు.</p>`;
        return;
      }

      listEl.innerHTML = '';

      async function renderOutlineItems(items, level = 0) {
        for (const item of items) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tnh-bm-go';
          btn.style.paddingLeft = `${10 + level * 14}px`;
          btn.style.fontSize = level === 0 ? '13px' : '12px';
          btn.innerText = item.title || 'Section';

          btn.addEventListener('click', async () => {
            try {
              let dest = item.dest;
              if (typeof dest === 'string') {
                dest = await pdfDoc.getDestination(dest);
              }
              if (Array.isArray(dest) && dest[0]) {
                const pageIndex = await pdfDoc.getPageIndex(dest[0]);
                pageFlip?.flip(pageIndex);
                document.getElementById('tnhTocPanel').style.display = 'none';
              }
            } catch (err) {
              console.warn('TOC jump error:', err);
            }
          });

          listEl.appendChild(btn);

          if (item.items && item.items.length > 0) {
            await renderOutlineItems(item.items, level + 1);
          }
        }
      }

      await renderOutlineItems(outline, 0);
    } catch (e) {
      listEl.innerHTML = `<p class="tnh-bm-empty">విషయ సూచికను లోడ్ చేయడంలో సమస్య వచ్చింది.</p>`;
    }
  }

  // ---- Bookmarks Functions ----
  function updateBookmarkIcon() {
    const btn = document.getElementById('tnhBookmarkToggle');
    if (!btn || !currentPdfUrl) return;
    const all = getBookmarks();
    const list = all[currentPdfUrl] || [];
    const exists = list.includes(currentPage);
    btn.classList.toggle('active-bm', exists);
    btn.title = exists ? 'బుక్‌మార్క్ తీసివేయండి' : 'ఈ పేజీని బుక్‌మార్క్ చేయండి';
  }

  function toggleCurrentBookmark() {
    if (!currentPdfUrl) return;
    const all = getBookmarks();
    let list = all[currentPdfUrl] || [];
    if (list.includes(currentPage)) {
      list = list.filter(p => p !== currentPage);
      if (typeof showToast === 'function') showToast(`పేజీ ${currentPage} బుక్‌మార్క్ తీసివేయబడింది`, 'info');
    } else {
      list.push(currentPage);
      list.sort((a, b) => a - b);
      if (typeof showToast === 'function') showToast(`పేజీ ${currentPage} బుక్‌మార్క్ సేవ్ అయింది!`, 'success');
    }
    all[currentPdfUrl] = list;
    saveBookmarks(all);
    updateBookmarkIcon();
    renderBookmarkList();
  }

  function toggleBookmarkPanel() {
    const panel = document.getElementById('tnhBookmarkPanel');
    const tocPanel = document.getElementById('tnhTocPanel');
    if (!panel) return;
    if (tocPanel) tocPanel.style.display = 'none';
    const open = panel.style.display === 'none';
    panel.style.display = open ? 'flex' : 'none';
    if (open) renderBookmarkList();
  }

  function renderBookmarkList() {
    const listEl = document.getElementById('tnhBmList');
    if (!listEl) return;
    const all = getBookmarks();
    const list = all[currentPdfUrl] || [];
    if (!list.length) {
      listEl.innerHTML = `<p class="tnh-bm-empty">ఇంకా బుక్‌మార్క్స్ లేవు.<br>🔖 బటన్ నొక్కి పేజీని సేవ్ చేయండి.</p>`;
      return;
    }
    listEl.innerHTML = list.map(p => `
      <div class="tnh-bm-item">
        <button type="button" class="tnh-bm-go" data-page="${p}">📄 పేజీ ${p}</button>
        <button type="button" class="tnh-bm-del" data-del="${p}" title="Delete">🗑</button>
      </div>
    `).join('');

    listEl.querySelectorAll('.tnh-bm-go').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page, 10);
        pageFlip?.flip(p - 1);
        document.getElementById('tnhBookmarkPanel').style.display = 'none';
      });
    });

    listEl.querySelectorAll('.tnh-bm-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.del, 10);
        const allB = getBookmarks();
        allB[currentPdfUrl] = (allB[currentPdfUrl] || []).filter(x => x !== p);
        saveBookmarks(allB);
        updateBookmarkIcon();
        renderBookmarkList();
      });
    });
  }

  function closeBook() {
    const modal = document.getElementById('tnhBookModal');
    if (modal) modal.style.display = 'none';
    document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen?.();
    if (pageFlip) {
      pageFlip.destroy();
      pageFlip = null;
    }
    const container = document.getElementById('tnhFlipBook');
    if (container) container.innerHTML = '';
    const bmPanel = document.getElementById('tnhBookmarkPanel');
    if (bmPanel) bmPanel.style.display = 'none';
    const tocPanel = document.getElementById('tnhTocPanel');
    if (tocPanel) tocPanel.style.display = 'none';
    renderedPages.clear();
    renderQueue.clear();
    applyZoom(1.0);
  }

  function toggleFullscreen() {
    const shell = document.querySelector('.tnh-book-shell');
    if (!document.fullscreenElement) shell.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  function queuePagesAround(pageIndex) {
    const start = Math.max(1, pageIndex - 1);
    const end = Math.min(totalPages, pageIndex + 4);
    for (let p = start; p <= end; p++) {
      if (!renderedPages.has(p)) renderQueue.add(p);
    }
    processRenderQueue();
  }

  async function processRenderQueue() {
    if (isRendering || renderQueue.size === 0 || !pdfDoc) return;
    isRendering = true;

    const pNum = renderQueue.values().next().value;
    renderQueue.delete(pNum);

    try {
      const canvas = document.getElementById(`tnh-page-canvas-${pNum}`);
      if (canvas && !renderedPages.has(pNum)) {
        const page = await pdfDoc.getPage(pNum);
        const vp1 = page.getViewport({ scale: 1 });
        const targetScale = (baseWidth / vp1.width) * (window.devicePixelRatio > 1 ? 1.6 : 1.3);
        const viewport = page.getViewport({ scale: targetScale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        renderedPages.add(pNum);
        const ph = document.getElementById(`tnh-page-ph-${pNum}`);
        if (ph) ph.style.display = 'none';
      }
    } catch (e) {
      console.warn('Page render skipped:', pNum, e);
    }

    isRendering = false;
    if (renderQueue.size > 0) processRenderQueue();
  }

  window.openModernPdf = async function (url, title = 'Book') {
    createBookModalIfMissing();

    if (pageFlip) {
      pageFlip.destroy();
      pageFlip = null;
    }
    renderedPages.clear();
    renderQueue.clear();
    currentPdfUrl = url;
    applyZoom(1.0);

    const savedPage = Math.max(1, parseInt(getProgress()[url] || 1, 10));
    currentPage = savedPage;

    const modal = document.getElementById('tnhBookModal');
    const loader = document.getElementById('tnhBookLoader');
    const container = document.getElementById('tnhFlipBook');

    document.getElementById('tnhBookTitle').innerText = title;
    document.getElementById('tnhBookDownload').href = url;
    document.getElementById('tnhBookPageInput').value = savedPage;
    document.getElementById('tnhBookmarkPanel').style.display = 'none';
    document.getElementById('tnhTocPanel').style.display = 'none';
    loader.style.display = 'flex';
    loader.innerHTML = `<div class="tnh-b-spinner"></div><p>పుస్తకం తెరుస్తోంది...</p>`;
    container.innerHTML = '';
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    try {
      await ensureLibsLoaded();
      pdfDoc = await window.pdfjsLib.getDocument(url).promise;
      totalPages = pdfDoc.numPages;

      if (savedPage > totalPages) currentPage = 1;
      document.getElementById('tnhBookTotal').innerText = totalPages;
      document.getElementById('tnhBookPageInput').max = totalPages;
      document.getElementById('tnhBookPageInput').value = currentPage;

      const firstPage = await pdfDoc.getPage(1);
      const vp = firstPage.getViewport({ scale: 1 });
      const ratio = vp.height / vp.width;
      const isMobile = window.innerWidth < 768;

      const stage = document.getElementById('tnhBookStage');
      const availH = Math.max(360, stage.clientHeight - 28);
      const availW = isMobile ? stage.clientWidth - 20 : (stage.clientWidth - 100) / 2;

      baseHeight = Math.min(availH, 680);
      baseWidth = Math.round(baseHeight / ratio);
      if (baseWidth > availW) {
        baseWidth = Math.round(availW);
        baseHeight = Math.round(baseWidth * ratio);
      }

      const frag = document.createDocumentFragment();
      for (let i = 1; i <= totalPages; i++) {
        const div = document.createElement('div');
        div.className = 'tnh-book-page';
        if (i === 1 || i === totalPages) div.dataset.density = 'soft';
        div.innerHTML = `
          <div id="tnh-page-ph-${i}" class="tnh-page-ph">పేజీ ${i}...</div>
          <canvas id="tnh-page-canvas-${i}" class="tnh-page-canvas"></canvas>
          <span class="tnh-page-num">${i}</span>
        `;
        frag.appendChild(div);
      }
      container.appendChild(frag);

      pageFlip = new window.St.PageFlip(container, {
        width: baseWidth,
        height: baseHeight,
        size: 'fixed',
        minWidth: 260,
        maxWidth: 650,
        minHeight: 360,
        maxHeight: 820,
        drawShadow: true,
        flippingTime: 650,
        usePortrait: isMobile,
        maxShadowOpacity: 0.45,
        showCover: false,
        mobileScrollSupport: true,
        startPage: currentPage - 1
      });

      pageFlip.loadFromHTML(container.querySelectorAll('.tnh-book-page'));

      pageFlip.on('flip', (e) => {
        currentPage = e.data + 1;
        document.getElementById('tnhBookPageInput').value = currentPage;
        saveProgress(currentPdfUrl, currentPage);
        updateBookmarkIcon();
        queuePagesAround(currentPage);
      });

      updateBookmarkIcon();
      loader.style.display = 'none';
      queuePagesAround(currentPage);
      if (currentPage > 1 && typeof showToast === 'function') {
        showToast(`పేజీ ${currentPage} నుండి కొనసాగుతోంది`, 'info');
      }
    } catch (err) {
      console.error('Flipbook load error:', err);
      loader.innerHTML = `<p style="color:#f87171;">పుస్తకం లోడ్ కాలేదు. <a href="${url}" target="_blank" style="color:#60a5fa; text-decoration:underline;">ఇక్కడ క్లిక్ చేసి ఓపెన్ చేయండి</a></p>`;
    }
  };
})();