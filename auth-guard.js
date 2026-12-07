(function () {
  'use strict';

  var current = location.pathname + location.search + location.hash;
  var target = './auth.html?next=' + encodeURIComponent(current);

  function deny() {
    location.replace(target);
  }

  function allow() {
    document.documentElement.style.visibility = 'visible';
    document.documentElement.removeAttribute('data-auth-check');
    window.dispatchEvent(new Event('azi:auth-ready'));
  }

  document.documentElement.style.visibility = 'hidden';
  document.documentElement.setAttribute('data-auth-check', 'pending');

  var cfg = window.AZI_SUPABASE_CONFIG;
  if (!window.supabase || !cfg || !cfg.url || !cfg.anonKey) {
    deny();
    return;
  }

  try {
    var client = window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });

    // Verify the session with Supabase Auth; do not trust a locally cached
    // session alone for access to protected pages.
    client.auth.getUser().then(function (result) {
      var user = result && result.data && result.data.user;
      var confirmedAt = user && (user.email_confirmed_at || user.confirmed_at);

      if (result.error || !user || !user.id || !user.email || !confirmedAt) {
        deny();
        return;
      }

      allow();
    }).catch(deny);
  } catch (error) {
    deny();
  }
})();
