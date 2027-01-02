// =============================================
// 1. Dark Mode (యూజర్ ఎంచుకున్న మోడ్‌ను గుర్తుపెట్టుకుంటుంది)
// =============================================
const darkBtn = document.getElementById('darkModeBtn');
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark-mode');
  if (darkBtn) darkBtn.innerText = '☀️';
}
if (darkBtn) {
  darkBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    darkBtn.innerText = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });
}

// =============================================
// 2. Daily Bible Verse
// =============================================
const dailyVerses = [
  { text: "సత్యమును గ్రహించెదరు; అప్పుడు సత్యము మిమ్మును స్వతంత్రులనుగా చేయును.", ref: "యోహాను 8:32" },
  { text: "యెహోవా నా కాపరి; నాకు లేమి కలుగదు.", ref: "కీర్తనలు 23:1" },
  { text: "నన్ను బలపరచు వానియందే నేను సమస్తమును చేయగలను.", ref: "ఫిలిప్పీయులకు 4:13" },
  { text: "దేవుడు లోకమును ఎంతో ప్రేమించెను. కాగా ఆయన తన అద్వితీయ కుమారునిగా పుట్టిన వానియందు విశ్వాసముంచు ప్రతివాడును నశింపక నిత్యజీవము పొందునట్లు ఆయనను అనుగ్రహించెను.", ref: "యోహాను 3:16" },
  { text: "నీ మార్గమును యెహోవాకు అప్పగింపుము; నీవు ఆయనను నమ్ముకొనుము, ఆయన దాని నెరవేర్చును.", ref: "కీర్తనలు 37:5" },
  { text: "నీ వాక్యము నా పాదములకు దీపమును నా త్రోవకు వెలుగునై యున్నది.", ref: "కీర్తనలు 119:105" },
  { text: "దేవుని ప్రేమించువారికి, అనగా ఆయన సంకల్పము చొప్పున పిలువబడిన వారికి, మేలు కలుగుటకై సమస్తమును సమకూడి జరుగుచున్నవని యెరుగుదుము.", ref: "రోమీయులకు 8:28" }
];

function showDailyVerse() {
  const textEl = document.getElementById('verseText');
  const refEl = document.getElementById('verseRef');
  if (!textEl || !refEl) return;
  const verse = dailyVerses[new Date().getDate() % dailyVerses.length];
  textEl.innerText = `"${verse.text}"`;
  refEl.innerText = `— ${verse.ref}`;
}
showDailyVerse();

// =============================================
// 3. Helper Functions (Type Normalize, YouTube ID, WhatsApp, Lyrics Toggle)
// =============================================
function getItemType(item) {
  const raw = item.content_type || item.type || '';
  const t = raw.toString().toLowerCase().trim();
  if (t.startsWith('song') || t.includes('audio') || t.includes('mp3') || t.includes('music') || t.includes('పాట')) return 'song';
  if (t.startsWith('sermon') || t.includes('ప్రసంగ')) return 'sermon';
  if (t.startsWith('video') || t.includes('youtube') || t.includes('వీడియో')) return 'video';
  if (t.startsWith('commentary') || t.includes('study') || t.includes('bible') || t.includes('కామెంటరీ') || t.includes('స్టడీ')) return 'commentary';
  return t;
}

function getYouTubeId(url) {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function getWhatsAppShareLink(title, type) {
  // const siteUrl = "https://truthneverhides.netlify.app";
  const siteUrl = "https://hanokkasukurthi.github.io/truth-never-hides";
  const text = `✝️ *Truth Never Hides* లో ఈ ${type} చూడండి:\n*${title}*\n${siteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function toggleLyrics(id, btn) {
  const box = document.getElementById(id);
  if (!box) return;
  if (box.style.display === 'none' || !box.style.display) {
    box.style.display = 'block';
    btn.innerText = '🔼 లిరిక్స్ హైడ్ చేయండి';
  } else {
    box.style.display = 'none';
    btn.innerText = '📜 లిరిక్స్ చూడండి';
  }
}

function playYouTube(container, videoId) {
  container.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1" allowfullscreen allow="autoplay; encrypted-media" style="width:100%;height:190px;border:none;border-radius:8px;margin-top:10px;"></iframe>`;
}

// =============================================
// 4. కార్డ్ HTML తయారు చేసే ఫంక్షన్ (Songs + Sermons + Videos + Favorites + BG)
// =============================================
function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem('tnh_favorites') || '[]');
  } catch {
    return [];
  }
}

