const form = document.getElementById('contentForm');

// Opacity slider live preview
const bgOpacityInput = document.getElementById('bgOpacity');
const bgOpacityVal = document.getElementById('bgOpacityVal');
if (bgOpacityInput && bgOpacityVal) {
  bgOpacityInput.addEventListener('input', () => {
    bgOpacityVal.innerText = bgOpacityInput.value;
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = document.getElementById('editId').value;
  let file_url = null;
  let bg_image_url = null;

  // 1) Main PDF / Audio File Upload
  const file = document.getElementById('fileInput').files[0];
  if (file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const safeBase = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `${Date.now()}_${safeBase || 'file'}.${ext}`;
    const { error: uploadError } = await supabaseClient.storage
      .from('sermon-files')
      .upload(fileName, file);
    if (uploadError) return alert('File Upload Error: ' + uploadError.message);
    const { data: urlData } = supabaseClient.storage
      .from('sermon-files')
      .getPublicUrl(fileName);
    file_url = urlData.publicUrl;
  }

  // 2) Card Background Image Upload (Optional)
 // 2) Card Background Image (File Upload OR Direct URL)
  const bgFileInput = document.getElementById('bgImageInput');
  const bgUrlInput = document.getElementById('bgImageUrlInput');
  const bgFile = bgFileInput ? bgFileInput.files[0] : null;
  const typedBgUrl = bgUrlInput ? bgUrlInput.value.trim() : '';

  if (bgFile) {
    // Priority 1: Computer nunchi file upload chesi unte
    const ext = bgFile.name.split('.').pop().toLowerCase();
    const safeBase = bgFile.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '');
    const bgFileName = `bg_${Date.now()}_${safeBase || 'image'}.${ext}`;
    const { error: bgUploadError } = await supabaseClient.storage
      .from('sermon-files')
      .upload(bgFileName, bgFile);
    if (bgUploadError) return alert('Background Image Upload Error: ' + bgUploadError.message);
    const { data: bgUrlData } = supabaseClient.storage
      .from('sermon-files')
      .getPublicUrl(bgFileName);
    bg_image_url = bgUrlData.publicUrl;
  } else if (typedBgUrl) {
    // Priority 2: Direct URL paste chesi unte
    bg_image_url = typedBgUrl;
  }

  const payload = {
    content_type: document.getElementById('content_type').value,
    title: document.getElementById('title').value,
    category: document.getElementById('category').value,
    topic: document.getElementById('topic').value,
    scripture_ref: document.getElementById('scripture_ref').value,
    body_text: document.getElementById('body_text').value,
    youtube_url: document.getElementById('youtube_url').value || null,
    bg_opacity: bgOpacityInput ? parseFloat(bgOpacityInput.value) : 0.65,
  };
  if (file_url) payload.file_url = file_url;
  if (bg_image_url) payload.bg_image_url = bg_image_url;

  if (editId) {
    const { error } = await supabaseClient.from('contents').update(payload).eq('id', editId);
    if (error) return alert('Update Error: ' + error.message);
    alert('అప్‌డేట్ అయింది!');
  } else {
    const { error } = await supabaseClient.from('contents').insert([payload]);
    if (error) return alert('Insert Error: ' + error.message);
    alert('కొత్త కంటెంట్ యాడ్ అయింది!');
  }

  form.reset();
  if (bgOpacityInput && bgOpacityVal) {
    bgOpacityInput.value = 0.65;
    bgOpacityVal.innerText = '0.65';
  }
  document.getElementById('editId').value = '';
  document.getElementById('formTitle').innerText = 'కొత్త కంటెంట్ యాడ్ చేయండి';
  loadAdminList();
});

async function loadAdminList() {
  const { data } = await supabaseClient.from('contents').select('*').order('created_at', { ascending: false });
  document.getElementById('adminList').innerHTML = (data || []).map(item => {
    const op = item.bg_opacity ?? 0.65;
    const bgStyle = item.bg_image_url
      ? `style="background-image: linear-gradient(rgba(15,23,42,${op}), rgba(15,23,42,${op})), url('${item.bg_image_url}'); background-size:cover; background-position:center; background-repeat:no-repeat; color:#fff;"`
      : '';
    return `
      <div class="card" ${bgStyle}>
        <span class="badge">${item.content_type.toUpperCase()}</span>
        <h3>${item.title}</h3>
        <p>${item.category} | ${item.topic}</p>
        <button onclick='editItem(${JSON.stringify(item).replace(/'/g, "&apos;")})' class="btn-primary">Edit</button>
        <button onclick="deleteItem(${item.id})" class="btn-danger">Delete</button>
      </div>
    `;
  }).join('');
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
  if (bgOpacityInput && bgOpacityVal) {
    const op = item.bg_opacity ?? 0.65;
    bgOpacityInput.value = op;
    bgOpacityVal.innerText = op;
  }
  document.getElementById('formTitle').innerText = 'కంటెంట్ ఎడిట్ చేయండి';
  window.scrollTo(0, 0);
};

