// =============================================
// Truth Never Hides - Modern Custom PDF Reader (PDF.js)
// =============================================

(function () {
  // 1. Dynamically load PDF.js from CDN
  const PDFJS_VERSION = '3.11.174';
  const PDFJS_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
  const PDFJS_WORKER = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;

  let pdfDoc = null;
  let pageNum = 1;
  let pageRendering = false;
  let pageNumPending = null;
  let scale = window.innerWidth < 768 ? 1.0 : 1.35;
  let currentPdfUrl = '';

  function ensurePdfJsLoaded(callback) {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      callback();
      return;
    }
    const script = document.createElement('script');
    script.src = PDFJS_URL;
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      callback();
    };
    document.head.appendChild(script);
  }

  // 2. Inject Modal HTML once
  function createModalIfMissing() {
    if (document.getElementById('tnhPdfModal')) return;

    const modalHTML = `
      <div id="tnhPdfModal" class="tnh-pdf-overlay" style="display:none;">
        <div class="tnh-pdf-shell">
          <!-- Modern Toolbar -->
          <div class="tnh-pdf-toolbar">
            <div class="tnh-pdf-title-wrap">
              <span class="tnh-pdf-icon">📄</span>
              <span id="tnhPdfTitle" class="tnh-pdf-title">Document</span>
            </div>

            <div class="tnh-pdf-controls">
              <button type="button" id="tnhPrevPage" class="tnh-btn" title="మునుపటి పేజీ">‹</button>
              <div class="tnh-page-jump">
                <input type="number" id="tnhPageInput" min="1" value="1" />
                <span>/ <strong id="tnhPageCount">0</strong></span>
              </div>
              <button type="button" id="tnhNextPage" class="tnh-btn" title="తరువాతి పేజీ">›</button>

              <span class="tnh-divider"></span>

              <button type="button" id="tnhZoomOut" class="tnh-btn" title="Zoom Out">−</button>
              <span id="tnhZoomLabel" class="tnh-zoom-label">100%</span>
              <button type="button" id="tnhZoomIn" class="tnh-btn" title="Zoom In">+</button>

              <span class="tnh-divider"></span>

              <button type="button" id="tnhFullscreen" class="tnh-btn" title="Fullscreen">⛶</button>
              <a id="tnhDownloadBtn" href="#" target="_blank" download class="tnh-btn tnh-download" title="డౌన్‌లోడ్">⬇</a>
              <button type="button" id="tnhClosePdf" class="tnh-btn tnh-close" title="మూసివేయండి">✕</button>
            </div>
          </div>

          <!-- Canvas Reading Area -->
          <div id="tnhPdfBody" class="tnh-pdf-body">
            <div id="tnhPdfLoader" class="tnh-pdf-loader">
              <div class="tnh-spinner"></div>
              <p>PDF లోడ్ అవుతోంది...</p>
            </div>
            <canvas id="tnhPdfCanvas"></canvas>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Events
    document.getElementById('tnhClosePdf').addEventListener('click', closeTnhPdf);
    document.getElementById('tnhPrevPage').addEventListener('click', onPrevPage);
    document.getElementById('tnhNextPage').addEventListener('click', onNextPage);
    document.getElementById('tnhZoomIn').addEventListener('click', () => changeZoom(0.2));
    document.getElementById('tnhZoomOut').addEventListener('click', () => changeZoom(-0.2));
    document.getElementById('tnhFullscreen').addEventListener('click', toggleFullscreen);

    document.getElementById('tnhPageInput').addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      if (!pdfDoc || isNaN(val)) return;
      pageNum = Math.min(Math.max(1, val), pdfDoc.numPages);
      queueRenderPage(pageNum);
    });

    // Click outside to close
    document.getElementById('tnhPdfModal').addEventListener('click', (e) => {
      if (e.target.id === 'tnhPdfModal') closeTnhPdf();
    });

    // Keyboard shortcuts (Esc, Left, Right)
    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('tnhPdfModal');
      if (!modal || modal.style.display === 'none') return;
      if (e.key === 'Escape') closeTnhPdf();
      if (e.key === 'ArrowLeft') onPrevPage();
      if (e.key === 'ArrowRight') onNextPage();
    });
  }

  function renderPage(num) {
    pageRendering = true;
    const canvas = document.getElementById('tnhPdfCanvas');
    const ctx = canvas.getContext('2d');
    const loader = document.getElementById('tnhPdfLoader');

    pdfDoc.getPage(num).then((page) => {
      const viewport = page.getViewport({ scale });
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const renderTask = page.render({ canvasContext: ctx, viewport });
      renderTask.promise.then(() => {
        pageRendering = false;
        loader.style.display = 'none';
        canvas.style.display = 'block';
        document.getElementById('tnhPageInput').value = num;
        document.getElementById('tnhZoomLabel').innerText = `${Math.round(scale * 100)}%`;

        if (pageNumPending !== null) {
          renderPage(pageNumPending);
          pageNumPending = null;
        }
      });
    });
  }

  function queueRenderPage(num) {
    if (pageRendering) {
      pageNumPending = num;
    } else {
      renderPage(num);
    }
  }

  function onPrevPage() {
    if (!pdfDoc || pageNum <= 1) return;
    pageNum--;
    queueRenderPage(pageNum);
    document.getElementById('tnhPdfBody').scrollTop = 0;
  }

  function onNextPage() {
    if (!pdfDoc || pageNum >= pdfDoc.numPages) return;
    pageNum++;
    queueRenderPage(pageNum);
    document.getElementById('tnhPdfBody').scrollTop = 0;
  }

  function changeZoom(delta) {
    if (!pdfDoc) return;
    scale = Math.min(3.0, Math.max(0.6, +(scale + delta).toFixed(2)));
    queueRenderPage(pageNum);
  }

  function toggleFullscreen() {
    const shell = document.querySelector('.tnh-pdf-shell');
    if (!document.fullscreenElement) {
      shell.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  function closeTnhPdf() {
    const modal = document.getElementById('tnhPdfModal');
    if (modal) modal.style.display = 'none';
    document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen?.();
  }

  // 3. Global function to open the PDF reader
  window.openModernPdf = function (url, title = 'Document') {
    createModalIfMissing();
    currentPdfUrl = url;
    pageNum = 1;
    pdfDoc = null;

    const modal = document.getElementById('tnhPdfModal');
    const loader = document.getElementById('tnhPdfLoader');
    const canvas = document.getElementById('tnhPdfCanvas');

    document.getElementById('tnhPdfTitle').innerText = title;
    document.getElementById('tnhDownloadBtn').href = url;
    loader.style.display = 'flex';
    canvas.style.display = 'none';
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    ensurePdfJsLoaded(() => {
      window.pdfjsLib.getDocument(url).promise.then((pdf) => {
        pdfDoc = pdf;
        document.getElementById('tnhPageCount').innerText = pdfDoc.numPages;
        document.getElementById('tnhPageInput').max = pdfDoc.numPages;
        renderPage(pageNum);
      }).catch((err) => {
        console.error('PDF load error:', err);
        loader.innerHTML = `<p style="color:#f87171;">PDF లోడ్ కాలేదు. <a href="${url}" target="_blank" style="color:#60a5fa; text-decoration:underline;">ఇక్కడ క్లిక్ చేసి ఓపెన్ చేయండి</a></p>`;
      });
    });
  };
})();