window.toggleFavorite = (id, btn) => {
  const favs = getFavorites();
  const strId = String(id);
  const idx = favs.indexOf(strId);
  if (idx > -1) {
    favs.splice(idx, 1);
    btn.innerText = '🤍';
    btn.title = 'ఇష్టమైన వాటిలో చేర్చండి';
    if (typeof showToast === 'function') showToast('Favorites నుండి తీసివేయబడింది', 'info');
  } else {
    favs.push(strId);
    btn.innerText = '❤️';
    btn.title = 'ఇష్టమైన వాటి నుండి తీసివేయండి';
    if (typeof showToast === 'function') showToast('Favorites లో సేవ్ అయింది!', 'success');
  }
  localStorage.setItem('tnh_favorites', JSON.stringify(favs));
};

window.copyCardText = (encodedText) => {
  const text = decodeURIComponent(encodedText || '');
  navigator.clipboard.writeText(text).then(() => {
    if (typeof showToast === 'function') showToast('కాపీ అయింది!', 'success');
  }).catch(() => {
    if (typeof showToast === 'function') showToast('కాపీ కాలేదు', 'error');
  });
};

window.zoomCardText = (elId, step) => {
  const el = document.getElementById(elId);
  if (!el) return;
  const current = parseFloat(window.getComputedStyle(el).fontSize) || 15;
  const next = Math.min(28, Math.max(12, current + step));
  el.style.fontSize = `${next}px`;
};

