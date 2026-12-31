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
// 3. Helper Functions (Type Normalize, YouTube, WhatsApp, Lyrics Toggle)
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

// function getYouTubeEmbedUrl(url) {
//   if (!url) return null;
//   const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
//   return match ? `https://www.youtube.com/embed/${match[1]}` : null;
// }

// function getWhatsAppShareLink(title, type) {
//   const siteUrl = "https://truthneverhides.netlify.app";
//   const text = `✝️ *Truth Never Hides* లో ఈ ${type} చూడండి:\n*${title}*\n${siteUrl}`;
//   return `https://wa.me/?text=${encodeURIComponent(text)}`;
// }

// function toggleLyrics(id, btn) {
//   const box = document.getElementById(id);
//   if (!box) return;
//   if (box.style.display === 'none' || !box.style.display) {
//     box.style.display = 'block';
//     btn.innerText = '🔼 లిరిక్స్ హైడ్ చేయండి';
//   } else {
//     box.style.display = 'none';
//     btn.innerText = '📜 లిరిక్స్ చూడండి';
//   }
// }

// // =============================================
// // 4. కార్డ్ HTML తయారు చేసే ఫంక్షన్ (Audio/Video Players + Lyrics Button)
// // =============================================
// function createCardHTML(item) {
//   let mediaHTML = '';
//   const url = item.file_url || item.url || '';
//   const itemType = getItemType(item);

