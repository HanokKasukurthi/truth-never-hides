let allContents = [];

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
}

async function loadContents() {
  const { data, error } = await supabaseClient.from('contents').select('*').order('created_at', { ascending: false });
  if (error) {
    document.getElementById('contentList').innerHTML = `<p>Error: ${error.message}</p>`;
    return;
  }
  allContents = data;
  renderContents(allContents);
}

function renderContents(list) {
  const container = document.getElementById('contentList');
  if (list.length === 0) {
    container.innerHTML = '<p>ప్రస్తుతం కంటెంట్ ఏదీ లేదు. Admin పేజీలో యాడ్ చేయండి.</p>';
    return;
  }
  container.innerHTML = list.map(item => {
    const embedUrl = getYouTubeEmbedUrl(item.youtube_url);
    const isAudio = item.file_url && item.file_url.toLowerCase().endsWith('.mp3');
    return `
      <div class="card">
        <span class="badge">${item.content_type.toUpperCase()}</span>
        <span class="badge">${item.category}</span>
        <h3>${item.title}</h3>
        ${item.scripture_ref ? `<p><strong>వాక్యం:</strong> ${item.scripture_ref}</p>` : ''}
        ${item.body_text ? `<div class="lyrics-box">${item.body_text}</div>` : ''}
        ${embedUrl ? `<div class="video-container"><iframe src="${embedUrl}" allowfullscreen></iframe></div>` : ''}
        ${isAudio ? `<div class="media-box"><audio controls src="${item.file_url}"></audio></div>` : ''}
        ${item.file_url && !isAudio ? `<div class="media-box"><a href="${item.file_url}" target="_blank">📄 ఫైల్ / PDF చూడండి</a></div>` : ''}
      </div>
    `;
  }).join('');
}

function filterContents() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const type = document.getElementById('typeFilter').value;
  const filtered = allContents.filter(item => {
    const matchType = type === 'All' || item.content_type === type;
    const matchQ = item.title.toLowerCase().includes(q) || item.topic.toLowerCase().includes(q) || (item.body_text || '').toLowerCase().includes(q);
    return matchType && matchQ;
  });
  renderContents(filtered);
}

document.getElementById('searchInput').addEventListener('input', filterContents);
document.getElementById('typeFilter').addEventListener('change', filterContents);
loadContents();

// ప్రతిరోజూ ఆటోమేటిక్‌గా మారే తెలుగు బైబిల్ వచనాలు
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
  const today = new Date().getDate();
  const verse = dailyVerses[today % dailyVerses.length];
  const textEl = document.getElementById('verseText');
  const refEl = document.getElementById('verseRef');
  if (textEl && refEl) {
    textEl.innerText = `"${verse.text}"`;
    refEl.innerText = `— ${verse.ref}`;
  }
}

showDailyVerse();

// 1. Dark Mode (యూజర్ ఎంచుకున్న మోడ్‌ను గుర్తుపెట్టుకుంటుంది)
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

// 2. ప్రతి కంటెంట్ కార్డ్‌కు WhatsApp Share బటన్ ఆటోమేటిక్‌గా యాడ్ చేసే ఫంక్షన్
function getWhatsAppShareLink(title, type) {
  const siteUrl = "https://truthneverhides.netlify.app";
  const text = `✝️ *Truth Never Hides* లో ఈ ${type} చూడండి:\n*${title}*\n${siteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}