function createCardHTML(item) {
  let mediaHTML = '';
  const itemType = getItemType(item);
  const itemId = String(item.id || '');
  const isFav = getFavorites().includes(itemId);

  const ytUrl = item.youtube_url || item.video_url || item.youtube_link || item.link || '';
  const fileUrl = item.file_url || item.url || '';
  const activeUrl = ytUrl || fileUrl;

  const textBody = item.lyrics || item.body_text || item.content || item.description || item.notes || '';
  const boxId = `text-${itemId || Math.random().toString(36).slice(2)}`;
  const encodedText = encodeURIComponent(textBody);

  // Media Player (Songs: Audio | Videos: YouTube/Video | Sermons: PDF link if uploaded)
  if (itemType === 'song' && fileUrl) {
    mediaHTML = `<audio controls preload="none" src="${fileUrl}" onclick="event.stopPropagation();"></audio>`;
  } else if (itemType === 'video') {
    const ytId = getYouTubeId(ytUrl) || getYouTubeId(fileUrl);
    if (ytId) {
      mediaHTML = `
        <div class="video-thumb" onclick="event.stopPropagation(); playYouTube(this, '${ytId}')" title="వీడియో ప్లే చేయండి">
          <img src="https://img.youtube.com/vi/${ytId}/hqdefault.jpg" alt="${item.title || 'Video'}" loading="lazy">
          <div class="play-overlay">▶</div>
        </div>
      `;
    } else if (fileUrl) {
      mediaHTML = `<video controls preload="metadata" src="${fileUrl}" onclick="event.stopPropagation();"></video>`;
    }
  } else if (itemType === 'sermon' && fileUrl) {
    mediaHTML = `<a href="${fileUrl}" target="_blank" onclick="event.stopPropagation();" class="lyrics-btn" style="display:inline-flex; align-items:center; gap:6px; text-decoration:none; margin-top:8px;">📄 PDF / ఫైల్ ఓపెన్ చేయండి</a>`;
  }

  // Per-card dynamic background image & opacity (auto-fit)
  const op = item.bg_opacity ?? 0.50;
  const hasBg = Boolean(item.bg_image_url);
  const bgStyle = hasBg
    ? `background-image: linear-gradient(rgba(15, 23, 42, ${op}), rgba(15, 23, 42, ${op})), url('${item.bg_image_url}'); background-size: cover; background-position: center; background-repeat: no-repeat; overflow: hidden; color: #ffffff; border: 1px solid rgba(255,255,255,0.2);`
    : '';
  const badgeStyle = hasBg
    ? 'style="background: rgba(15, 23, 42, 0.72); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.4);"'
    : '';
  const textStyle = hasBg ? 'style="color: #f8fafc;"' : '';
  const subTextStyle = hasBg ? 'style="color: #e2e8f0;"' : '';

  // Toggle button label based on type
  let toggleBtnLabel = '📜 లిరిక్స్ చూడండి';
  if (itemType === 'sermon') toggleBtnLabel = '📖 వివరణ చదవండి';
  if (itemType === 'video') toggleBtnLabel = '📝 నోట్స్ చూడండి';

  let toggleBtnHTML = '';
  let contentBoxHTML = '';

  if (textBody && textBody.trim().length > 0) {
    toggleBtnHTML = `<button type="button" class="lyrics-btn" onclick="event.stopPropagation(); toggleLyrics('${boxId}-wrap', this)" style="flex:1; margin:0; display:flex; align-items:center; justify-content:center; gap:6px;">${toggleBtnLabel}</button>`;
    contentBoxHTML = `
      <div id="${boxId}-wrap" class="lyrics-box" style="display: none; color: #0f172a; margin-top: 10px;" onclick="event.stopPropagation();">
        <div style="display:flex; justify-content:flex-end; gap:6px; margin-bottom:8px;">
          <button type="button" onclick="zoomCardText('${boxId}', 2)" style="padding:3px 8px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; cursor:pointer; font-weight:600;">A+</button>
          <button type="button" onclick="zoomCardText('${boxId}', -2)" style="padding:3px 8px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; cursor:pointer; font-weight:600;">A-</button>
          <button type="button" onclick="copyCardText('${encodedText}')" style="padding:3px 10px; border-radius:6px; border:none; background:#2563eb; color:#fff; cursor:pointer; font-size:12px;">📋 Copy</button>
        </div>
        <div id="${boxId}" style="white-space: pre-wrap; line-height: 1.7;">${textBody}</div>
      </div>
    `;
  }

  const shareUrl = getWhatsAppShareLink(item.title || '', itemType.toUpperCase());
  const safeTitle = (item.title || '').replace(/'/g, "\\'");
  const cardClick = `onclick="openMediaModal('${safeTitle}', '${activeUrl}', '${itemType}', '${encodedText}')"`;

  return `
    <div class="card" ${cardClick} style="cursor:${activeUrl ? 'pointer' : 'default'}; ${bgStyle}">
      <div class="card-meta" style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <span class="badge" ${badgeStyle}>${itemType.toUpperCase()}</span>
          ${item.category ? `<span class="badge secondary" ${badgeStyle}>${item.category}</span>` : ''}
        </div>
        <button type="button" onclick="event.stopPropagation(); toggleFavorite('${itemId}', this)"
                title="${isFav ? 'ఇష్టమైన వాటి నుండి తీసివేయండి' : 'ఇష్టమైన వాటిలో చేర్చండి'}"
                style="background:rgba(15,23,42,0.45); border:1px solid rgba(255,255,255,0.3); border-radius:50%; width:34px; height:34px; cursor:pointer; font-size:16px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
          ${isFav ? '❤️' : '🤍'}
        </button>
      </div>
      <h3 ${textStyle}>${item.title || ''}</h3>
      ${item.scripture || item.scripture_ref ? `<p ${subTextStyle}><strong>వాక్యం:</strong> ${item.scripture || item.scripture_ref}</p>` : ''}
      ${mediaHTML}
      <div class="card-actions" style="display:flex; align-items:center; gap:10px; margin-top:12px;">
        ${toggleBtnHTML}
        <a href="${shareUrl}" target="_blank" title="WhatsApp షేర్" onclick="event.stopPropagation();"
           style="background:#25D366; color:#fff; width:40px; height:40px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; text-decoration:none; flex-shrink:0;">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.42 1.3-1.95 1.38-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.58.81 1.99.88 2.13.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.29-.12.57.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.95.92.29.14.48.22.55.34.07.12.07.68-.17 1.36z"/>
          </svg>
        </a>
      </div>
      ${contentBoxHTML}
    </div>
  `;
}

// =============================================
// 5. డేటా లోడ్ చేయడం & ఫిల్టర్ సిస్టమ్ (Category + Search + Letter-Wise)
// =============================================
let allItems = [];
let selectedLetter = 'All';

const teluguLetters = [
  'All', 'అ', 'ఆ', 'ఇ', 'ఈ', 'ఉ', 'ఎ', 'ఏ', 'ఒ', 'ఓ',
  'క', 'గ', 'చ', 'జ', 'త', 'ద', 'ధ', 'న',
  'ప', 'బ', 'భ', 'మ', 'య', 'ర', 'ల', 'వ', 'శ', 'స', 'హ'
];

function initLetterFilterBar() {
  const bar = document.getElementById('letterFilterBar');
  if (!bar) return;

  bar.innerHTML = teluguLetters.map(letter => `
    <button type="button"
            class="letter-btn ${letter === 'All' ? 'active' : ''}"
            data-letter="${letter}">
      ${letter === 'All' ? 'అన్నీ' : letter}
    </button>
  `).join('');

  bar.querySelectorAll('.letter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedLetter = btn.dataset.letter;
      bar.querySelectorAll('.letter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderFilteredList();
    });
  });
}