function getYouTubeId(url) {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function getWhatsAppShareLink(title, type) {
  const siteUrl = "https://truthneverhides.netlify.app";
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
// 4. కార్డ్ HTML తయారు చేసే ఫంక్షన్ (Audio + Video + Thumbnail + Lyrics)
// =============================================
function createCardHTML(item) {
  let mediaHTML = '';
  const itemType = getItemType(item);

  // YouTube / File URL ఏ కాలమ్ పేరులో ఉన్నా ఆటోమేటిక్‌గా తీసుకుంటుంది
  const ytUrl = item.youtube_url || item.video_url || item.youtube_link || item.link || '';
  const fileUrl = item.file_url || item.url || '';
  const activeUrl = ytUrl || fileUrl;

  // పాటలకు లిరిక్స్ తీసుకునే కోడ్
  const skipKeys = ['id', 'created_at', 'updated_at', 'title', 'category', 'content_type', 'type', 'file_url', 'url', 'youtube_url', 'video_url', 'youtube_link', 'link', 'scripture'];
  let lyricsText = item.lyrics || item.content || item.description || item.body || item.text || item.lyrics_text || item.notes || item.summary || '';
  if (!lyricsText && itemType === 'song') {
    for (const [k, v] of Object.entries(item)) {
      if (!skipKeys.includes(k) && typeof v === 'string' && v.trim().length > 20) {
        lyricsText = v;
        break;
      }
    }
  }
  const lyricsId = `lyrics-${item.id || Math.random().toString(36).slice(2)}`;

  if (itemType === 'song' && fileUrl) {
    mediaHTML = `<audio controls preload="none" src="${fileUrl}"></audio>`;
  } else if (itemType === 'video') {
    // 1) ముందుగా YouTube లింక్ ఉందేమో చెక్ చేస్తుంది -> Thumbnail + Play Button
    const ytId = getYouTubeId(ytUrl) || getYouTubeId(fileUrl);
    if (ytId) {
      mediaHTML = `
        <div class="video-thumb" onclick="playYouTube(this, '${ytId}')" title="వీడియో ప్లే చేయండి">
          <img src="https://img.youtube.com/vi/${ytId}/hqdefault.jpg" alt="${item.title || 'Video'}" loading="lazy">
          <div class="play-overlay">▶</div>
        </div>
      `;
    } else if (fileUrl) {
      // 2) YouTube లింక్ కాకుండా డైరెక్ట్ వీడియో ఫైల్ (MP4/WebM) అప్‌లోడ్ చేసి ఉంటే -> <video> player
      mediaHTML = `<video controls preload="metadata" src="${fileUrl}"></video>`;
    }
  }

  let contentHTML = '';
  let lyricsBtnHTML = '';

  if (itemType === 'song' && lyricsText) {
    lyricsBtnHTML = `<button type="button" class="lyrics-btn" onclick="toggleLyrics('${lyricsId}', this)">📜 లిరిక్స్ చూడండి</button>`;
    contentHTML = `<div id="${lyricsId}" class="lyrics-box" style="display: none;">${lyricsText}</div>`;
  } else if (item.content && itemType !== 'song') {
    contentHTML = `<p class="content-preview">${item.content}</p>`;
  }

  const fileLinkHTML = (activeUrl && itemType !== 'video')
    ? `<a href="${activeUrl}" target="_blank" class="file-link">📄 ఫైల్ / PDF చూడండి</a>`
    : (activeUrl ? `<a href="${activeUrl}" target="_blank" class="file-link">▶️ ${getYouTubeId(activeUrl) ? 'YouTube లో చూడండి' : 'వీడియో ఓపెన్ చేయండి'}</a>` : '');

  const shareUrl = getWhatsAppShareLink(item.title || '', itemType.toUpperCase());

  return `
    <div class="card">
      <div class="card-meta">
        <span class="badge">${itemType.toUpperCase()}</span>
        ${item.category ? `<span class="badge secondary">${item.category}</span>` : ''}
      </div>
      <h3>${item.title || ''}</h3>
      ${item.scripture ? `<p><strong>వాక్యం:</strong> ${item.scripture}</p>` : ''}
      ${mediaHTML}
      <div class="card-actions">
        ${lyricsBtnHTML}
        ${fileLinkHTML}
        <a href="${shareUrl}" target="_blank" class="whatsapp-btn">📲 WhatsApp షేర్</a>
      </div>
      ${contentHTML}
    </div>
  `;
}

  // పాటలకు లిరిక్స్ తీసుకునే కోడ్ (ఏ కాలమ్ పేరులో ఉన్నా తీసుకుంటుంది)
  const skipKeys = ['id', 'created_at', 'updated_at', 'title', 'category', 'content_type', 'type', 'file_url', 'url', 'scripture'];
  let lyricsText = item.lyrics || item.content || item.description || item.body || item.text || item.lyrics_text || item.notes || item.summary || '';
  if (!lyricsText && itemType === 'song') {
    for (const [k, v] of Object.entries(item)) {
      if (!skipKeys.includes(k) && typeof v === 'string' && v.trim().length > 20) {
        lyricsText = v;
        break;
      }
    }
  }
  console.log('Song columns:', Object.keys(item), '| Found lyrics length:', lyricsText.length);
  const lyricsId = `lyrics-${item.id || Math.random().toString(36).slice(2)}`;

  if (itemType === 'song' && url) {
    mediaHTML = `<audio controls preload="none" src="${url}"></audio>`;
  } else if (itemType === 'video' && url) {
    const embedUrl = getYouTubeEmbedUrl(url);
    if (embedUrl) {
      mediaHTML = `<iframe src="${embedUrl}" allowfullscreen loading="lazy"></iframe>`;
    }
  }

  // పాట అయితే బటన్ + దాగిన లిరిక్స్ బాక్స్ చూపిస్తుంది; మిగతా వాటికి నేరుగా కంటెంట్ చూపిస్తుంది
  let contentHTML = '';
  let lyricsBtnHTML = '';

  if (itemType === 'song' && lyricsText) {
    lyricsBtnHTML = `<button type="button" class="lyrics-btn" onclick="toggleLyrics('${lyricsId}', this)">📜 లిరిక్స్ చూడండి</button>`;
    contentHTML = `<div id="${lyricsId}" class="lyrics-box" style="display: none;">${lyricsText}</div>`;
  } else if (item.content) {
    contentHTML = `<p class="content-preview">${item.content}</p>`;
  }

  const fileLinkHTML = (url && itemType !== 'video')
    ? `<a href="${url}" target="_blank" class="file-link">📄 ఫైల్ / PDF చూడండి</a>`
    : (url ? `<a href="${url}" target="_blank" class="file-link">▶️ YouTube లో చూడండి</a>` : '');

  const shareUrl = getWhatsAppShareLink(item.title || '', itemType.toUpperCase());

  return `
    <div class="card">
      <div class="card-meta">
        <span class="badge">${itemType.toUpperCase()}</span>
        ${item.category ? `<span class="badge secondary">${item.category}</span>` : ''}
      </div>
      <h3>${item.title || ''}</h3>
      ${item.scripture ? `<p><strong>వాక్యం:</strong> ${item.scripture}</p>` : ''}
      ${mediaHTML}
      <div class="card-actions">
        ${lyricsBtnHTML}
        ${fileLinkHTML}
        <a href="${shareUrl}" target="_blank" class="whatsapp-btn">📲 WhatsApp షేర్</a>
      </div>
      ${contentHTML}
    </div>
  `;
}

// =============================================
// 5. డేటా లోడ్ చేయడం (Home Samples OR Dedicated Page)
// =============================================
let allItems = [];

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

  // A) హోమ్ పేజీ (ఒక్కో విభాగానికి 3 శాంపిల్స్ మాత్రమే)
  const isHome = document.body.dataset.page === 'home';
  if (isHome) {
    renderSection('sampleSermons', 'sermon', 3);
    renderSection('sampleSongs', 'song', 3);
    renderSection('sampleVideos', 'video', 3);
    renderSection('sampleStudy', 'commentary', 3);
    return;
  }

  // B) ప్రత్యేక పేజీ (sermons / songs / videos / study-bible)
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
  const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase();

  const filtered = allItems.filter(item => {
    const matchesType = targetType === 'All' || getItemType(item) === targetType;
    const matchesSearch =
      (item.title || '').toLowerCase().includes(searchTerm) ||
      (item.scripture || '').toLowerCase().includes(searchTerm) ||
      (item.content || '').toLowerCase().includes(searchTerm) ||
      (item.lyrics || '').toLowerCase().includes(searchTerm);
    return matchesType && matchesSearch;
  });

  listEl.innerHTML = filtered.length
    ? filtered.map(createCardHTML).join('')
    : '<p>ఫలితాలు కనిపించలేదు.</p>';
}

const searchInput = document.getElementById('searchInput');
if (searchInput) searchInput.addEventListener('input', renderFilteredList);

loadContents();