// =============================================
// Truth Never Hides - Study Bible Reader Logic
// =============================================

// const BIBLE_BOOKS = [
//   { id: 'james', name: 'యాకోబు పత్రిక (James)' }
//   // తర్వాత కొత్త పుస్తకాలు యాడ్ చేసినప్పుడు ఇక్కడ ఆ లైన్ యాడ్ చేయండి:
//   // { id: 'john', name: 'యోహాను సువార్త (John)' }
// ];

const BIBLE_BOOKS = (typeof ALL_BIBLE_BOOKS !== 'undefined')
  ? ALL_BIBLE_BOOKS.filter(b => b.available)
  : [{ id: 'james', name: 'యాకోబు పత్రిక (James)' }];

let currentBookData = null;
let currentBookId = 'james';
let currentChapter = '1';
let chapterCommentaries = {}; // { "verseNumber": rowObject }
let verseFontSize = parseInt(localStorage.getItem('bibleFontSize') || '17', 10);

const bookSelect = document.getElementById('bookSelect');
const chapterSelect = document.getElementById('chapterSelect');
const searchBox = document.getElementById('bibleSearch');
const readerContainer = document.getElementById('bibleReader');
const chapterTitleEl = document.getElementById('chapterTitle');

function initStudyBible() {
  if (!bookSelect || !chapterSelect || !readerContainer) return;

  bookSelect.innerHTML = BIBLE_BOOKS
    .map(b => `<option value="${b.id}">${b.name}</option>`)
    .join('');

  bookSelect.addEventListener('change', () => {
    currentBookId = bookSelect.value;
    loadBook(currentBookId);
  });

  chapterSelect.addEventListener('change', () => {
    currentChapter = chapterSelect.value;
    loadChapterAndCommentary();
  });

  if (searchBox) {
    searchBox.addEventListener('input', renderVerses);
  }

  const btnDec = document.getElementById('fontDecBtn');
  const btnInc = document.getElementById('fontIncBtn');
  if (btnDec) btnDec.addEventListener('click', () => changeFontSize(-1));
  if (btnInc) btnInc.addEventListener('click', () => changeFontSize(1));

  const prevBtn = document.getElementById('prevChapterBtn');
  const nextBtn = document.getElementById('nextChapterBtn');
  if (prevBtn) prevBtn.addEventListener('click', () => navigateChapter(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => navigateChapter(1));

  loadBook(currentBookId);
}

function changeFontSize(delta) {
  verseFontSize = Math.min(26, Math.max(13, verseFontSize + delta));
  localStorage.setItem('bibleFontSize', verseFontSize);
  document.querySelectorAll('.verse-text').forEach(el => {
    el.style.fontSize = `${verseFontSize}px`;
  });
}

async function loadBook(bookId) {
  readerContainer.innerHTML = '<p>బైబిల్ పుస్తకం లోడ్ అవుతోంది...</p>';
  try {
    const res = await fetch(`bible/${bookId}.json`);
    if (!res.ok) throw new Error('Book JSON not found');
    currentBookData = await res.json();

    const chapters = Object.keys(currentBookData.chapters || {}).sort((a, b) => Number(a) - Number(b));
    chapterSelect.innerHTML = chapters
      .map(ch => `<option value="${ch}">అధ్యాయం ${ch}</option>`)
      .join('');

    currentChapter = chapters[0] || '1';
    chapterSelect.value = currentChapter;
    await loadChapterAndCommentary();
  } catch (err) {
    console.error('Error loading Bible book:', err);
    readerContainer.innerHTML = '<p>ఈ పుస్తకం ఫైల్ ఇంకా యాడ్ చేయలేదు.</p>';
  }
}

async function loadChapterAndCommentary() {
  chapterCommentaries = {};
  if (chapterTitleEl && currentBookData) {
    chapterTitleEl.innerText = `${currentBookData.title} — అధ్యాయం ${currentChapter}`;
  }

  if (typeof supabaseClient !== 'undefined') {
    const { data, error } = await supabaseClient
      .from('bible_commentary')
      .select('*')
      .eq('book', currentBookId)
      .eq('chapter', Number(currentChapter));

    if (!error && data) {
      data.forEach(row => {
        chapterCommentaries[String(row.verse)] = row;
      });
    } else if (error) {
      console.error('Commentary load error:', error);
    }
  }

  renderVerses();
}

function toggleVerseCommentary(id, btn) {
  const box = document.getElementById(id);
  if (!box) return;
  if (box.style.display === 'none' || !box.style.display) {
    box.style.display = 'block';
    btn.innerText = '🔼 వివరణ దాచండి';
  } else {
    box.style.display = 'none';
    btn.innerText = '📖 వివరణ (Commentary)';
  }
}

function switchCommTab(btn, panelId) {
  const box = btn.closest('.comm-box');
  if (!box) return;
  box.querySelectorAll('.comm-tab-btn').forEach(b => b.classList.remove('active'));
  box.querySelectorAll('.comm-tab-panel').forEach(p => { p.style.display = 'none'; });
  btn.classList.add('active');
  const target = document.getElementById(panelId);
  if (target) target.style.display = 'block';
}

function formatCommText(text) {
  if (!text) return '';
  return text.trim().replace(/\n+/g, '<br><br>');
}

function shareVerseWhatsApp(bookTitle, chapter, verse, text) {
  const msg = `✝️ *${bookTitle} ${chapter}:${verse}*\n"${text}"\n\n— Truth Never Hides\nhttps://truthneverhides.netlify.app/study-bible.html`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
}

function renderVerses() {
  if (!currentBookData) return;
  const verses = currentBookData.chapters[currentChapter] || [];
  const q = (searchBox?.value || '').trim().toLowerCase();

  const filtered = q
    ? verses.filter(item =>
        String(item.v).includes(q) ||
        (item.t || '').toLowerCase().includes(q) ||
        (chapterCommentaries[String(item.v)]?.commentary || '').toLowerCase().includes(q) ||
        (chapterCommentaries[String(item.v)]?.scholars_commentary || '').toLowerCase().includes(q) ||
        (chapterCommentaries[String(item.v)]?.cross_refs || '').toLowerCase().includes(q)
      )
    : verses;

  if (!filtered.length) {
    readerContainer.innerHTML = '<p>వచనాలు కనిపించలేదు.</p>';
    return;
  }

  readerContainer.innerHTML = filtered.map(item => {
    const comm = chapterCommentaries[String(item.v)];
    const commId = `comm-${currentBookId}-${currentChapter}-${item.v}`;
    const safeText = (item.t || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');

    const hasMy = !!(comm && (comm.commentary || comm.greek_hebrew));
    const hasScholars = !!(comm && comm.scholars_commentary);
    const hasRefs = !!(comm && comm.cross_refs);
    const hasAny = hasMy || hasScholars || hasRefs;

    const pMyId = `${commId}-my`;
    const pSchId = `${commId}-sch`;
    const pRefId = `${commId}-ref`;

    return `
      <div class="verse-card">
        <div class="verse-row">
          <span class="verse-num">${currentChapter}:${item.v}</span>
          <p class="verse-text" style="font-size: ${verseFontSize}px;">${item.t}</p>
        </div>
        <div class="verse-actions">
          ${hasAny ? `<button type="button" class="comm-btn" onclick="toggleVerseCommentary('${commId}', this)">📖 వివరణ (Commentary)</button>` : ''}
          <button type="button" class="share-mini-btn" style="display:inline-flex;align-items:center;gap:6px;" onclick="shareVerseWhatsApp('${currentBookData.title}', '${currentChapter}', '${item.v}', '${safeText}')">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.17-1.56-1.17-2.98 0-1.42.74-2.11 1-2.4.26-.29.58-.36.77-.36.19 0 .38 0 .55.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z"/>
            </svg>
            షేర్
          </button>
        </div>
        ${hasAny ? `<div id="${commId}" class="comm-box" style="display:none;white-space:normal;padding:12px 16px;margin-top:8px;">
          <div class="comm-tabs" style="margin-bottom:10px;padding-bottom:8px;">
            ${hasMy ? `<button type="button" class="comm-tab-btn active" onclick="switchCommTab(this, '${pMyId}')">✍️ నా వివరణ</button>` : ''}
            ${hasScholars ? `<button type="button" class="comm-tab-btn ${!hasMy ? 'active' : ''}" onclick="switchCommTab(this, '${pSchId}')">📚 భక్తుల వ్యాఖ్యానం</button>` : ''}
            ${hasRefs ? `<button type="button" class="comm-tab-btn ${!hasMy && !hasScholars ? 'active' : ''}" onclick="switchCommTab(this, '${pRefId}')">🔗 క్రాస్ రిఫరెన్సులు</button>` : ''}
          </div>
          ${hasMy ? `<div id="${pMyId}" class="comm-tab-panel" style="display:block;white-space:normal;margin:0;padding:0;line-height:1.65;"><div class="comm-body" style="white-space:normal;margin:0;padding:0;">${formatCommText(comm.commentary)}</div>${comm.greek_hebrew ? `<div class="comm-meta" style="margin-top:10px;"><strong>గ్రీకు / హీబ్రూ:</strong> ${comm.greek_hebrew}</div>` : ''}</div>` : ''}
          ${hasScholars ? `<div id="${pSchId}" class="comm-tab-panel" style="display:${!hasMy ? 'block' : 'none'};white-space:normal;margin:0;padding:0;line-height:1.65;"><div class="comm-body" style="white-space:normal;margin:0;padding:0;">${formatCommText(comm.scholars_commentary)}</div></div>` : ''}
          ${hasRefs ? `<div id="${pRefId}" class="comm-tab-panel" style="display:${!hasMy && !hasScholars ? 'block' : 'none'};white-space:normal;margin:0;padding:0;line-height:1.65;"><div class="comm-body" style="white-space:normal;margin:0;padding:0;">${formatCommText(comm.cross_refs)}</div></div>` : ''}
        </div>` : ''}
      </div>
    `;
  }).join('');
}

function navigateChapter(dir) {
  if (!currentBookData) return;
  const chapters = Object.keys(currentBookData.chapters || {}).sort((a, b) => Number(a) - Number(b));
  const idx = chapters.indexOf(currentChapter);
  const nextIdx = idx + dir;
  if (nextIdx >= 0 && nextIdx < chapters.length) {
    currentChapter = chapters[nextIdx];
    chapterSelect.value = currentChapter;
    loadChapterAndCommentary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

initStudyBible();

// Link Top Prev/Next Chapter buttons to existing Bottom buttons
const prevTop = document.getElementById('prevChapterTop');
const nextTop = document.getElementById('nextChapterTop');
const prevBottom = document.getElementById('prevChapterBtn') || document.querySelector('[onclick*="prevChapter"]');
const nextBottom = document.getElementById('nextChapterBtn') || document.querySelector('[onclick*="nextChapter"]');

if (prevTop && prevBottom) {
  prevTop.addEventListener('click', () => {
    prevBottom.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

if (nextTop && nextBottom) {
  nextTop.addEventListener('click', () => {
    nextBottom.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}