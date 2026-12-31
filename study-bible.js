// =============================================
// Truth Never Hides - Study Bible Reader Logic
// =============================================

const BIBLE_BOOKS = [
  { id: 'james', name: 'యాకోబు పత్రిక (James)' }
  // తర్వాత కొత్త పుస్తకాలు యాడ్ చేసినప్పుడు ఇక్కడ ఆ లైన్ యాడ్ చేయండి:
  // { id: 'john', name: 'యోహాను సువార్త (John)' }
];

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

  // Populate Books dropdown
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

  // Font Size A- / A+
  const btnDec = document.getElementById('fontDecBtn');
  const btnInc = document.getElementById('fontIncBtn');
  if (btnDec) btnDec.addEventListener('click', () => changeFontSize(-1));
  if (btnInc) btnInc.addEventListener('click', () => changeFontSize(1));

  // Prev / Next Chapter buttons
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

  // Supabase నుండి ఈ అధ్యాయానికి సంబంధించిన మీ కామెంటరీలను తెచ్చుకుంటుంది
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
        (chapterCommentaries[String(item.v)]?.commentary || '').toLowerCase().includes(q)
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

    return `
      <div class="verse-card">
        <div class="verse-row">
          <span class="verse-num">${currentChapter}:${item.v}</span>
          <p class="verse-text" style="font-size: ${verseFontSize}px;">${item.t}</p>
        </div>
        <div class="verse-actions">
          ${comm ? `<button type="button" class="comm-btn" onclick="toggleVerseCommentary('${commId}', this)">📖 వివరణ (Commentary)</button>` : ''}
          <button type="button" class="share-mini-btn" onclick="shareVerseWhatsApp('${currentBookData.title}', '${currentChapter}', '${item.v}', '${safeText}')">📲 షేర్</button>
        </div>
        ${comm ? `
          <div id="${commId}" class="comm-box" style="display: none;">
            <div class="comm-body">${comm.commentary}</div>
            ${comm.greek_hebrew ? `<div class="comm-meta"><strong>గ్రీకు / హీబ్రూ:</strong> ${comm.greek_hebrew}</div>` : ''}
            ${comm.cross_refs ? `<div class="comm-meta"><strong>క్రాస్ రిఫరెన్సులు:</strong> ${comm.cross_refs}</div>` : ''}
          </div>
        ` : ''}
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