const bgUrlInput = document.getElementById('bgImageUrlInput');
  if (bgUrlInput) bgUrlInput.value = item.bg_image_url || '';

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
  const { data } = await supabaseClient
    .from('prayer_requests')
    .select('*')
    .order('created_at', { ascending: false });

  document.getElementById('adminPrayersList').innerHTML = (data || []).map(p => {
    const cleanPhone = (p.phone || '').replace(/\D/g, '');
    const waNumber = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const waMsg = encodeURIComponent(
      `షాలోమ్ ${p.name} గారు, మీ ప్రార్థన విజ్ఞప్తి మాకు అందింది. Truth Never Hides బృందం మీ కోసం ప్రార్థిస్తోంది. 🙏`
    );
    const mailSubject = encodeURIComponent('మీ ప్రార్థన విజ్ఞప్తి - Truth Never Hides');
    const mailBody = encodeURIComponent(
      `షాలోమ్ ${p.name} గారు,\n\nమీ ప్రార్థన విజ్ఞప్తి మాకు అందింది. మేము మీ కోసం ప్రార్థిస్తున్నాము.\n\nదేవుడు మిమ్మును ఆశీర్వదించును గాక,\nTruth Never Hides`
    );

    const isPrayed = p.status === 'prayed' || p.status === 'Prayed ✓';

    return `
      <div class="card">
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
          <span class="badge">${p.is_private ? '🔒 PRIVATE' : '🌍 PUBLIC'}</span>
          <span class="badge">${p.category}</span>
          <span class="badge" style="background:${isPrayed ? '#16a34a' : '#d97706'}; color:#fff;">
            ${isPrayed ? '✅ Prayed' : '⏳ Pending'}
          </span>
        </div>
        <h4>${p.name} (${p.city || '-'})</h4>
        <p style="font-size:14px; opacity:0.85;">
          📞 ${p.phone || '-'} | ✉️ ${p.email || '-'}
        </p>
        <p>${p.request_text}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          ${waNumber ? `
            <a href="https://wa.me/${waNumber}?text=${waMsg}" target="_blank"
               style="background:#25D366; color:#fff; padding:6px 12px; border-radius:6px; text-decoration:none; font-size:13px;">
               💬 WhatsApp
            </a>` : ''}

          ${p.email ? `
            <a href="mailto:${p.email}?subject=${mailSubject}&body=${mailBody}"
               style="background:#2563eb; color:#fff; padding:6px 12px; border-radius:6px; text-decoration:none; font-size:13px;">
               ✉️ Email
            </a>` : ''}

          <button onclick="markPrayed(${p.id}, '${isPrayed ? 'prayed' : 'pending'}')"
             style="background:${isPrayed ? '#16a34a' : '#d97706'}; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:13px;">
             ${isPrayed ? '↩️ Mark Pending' : '✅ Mark Prayed'}
          </button>

          <button onclick="deletePrayer(${p.id})" class="btn-danger"
             style="padding:6px 12px; border-radius:6px; font-size:13px;">
             🗑️ Delete
          </button>
        </div>
      </div>
    `;
  }).join('');
}

window.markPrayed = async (id, currentStatus) => {
  const newStatus = currentStatus === 'prayed' ? 'pending' : 'prayed';
  const { error } = await supabaseClient
    .from('prayer_requests')
    .update({ status: newStatus })
    .eq('id', id);

  if (error) return alert('Update Error: ' + error.message);
  loadAdminPrayers();
};

window.deletePrayer = async (id) => {
  if (!confirm('ఈ ప్రార్థన విజ్ఞప్తిని ఖచ్చితంగా డిలీట్ చేయాలా?')) return;
  const { error } = await supabaseClient
    .from('prayer_requests')
    .delete()
    .eq('id', id);

  if (error) return alert('Delete Error: ' + error.message);
  loadAdminPrayers();
};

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