async function loadContents() {
  const { data, error } = await supabaseClient
    .from('contents')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error loading contents:', error);
    return;
  }
  allItems = data || [];
  console.log('Loaded items from Supabase:', allItems.length, allItems);

  const isHome = document.body.dataset.page === 'home';
  if (isHome) {
    renderSection('sampleSermons', 'sermon', 3);
    renderSection('sampleSongs', 'song', 3);
    renderSection('sampleVideos', 'video', 3);
    renderSection('sampleStudy', 'commentary', 3);
    return;
  }

  renderFilteredList();
}

function renderSection(elementId, type, limit) {
  const container = document.getElementById(elementId);
  if (!container) return;
  const targetType = type.toLowerCase().trim();
  const filtered = allItems
    .filter(item => getItemType(item) === targetType)
    .slice(0, limit);
  container.innerHTML = filtered.length
    ? filtered.map(createCardHTML).join('')
    : '<p>ఇంకా కంటెంట్ యాడ్ చేయలేదు.</p>';
}

function renderFilteredList() {
  const listEl = document.getElementById('contentList');
  if (!listEl) return;

  const pageType = document.body.dataset.pageType || 'All';
  const targetType = pageType === 'All' ? 'All' : pageType.toLowerCase().trim();
  const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const selectedCategory = document.getElementById('songCategoryFilter')?.value || 'All';

  const filtered = allItems.filter(item => {
    const matchesType = targetType === 'All' || getItemType(item) === targetType;

    const itemCategory = (item.category || '').toLowerCase().trim();
    const matchesCategory =
      selectedCategory === 'All' ||
      itemCategory === selectedCategory.toLowerCase().trim() ||
      itemCategory.includes(selectedCategory.toLowerCase().trim());

    const titleText = (item.title || '').trim();
    const matchesLetter =
      selectedLetter === 'All' || titleText.startsWith(selectedLetter);

    const matchesSearch =
      !searchTerm ||
      titleText.toLowerCase().includes(searchTerm) ||
      (item.scripture || '').toLowerCase().includes(searchTerm) ||
      (item.content || '').toLowerCase().includes(searchTerm) ||
      (item.lyrics || '').toLowerCase().includes(searchTerm) ||
      itemCategory.includes(searchTerm);

    return matchesType && matchesCategory && matchesLetter && matchesSearch;
  });

  const countEl = document.getElementById('resultsCount');
  if (countEl) {
    countEl.innerText = `${filtered.length} ఫలితాలు కనిపించాయి`;
  }

  const clearBtn = document.getElementById('clearFiltersBtn');
  if (clearBtn) {
    const hasFilter = searchTerm || selectedCategory !== 'All' || selectedLetter !== 'All';
    clearBtn.style.display = hasFilter ? 'inline-block' : 'none';
  }

  listEl.innerHTML = filtered.length
    ? filtered.map(createCardHTML).join('')
    : '<p style="text-align:center; padding:24px;">మీరు ఎంచుకున్న ఫిల్టర్‌కు ఫలితాలు కనిపించలేదు.</p>';
}

// Search & Filter Event Listeners
const searchInput = document.getElementById('searchInput');
if (searchInput) searchInput.addEventListener('input', renderFilteredList);

const catFilter = document.getElementById('songCategoryFilter');
if (catFilter) catFilter.addEventListener('change', renderFilteredList);

const clearFiltersBtn = document.getElementById('clearFiltersBtn');
if (clearFiltersBtn) {
  clearFiltersBtn.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (catFilter) catFilter.value = 'All';
    selectedLetter = 'All';
    document.querySelectorAll('.letter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.letter === 'All');
    });
    renderFilteredList();
  });
}

initLetterFilterBar();
loadContents();

// =============================================
// Auth Nav Logout Button
// =============================================
// Modern Toast helper (if not already present)
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2700);
}

