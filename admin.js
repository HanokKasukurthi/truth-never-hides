const form = document.getElementById('contentForm');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = document.getElementById('editId').value;
  let file_url = null;

  const file = document.getElementById('fileInput').files[0];
  if (file) {
    const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
    const { error: uploadError } = await supabaseClient.storage.from('sermon-files').upload(fileName, file);
    if (uploadError) return alert('File Upload Error: ' + uploadError.message);
    const { data: urlData } = supabaseClient.storage.from('sermon-files').getPublicUrl(fileName);
    file_url = urlData.publicUrl;
  }

  const payload = {
    content_type: document.getElementById('content_type').value,
    title: document.getElementById('title').value,
    category: document.getElementById('category').value,
    topic: document.getElementById('topic').value,
    scripture_ref: document.getElementById('scripture_ref').value,
    body_text: document.getElementById('body_text').value,
    youtube_url: document.getElementById('youtube_url').value || null,
  };
  if (file_url) payload.file_url = file_url;

  if (editId) {
    await supabaseClient.from('contents').update(payload).eq('id', editId);
    alert('అప్‌డేట్ అయింది!');
  } else {
    await supabaseClient.from('contents').insert([payload]);
    alert('కొత్త కంటెంట్ యాడ్ అయింది!');
  }

  form.reset();
  document.getElementById('editId').value = '';
  document.getElementById('formTitle').innerText = 'కొత్త కంటెంట్ యాడ్ చేయండి';
  loadAdminList();
});

async function loadAdminList() {
  const { data } = await supabaseClient.from('contents').select('*').order('created_at', { ascending: false });
  document.getElementById('adminList').innerHTML = (data || []).map(item => `
    <div class="card">
      <span class="badge">${item.content_type.toUpperCase()}</span>
      <h3>${item.title}</h3>
      <p>${item.category} | ${item.topic}</p>
      <button onclick='editItem(${JSON.stringify(item)})' class="btn-primary">Edit</button>
      <button onclick="deleteItem(${item.id})" class="btn-danger">Delete</button>
    </div>
  `).join('');
}

window.editItem = (item) => {
  document.getElementById('editId').value = item.id;
  document.getElementById('content_type').value = item.content_type;
  document.getElementById('title').value = item.title;
  document.getElementById('category').value = item.category;
  document.getElementById('topic').value = item.topic;
  document.getElementById('scripture_ref').value = item.scripture_ref || '';
  document.getElementById('body_text').value = item.body_text || '';
  document.getElementById('youtube_url').value = item.youtube_url || '';
  document.getElementById('formTitle').innerText = 'కంటెంట్ ఎడిట్ చేయండి';
  window.scrollTo(0, 0);
};

window.deleteItem = async (id) => {
  if (!confirm('ఖచ్చితంగా డిలీట్ చేయాలా?')) return;
  await supabaseClient.from('contents').delete().eq('id', id);
  loadAdminList();
};

async function loadMembers() {
  const { data } = await supabaseClient.from('profiles').select('*').order('created_at', { ascending: false });
  document.getElementById('membersList').innerHTML = (data || []).map(u => `
    <div class="card">
      <h4>${u.full_name}</h4>
      <p>📞 ${u.phone || '-'} | 📍 ${u.city || '-'}</p>
      <p>✉️ ${u.email}</p>
    </div>
  `).join('');
}

async function loadAdminPrayers() {
  const { data } = await supabaseClient.from('prayer_requests').select('*').order('created_at', { ascending: false });
  document.getElementById('adminPrayersList').innerHTML = (data || []).map(p => `
    <div class="card">
      <span class="badge">${p.is_private ? '🔒 PRIVATE' : '🌍 PUBLIC'}</span>
      <span class="badge">${p.category}</span>
      <h4>${p.name} (${p.phone || '-'}) - ${p.city || '-'}</h4>
      <p>${p.request_text}</p>
      <button onclick="markPrayed(${p.id})" class="btn-primary">Prayed ✓</button>
    </div>
  `).join('');
}

window.markPrayed = async (id) => {
  await supabaseClient.from('prayer_requests').update({ status: 'Prayed ✓' }).eq('id', id);
  loadAdminPrayers();
};

// loadAdminList();
// loadMembers();
// loadAdminPrayers();

// ఇక్కడ కేవలం మీ Admin Email మాత్రమే రాయండి (వేరే ఎవరూ లాగిన్ అవ్వలేరు)
const ADMIN_EMAIL = 'hanokkasukurthi@gmail.com';

async function checkAdminSession() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (user && user.email === ADMIN_EMAIL) {
    document.getElementById('adminLoginBox').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'inline-block';
    loadAdminList();
    loadMembers();
    loadAdminPrayers();
  } else {
    document.getElementById('adminLoginBox').style.display = 'block';
    document.getElementById('adminDashboard').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'none';
  }
}

document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('adminEmail').value;
  const password = document.getElementById('adminPassword').value;

  if (email !== ADMIN_EMAIL) {
    return alert('ఈమెయిల్‌కు అడ్మిన్ అనుమతి లేదు!');
  }
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return alert('Login Error: ' + error.message);
  checkAdminSession();
});

window.adminLogout = async () => {
  await supabaseClient.auth.signOut();
  checkAdminSession();
};

checkAdminSession();