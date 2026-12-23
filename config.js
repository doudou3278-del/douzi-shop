// Supabase connection for the DOUZI site.
// The publishable key is meant to be public; data is protected by the rules in setup.sql.
// Never put a secret / service_role key in this file.
window.DOUZI_CONFIG = {
  SUPABASE_URL: 'https://lzwtkybzneazxqcmkkyc.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_AQ_7hWUKCEF0zjXEze4gAQ_poHJtKoS'
};

// Saint Louis photos were replaced on Dec 24, 2026. Products saved in the database may still list the old
// file names, so those are swapped for the new photos here (duplicates removed).
window.DOUZI_IMAGES = list => {
  const NEW = {
    'img/front.jpg':'img/sl-front.jpg', 'img/front2.jpg':'img/sl-diorama.jpg',
    'img/side.jpg':'img/sl-back.jpg', 'img/box.jpg':'img/sl-front.jpg'
  };
  return [...new Set((Array.isArray(list) ? list : []).map(s => NEW[s] || s))];
};