// Modern Custom Logout Confirmation Modal
function openLogoutModal() {
  if (document.getElementById('logoutConfirmModal')) {
    document.getElementById('logoutConfirmModal').style.display = 'flex';
    return;
  }

  const modalHTML = `
    <div id="logoutConfirmModal" class="confirm-overlay" onclick="if(event.target===this) closeLogoutModal()">
      <div class="confirm-box">
        <div class="confirm-icon">🚪</div>
        <h3>లాగౌట్ అవ్వాలా?</h3>
        <p>మీరు మీ అకౌంట్ నుండి లాగౌట్ అవ్వాలనుకుంటున్నారా?</p>
        <div class="confirm-actions">
          <button type="button" class="confirm-cancel-btn" onclick="closeLogoutModal()">రద్దు చేయండి</button>
          <button type="button" class="confirm-logout-btn" id="confirmLogoutYesBtn">లాగౌట్</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  document.getElementById('confirmLogoutYesBtn').onclick = async () => {
    closeLogoutModal();
    await supabaseClient.auth.signOut();
    showToast('విజయవంతంగా లాగౌట్ అయ్యారు!', 'info');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 900);
  };
}

function closeLogoutModal() {
  const m = document.getElementById('logoutConfirmModal');
  if (m) m.style.display = 'none';
}

async function setupAuthNav() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  const nav = document.querySelector('header nav');
  if (!nav) return;

  const oldBtn = document.getElementById('navAuthBtn');
  if (oldBtn) oldBtn.remove();

  if (user) {
    const logoutBtn = document.createElement('button');
    logoutBtn.id = 'navAuthBtn';
    logoutBtn.innerText = 'లాగౌట్ (Logout)';
    logoutBtn.style.cssText = 'background:#dc2626; color:#fff; border:none; padding:6px 12px; border-radius:999px; cursor:pointer; font-size:13px; margin-left:6px; font-weight:600;';
    logoutBtn.onclick = openLogoutModal;
    nav.appendChild(logoutBtn);
  }
}

document.addEventListener('DOMContentLoaded', setupAuthNav);

document.addEventListener('DOMContentLoaded', setupAuthNav);

// =============================================
// 6. Professional In-Page Modal Viewer (PDF / Video / Lyrics)
// =============================================
function ensureMediaModal() {
  if (document.getElementById('mediaModal')) return;
  const modalHTML = `
    <div id="mediaModal" onclick="if(event.target===this) closeMediaModal()"
         style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.72); z-index:9999; align-items:center; justify-content:center; padding:16px;">
      <div style="background:#fff; color:#111; width:100%; max-width:850px; max-height:90vh; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 20px 50px rgba(0,0,0,0.35);">
        <div style="display:flex; align-items:center; justify-content:space-between; padding:14px 18px; border-bottom:1px solid #e5e7eb; background:#f8fafc;">
          <h3 id="modalTitle" style="margin:0; font-size:18px; color:#0f172a;"></h3>
          <div style="display:flex; align-items:center; gap:10px;">
            <a id="modalDownloadBtn" href="#" target="_blank" download
               style="display:none; background:#2563eb; color:#fff; padding:6px 12px; border-radius:6px; text-decoration:none; font-size:13px;">
               ⬇️ ఓపెన్ / డౌన్‌లోడ్
            </a>
            <button onclick="closeMediaModal()"
                    style="background:#ef4444; color:#fff; border:none; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; line-height:1;">
              ✕
            </button>
          </div>
        </div>
        <div id="modalBody" style="padding:18px; overflow-y:auto; flex:1;"></div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMediaModal();
  });
}

window.openMediaModal = function (title, url, type, textContent) {
  ensureMediaModal();
  const modal = document.getElementById('mediaModal');
  const body = document.getElementById('modalBody');
  const dlBtn = document.getElementById('modalDownloadBtn');

  document.getElementById('modalTitle').innerText = title || 'వివరాలు';

  if (url) {
    dlBtn.href = url;
    dlBtn.style.display = 'inline-block';
  } else {
    dlBtn.style.display = 'none';
  }

  const ytId = getYouTubeId(url);
  if (ytId) {
    body.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1" allowfullscreen style="width:100%; height:450px; border:none; border-radius:8px;"></iframe>`;
  } else if (url && url.toLowerCase().includes('.pdf')) {
    body.innerHTML = `<iframe src="${url}" style="width:100%; height:72vh; border:none; border-radius:8px;"></iframe>`;
  } else if (type === 'song') {
    body.innerHTML = `
      ${url ? `<audio controls autoplay src="${url}" style="width:100%; margin-bottom:16px;"></audio>` : ''}
      ${textContent ? `<div style="white-space:pre-line; line-height:1.8; font-size:16px;">${decodeURIComponent(textContent)}</div>` : '<p>లిరిక్స్ అందుబాటులో లేవు.</p>'}
    `;
  } else {
    body.innerHTML = textContent
      ? `<div style="white-space:pre-line; line-height:1.8; font-size:16px;">${decodeURIComponent(textContent)}</div>`
      : (url ? `<a href="${url}" target="_blank">ఫైల్ ఓపెన్ చేయండి</a>` : '<p>కంటెంట్ అందుబాటులో లేదు.</p>');
  }

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
};

