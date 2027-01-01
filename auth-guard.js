async function requireLogin() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) {
    // User login kakapothe, login page ki pampi malli ee page ke thirigi vachela redirect URL set chesthundhi
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    window.location.href = `auth.html?next=${encodeURIComponent(currentPage)}`;
  }
}

requireLogin();