// =============================================
// Truth Never Hides - Real Book Flip PDF Reader (PDF.js + StPageFlip)
// =============================================

(function () {
  const PDFJS_VERSION = '3.11.174';
  const PDFJS_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
  const PDFJS_WORKER = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
  const PAGEFLIP_URL = 'https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.min.js';

  let pdfDoc = null;
  let pageFlip = null;
  let totalPages = 0;
  let renderedPages = new Set();
  let renderQueue = new Set();
  let isRendering = false;
  let baseWidth = 420;
  let baseHeight = 594;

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
              <span>📖</span>
              <span id="tnhBookTitle" class="tnh-book-title">Book Reader</span>
            </div>

            <div class="tnh-book-controls">
              <button type="button" id="tnhBookPrev" class="tnh-b-btn" title="మునుపటి పేజీ">‹</button>
              <div class="tnh-b-pagejump">
                <input type="number" id="tnhBookPageInput" min="1" value="1" />
                <span>/ <strong id="tnhBookTotal">0</strong></span>
              </div>
              <button type="button" id="tnhBookNext" class="tnh-b-btn" title="తరువాతి పేజీ">›</button>

              <span class="tnh-b-divider"></span>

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

            <button type="button" id="tnhSidePrev" class="tnh-side-arrow left" title="మునుపటి పేజీ">‹</button>
            <div id="tnhFlipBook" class="tnh-flipbook-container"></div>
            <button type="button" id="tnhSideNext" class="tnh-side-arrow right" title="తరువాతి పేజీ">›</button>
          </div>

          <div class="tnh-book-hint">
            పేజీ మూలను లాగండి లేదా <strong>‹ ›</strong> / Arrow keys నొక్కి చదవండి
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    document.getElementById('tnhBookClose').addEventListener('click', closeBook);
    document.getElementById('tnhBookPrev').addEventListener('click', () => pageFlip?.flipPrev());
    document.getElementById('tnhBookNext').addEventListener('click', () => pageFlip?.flipNext());
    document.getElementById('tnhSidePrev').addEventListener('click', () => pageFlip?.flipPrev());
    document.getElementById('tnhSideNext').addEventListener('click', () => pageFlip?.flipNext());
    document.getElementById('tnhBookFullscreen').addEventListener('click', toggleFullscreen);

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
    renderedPages.clear();
    renderQueue.clear();
  }

  function toggleFullscreen() {
    const shell = document.querySelector('.tnh-book-shell');
    if (!document.fullscreenElement) shell.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  // Lazy queue renderer so 300+ page PDFs open fast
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
        // Crisp retina scale
        const targetScale = (baseWidth / vp1.width) * (window.devicePixelRatio > 1 ? 1.5 : 1.25);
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

    // Reset if previously open
    if (pageFlip) {
      pageFlip.destroy();
      pageFlip = null;
    }
    renderedPages.clear();
    renderQueue.clear();

    const modal = document.getElementById('tnhBookModal');
    const loader = document.getElementById('tnhBookLoader');
    const container = document.getElementById('tnhFlipBook');

    document.getElementById('tnhBookTitle').innerText = title;
    document.getElementById('tnhBookDownload').href = url;
    document.getElementById('tnhBookPageInput').value = 1;
    loader.style.display = 'flex';
    loader.innerHTML = `<div class="tnh-b-spinner"></div><p>పుస్తకం తెరుస్తోంది...</p>`;
    container.innerHTML = '';
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    try {
      await ensureLibsLoaded();
      pdfDoc = await window.pdfjsLib.getDocument(url).promise;
      totalPages = pdfDoc.numPages;

      document.getElementById('tnhBookTotal').innerText = totalPages;
      document.getElementById('tnhBookPageInput').max = totalPages;

      // Calculate ideal page size from first page aspect ratio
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

      // Build lightweight page shells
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
        mobileScrollSupport: true
      });

      pageFlip.loadFromHTML(container.querySelectorAll('.tnh-book-page'));

      pageFlip.on('flip', (e) => {
        const current = e.data + 1;
        document.getElementById('tnhBookPageInput').value = current;
        queuePagesAround(current);
      });

      loader.style.display = 'none';
      // Render first few pages immediately
      queuePagesAround(1);
    } catch (err) {
      console.error('Flipbook load error:', err);
      loader.innerHTML = `<p style="color:#f87171;">పుస్తకం లోడ్ కాలేదు. <a href="${url}" target="_blank" style="color:#60a5fa; text-decoration:underline;">ఇక్కడ క్లిక్ చేసి ఓపెన్ చేయండి</a></p>`;
    }
  };
})();