window.closeMediaModal = function () {
  const modal = document.getElementById('mediaModal');
  if (!modal) return;
  modal.style.display = 'none';
  document.getElementById('modalBody').innerHTML = '';
  document.body.style.overflow = '';
};

// =============================================
// 7. Auto Active Nav Tab + Professional Footer
// =============================================
function enhanceHeaderAndFooter() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('header nav a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  const oldFooter = document.querySelector('footer');
  if (oldFooter) oldFooter.remove();

  const footerHTML = `
    <footer class="site-footer">
      <div class="footer-grid">
        <div class="footer-col">
          <h3>✝️ Truth Never Hides</h3>
          <p>"సత్యమును గ్రహించెదరు; అప్పుడు సత్యము మిమ్మును స్వతంత్రులనుగా చేయును." — యోహాను 8:32</p>
        </div>
        <div class="footer-col">
          <h4>త్వరిత లింకులు</h4>
          <ul class="footer-links">
            <li><a href="index.html">హోమ్</a></li>
            <li><a href="sermons.html">ప్రసంగాలు (Sermons)</a></li>
            <li><a href="songs.html">పాటలు (Songs)</a></li>
            <li><a href="videos.html">వీడియోలు (Videos)</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>మరిన్ని సేవలు</h4>
          <ul class="footer-links">
            <li><a href="study-bible.html">స్టడీ బైబిల్ & కామెంటరీ</a></li>
            <li><a href="prayer.html">ప్రార్థన విజ్ఞప్తి</a></li>
            <li><a href="auth.html">లాగిన్ / సైన్ అప్</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        © 2027 Truth Never Hides • దేవుని మహిమ నిమిత్తం రూపొందించబడింది.
      </div>
    </footer>
  `;
  document.body.insertAdjacentHTML('beforeend', footerHTML);
}

document.addEventListener('DOMContentLoaded', enhanceHeaderAndFooter);

// =============================================
// 8. Latest Songs Features: Favorites, Auto-Play Next, Lyrics Zoom & Copy
// =============================================
const FAV_KEY = 'tnh_favorite_songs';
let showFavoritesOnly = false;
let currentLyricsSize = 16;

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
  } catch {
    return [];
  }
}

window.toggleFavorite = function (id, btn) {
  const sid = String(id);
  let favs = getFavorites();
  if (favs.includes(sid)) {
    favs = favs.filter(x => x !== sid);
    btn.innerText = '🤍';
    btn.title = 'ఫేవరెట్స్‌లో చేర్చండి';
  } else {
    favs.push(sid);
    btn.innerText = '❤️';
    btn.title = 'ఫేవరెట్స్ నుండి తీసివేయండి';
  }
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  if (showFavoritesOnly) renderFilteredList();
};

// Auto-Play Next Song when one finishes
document.addEventListener('ended', (e) => {
  if (e.target.tagName !== 'AUDIO') return;
  const audios = Array.from(document.querySelectorAll('#contentList audio, #sampleSongs audio'));
  const idx = audios.indexOf(e.target);
  if (idx !== -1 && audios[idx + 1]) {
    audios[idx + 1].play().catch(() => {});
    audios[idx + 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}, true);

// Enhance Songs cards with Favorite Heart button after every render
function addFavoriteButtonsToCards() {
  const favs = getFavorites();
  document.querySelectorAll('.card').forEach(card => {
    const badge = card.querySelector('.badge');
    if (!badge || badge.innerText.trim().toUpperCase() !== 'SONG') return;
    if (card.querySelector('.fav-heart-btn')) return;

    const lyricsBox = card.querySelector('.lyrics-box');
    const idMatch = lyricsBox?.id?.replace('lyrics-', '') || card.querySelector('h3')?.innerText?.trim();
    if (!idMatch) return;

    const isFav = favs.includes(String(idMatch));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fav-heart-btn';
    btn.innerText = isFav ? '❤️' : '🤍';
    btn.title = isFav ? 'ఫేవరెట్స్ నుండి తీసివేయండి' : 'ఫేవరెట్స్‌లో చేర్చండి';
    btn.style.cssText = 'position:absolute; top:12px; right:12px; background:transparent; border:none; font-size:20px; cursor:pointer; padding:2px;';
    btn.onclick = (e) => {
      e.stopPropagation();
      toggleFavorite(idMatch, btn);
    };
    card.style.position = 'relative';
    card.appendChild(btn);
  });
}

// Hook into Favorite Filter & Sort controls
const favFilterBtn = document.getElementById('favFilterBtn');
if (favFilterBtn) {
  favFilterBtn.addEventListener('click', () => {
    showFavoritesOnly = !showFavoritesOnly;
    favFilterBtn.innerText = showFavoritesOnly ? '❤️ అన్నీ చూపించు' : '🤍 ఫేవరెట్స్';
    favFilterBtn.style.background = showFavoritesOnly ? '#1e3a8a' : '#e11d48';

    const listEl = document.getElementById('contentList');
    if (!listEl) return;
    const favs = getFavorites();
    listEl.querySelectorAll('.card').forEach(card => {
      const heart = card.querySelector('.fav-heart-btn');
      const isFav = heart && heart.innerText === '❤️';
      card.style.display = (!showFavoritesOnly || isFav) ? '' : 'none';
    });
  });
}

const songSortSelect = document.getElementById('songSortSelect');
if (songSortSelect) {
  songSortSelect.addEventListener('change', () => {
    if (songSortSelect.value === 'alpha') {
      allItems.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'te'));
    } else {
      allItems.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    renderFilteredList();
    setTimeout(addFavoriteButtonsToCards, 50);
  });
}

// Lyrics Modal Zoom (A-/A+) & Copy Lyrics
const originalOpenModal = window.openMediaModal;
window.openMediaModal = function (title, url, type, textContent) {
  originalOpenModal(title, url, type, textContent);
  if (type !== 'song') return;

  const body = document.getElementById('modalBody');
  const textDiv = body.querySelector('div');
  if (!textDiv || !textContent) return;

  currentLyricsSize = 16;
  const tools = document.createElement('div');
  tools.style.cssText = 'display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;';
  tools.innerHTML = `
    <button type="button" id="zoomOutBtn" style="padding:5px 10px; border-radius:6px; border:1px solid #cbd5e1; cursor:pointer;">A-</button>
    <button type="button" id="zoomInBtn" style="padding:5px 10px; border-radius:6px; border:1px solid #cbd5e1; cursor:pointer;">A+</button>
    <button type="button" id="copyLyricsBtn" style="padding:5px 12px; border-radius:6px; border:none; background:#1e3a8a; color:#fff; cursor:pointer;">📋 లిరిక్స్ కాపీ చేయండి</button>
  `;
  body.insertBefore(tools, textDiv);

  document.getElementById('zoomInBtn').onclick = () => {
    currentLyricsSize = Math.min(30, currentLyricsSize + 2);
    textDiv.style.fontSize = currentLyricsSize + 'px';
  };
  document.getElementById('zoomOutBtn').onclick = () => {
    currentLyricsSize = Math.max(12, currentLyricsSize - 2);
    textDiv.style.fontSize = currentLyricsSize + 'px';
  };
  document.getElementById('copyLyricsBtn').onclick = async (e) => {
    await navigator.clipboard.writeText(decodeURIComponent(textContent));
    e.target.innerText = '✅ కాపీ అయింది!';
    setTimeout(() => { e.target.innerText = '📋 లిరిక్స్ కాపీ చేయండి'; }, 1800);
  };
};

// Run heart button injection whenever list renders
const origRender = renderFilteredList;
renderFilteredList = function () {
  origRender();
  setTimeout(addFavoriteButtonsToCards, 50);
};
setTimeout(addFavoriteButtonsToCards, 600);

// =============================================
// 10. Unified Filter Panel (Search + Category + Telugu Letters + Favorites + Sort)
// =============================================
const TELUGU_LETTERS = ['అన్నీ', 'అ', 'ఆ', 'ఇ', 'ఈ', 'ఉ', 'ఎ', 'ఏ', 'ఒ', 'ఓ', 'క', 'గ', 'చ', 'జ', 'త', 'ద', 'ధ', 'న', 'ప', 'బ', 'భ', 'మ', 'య', 'ర', 'ల', 'వ', 'శ', 'స', 'హ'];

let filterState = {
  search: '',
  category: 'all',
  letter: 'అన్నీ',
  onlyFavs: false,
  sort: 'newest'
};

function initUnifiedFilterBar(items, onRender) {
  const container = document.getElementById('unifiedFilterBar');
  if (!container) return;

  const isSongs = window.location.pathname.includes('songs');
  const isVideos = window.location.pathname.includes('videos');
  const placeholder = isSongs
    ? '🔍 పాట పేరు లేదా లిరిక్స్ వెతకండి...'
    : isVideos
      ? '🔍 వీడియో పేరు లేదా వివరణ వెతకండి...'
      : '🔍 ప్రసంగం పేరు లేదా వాక్యం వెతకండి...';

  const categories = [...new Set(items.map(i => i.category).filter(Boolean))];

  container.innerHTML = `
    <div class="uf-card">
      <div class="uf-top-row">
        <input type="text" id="ufSearch" placeholder="${placeholder}" class="uf-input">
        <select id="ufCategory" class="uf-select">
          <option value="all">అన్ని విభాగాలు (All Sections)</option>
          ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>

      <div class="uf-letters" id="ufLetters">
        ${TELUGU_LETTERS.map(l => `
          <button type="button" class="uf-letter-btn ${l === filterState.letter ? 'active' : ''}" data-letter="${l}">${l}</button>
        `).join('')}
      </div>

      <div class="uf-bottom-row">
        <span id="ufCount" class="uf-count">${items.length} ఫలితాలు కనిపించాయి</span>
        <div class="uf-controls">
          <button type="button" id="ufFavBtn" class="uf-fav-btn">🤍 ఫేవరెట్స్</button>
          <select id="ufSort" class="uf-sort">
            <option value="newest">కొత్తవి ముందు</option>
            <option value="oldest">పాతవి ముందు</option>
            <option value="az">అక్షర క్రమం (A–Z)</option>
          </select>
        </div>
      </div>
    </div>
  `;

  const applyAndRender = () => {
    const favs = typeof getFavorites === 'function' ? getFavorites() : [];
    let filtered = [...items];

    if (filterState.search) {
      const q = filterState.search.toLowerCase();
      filtered = filtered.filter(i =>
        (i.title || '').toLowerCase().includes(q) ||
        (i.body_text || i.lyrics || i.content || '').toLowerCase().includes(q) ||
        (i.scripture_ref || i.scripture || '').toLowerCase().includes(q)
      );
    }

    if (filterState.category !== 'all') {
      filtered = filtered.filter(i => i.category === filterState.category);
    }

    if (filterState.letter !== 'అన్నీ') {
      filtered = filtered.filter(i => (i.title || '').trim().startsWith(filterState.letter));
    }

    if (filterState.onlyFavs) {
      filtered = filtered.filter(i => favs.includes(String(i.id)));
    }

    if (filterState.sort === 'oldest') {
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else if (filterState.sort === 'az') {
      filtered.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'te'));
    } else {
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    document.getElementById('ufCount').innerText = `${filtered.length} ఫలితాలు కనిపించాయి`;
    onRender(filtered);
  };

  document.getElementById('ufSearch').addEventListener('input', (e) => {
    filterState.search = e.target.value.trim();
    applyAndRender();
  });

  document.getElementById('ufCategory').addEventListener('change', (e) => {
    filterState.category = e.target.value;
    applyAndRender();
  });

  document.querySelectorAll('.uf-letter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.uf-letter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterState.letter = btn.dataset.letter;
      applyAndRender();
    });
  });

  document.getElementById('ufFavBtn').addEventListener('click', (e) => {
    filterState.onlyFavs = !filterState.onlyFavs;
    e.currentTarget.classList.toggle('active', filterState.onlyFavs);
    e.currentTarget.innerText = filterState.onlyFavs ? '❤️ ఫేవరెట్స్' : '🤍 ఫేవరెట్స్';
    applyAndRender();
  });

  document.getElementById('ufSort').addEventListener('change', (e) => {
    filterState.sort = e.target.value;
    applyAndRender();
  });

  applyAndRender();
}

