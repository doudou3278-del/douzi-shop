/* DOUZI Customs — shared code for every page (products, cards, countdowns, data loading). */
(function(){
const DZ = window.DZ = {};

/* ---------- outside libraries: never let a slow network (e.g. mainland China) freeze the page ---------- */
DZ.loadScripts = srcs => Promise.all(srcs.map(src => new Promise(done => {
  const t = document.createElement('script'); t.src = src; t.async = true;
  const timer = setTimeout(done, 4000);
  t.onload = t.onerror = () => { clearTimeout(timer); done(); };
  document.head.appendChild(t);
})));
DZ.libs = DZ.loadScripts(['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2']);

/* ---------- built-in products: shown to everyone; live data from the admin replaces them when reachable ---------- */
DZ.FALLBACK = [
  {id:'saint-louis-w1',title:'Saint Louis (Wave 1)',
   description:'Saint Louis minifigure, crafted with precision and care and printed on all six sides. Wave 1 includes two hair pieces, one of them an exclusive hair piece with an ahoge.',
   price:268,category:'Minifigs',condition:'New',grade:'A grade',status:'active',
   images:['img/card.jpg','img/sl-design.jpg','img/sl-front.jpg','img/sl-diorama.jpg','img/sl-back.jpg'],updated:1794442711160}
];
// Built-in figures that aren't in the database: `upcoming` ones have no buy link yet; without it they are on sale.
DZ.UPCOMING = [
  {id:'new-jersey',title:'New Jersey',price:330,category:'Minifigs',condition:'New',status:'active',no:'002',sort:1000,
   description:'Azur Lane New Jersey custom minifigure in her bunny outfit, printed on all six sides with a custom sculpted hair piece.',
   images:['img/nj-card.jpg','img/nj-design.jpg','img/nj-front.jpg','img/nj-diorama.jpg','img/nj-back.jpg','img/nj-side.jpg','img/sl-nj-duo.jpg']},
  {id:'raffaello',title:'Raffaello',category:'Minifigs',upcoming:'Mid-January 2027',approx:true,no:'003',
   description:'Azur Lane Raffaello custom minifigure, printed on all six sides, with a custom sculpted hair piece with gold horns, a white hat and a red ribbon. Gold eyes, white puffed sleeves with red ribbon crosses, black leotard with gold trim, Italian tricolor details and white thigh-high boots. Expected mid-January 2027; exact date to be announced.',
   images:['img/rf-card.jpg','img/raffaello-print.jpg','img/rf-front.jpg','img/rf-angle.jpg']}
];
DZ.CATS = ['All','Minifigs','Accessories','Other'];
DZ.products = DZ.FALLBACK.slice();
DZ.settings = {};

/* ---------- helpers ---------- */
const $ = DZ.$ = s => document.querySelector(s);
const esc = DZ.esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
DZ.safeSrc = s => (typeof s==='string' && /^(img\/|https:\/\/)/.test(s)) ? s : '';
const safeLink = s => { const m = typeof s==='string' && s.match(/https:\/\/[^\s"'<>]+/); return m ? m[0] : ''; };
DZ.fmt = n => '¥' + (Number(n)||0).toFixed(2);
DZ.TAOBAO_SHOP = 'https://shop253716956.taobao.com/';
// Taobao listing for each product (matched by id or title).
const TAOBAO_ITEMS = {
  'saint-louis-w1': 'https://item.taobao.com/item.htm?id=1111403481211',
  'saint louis (wave 1)': 'https://item.taobao.com/item.htm?id=1111403481211',
  'new-jersey': 'https://item.taobao.com/item.htm?id=1112521044602',
  'new jersey': 'https://item.taobao.com/item.htm?id=1112521044602'
};
const TAOBAO_SINCE = Date.parse('2026-12-26T13:00:00+08:00');
// 2.taobao.com is the address of another marketplace, so it doesn't count as Taobao.
DZ.taobaoLink = s => { const u = safeLink(s); return /^https:\/\/([a-z0-9-]+\.)*(taobao\.com|tmall\.com|tb\.cn)\//i.test(u) && !/^https:\/\/2\.taobao/i.test(u) ? u : ''; };
// A link saved in Merchant login is used only if the product was saved there after the move to Taobao;
// anything older points to a previous shop.
DZ.taobaoItem = p => {
  const saved = (p.updated||0) > TAOBAO_SINCE ? DZ.taobaoLink(p.buy_url) : '';
  return saved || TAOBAO_ITEMS[p.id] || TAOBAO_ITEMS[String(p.title||'').trim().toLowerCase()] || '';
};
// Shop address from Merchant login: only a real shop address counts, since older short links may lead to a previous shop.
DZ.shopLink = () => { const u = safeLink(DZ.settings.shop_url); return /^https:\/\/shop[a-z0-9-]*\.(m\.)?taobao\.com(\/|\?|$)/i.test(u) ? u : DZ.TAOBAO_SHOP; };
// B grade is discontinued: never show it, even if it is still saved in the database.
const retired = p => /^b\b/i.test(String(p.grade||'').trim()) || /\(b grade\)/i.test(p.title||'');
DZ.soonShort = u => /^tba$/i.test(u) ? 'Soon' : u.replace(/,? \d{4}$/,'');
DZ.link = p => 'product.html?id=' + encodeURIComponent(p.id);

// Products on sale plus upcoming figures that aren't in the database yet.
DZ.visible = () => {
  const norm=t=>String(t||'').trim().toLowerCase();
  const live=DZ.products.filter(p=>p.status!=='hidden' && !retired(p));
  return live.concat(DZ.UPCOMING.filter(u=>!live.some(p=>p.id===u.id||norm(p.title).startsWith(norm(u.title)))));
};
DZ.find = id => {
  const all=DZ.visible(), norm=t=>String(t||'').trim().toLowerCase();
  const hit=all.find(p=>String(p.id)===String(id)); if(hit) return hit;
  // a link made from a built-in product still works once the live data (with its own ids) has loaded
  const fb=DZ.FALLBACK.find(f=>f.id===id);
  return fb ? (all.find(p=>norm(p.title)===norm(fb.title)) || fb) : undefined;
};

// One product card (links to its own page).
DZ.card = p => {
  const im=(p.images||[]).map(DZ.safeSrc).filter(Boolean);
  const badge=p.upcoming?'Coming · '+esc(DZ.soonShort(p.upcoming)):[p.condition,p.grade].filter(Boolean).map(esc).join(' · ');
  const first = !im[0] ? '' : p.sheet
    ? `<img class="sheet" src="${esc(im[0])}" alt="${esc(p.title)}" loading="lazy">`
    : `<img src="${esc(im[0])}" alt="${esc(p.title)}" loading="lazy" onload="if(this.naturalWidth>this.naturalHeight*1.1)this.classList.add('wide')">`;
  return `<a class="card" href="${DZ.link(p)}">
    <div class="ph">
      ${badge?`<span class="badge ${/^b/i.test(p.grade||'')?'b':''}">${badge}</span>`:''}
      ${first}
      ${im[1]?`<img class="alt" src="${esc(im[1])}" alt="" loading="lazy" onload="if(this.naturalWidth>this.naturalHeight*1.1)this.classList.add('wide')">`:''}
    </div>
    <div class="meta">
      <div><div class="cat">${esc(p.category)}</div><h3>${esc(p.title)}</h3></div>
      <div class="price${p.upcoming?' soon':''}">${p.upcoming?(p.price?DZ.fmt(p.price):/^tba$/i.test(p.upcoming)?'Date TBA':esc(p.upcoming)):DZ.fmt(p.price)}</div>
    </div>
  </a>`;
};

/* ---------- live data (Supabase) ---------- */
const listeners = [];
DZ.onData = fn => { listeners.push(fn); fn(); };
DZ.libs.then(async () => {
  const cfg=window.DOUZI_CONFIG||{};
  if(!window.supabase||!cfg.SUPABASE_URL||cfg.SUPABASE_URL.includes('YOUR-')){ DZ.loaded=true; listeners.forEach(fn=>fn()); return; } // keep built-in products
  try{
    const sb=DZ.sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    const [p,s]=await Promise.all([
      sb.from('products').select('*').eq('status','active').order('sort',{ascending:true}).order('updated_at',{ascending:false}),
      sb.from('settings').select('*').eq('id',1).maybeSingle()
    ]);
    if(!s.error && s.data){ DZ.settings.shop_url=s.data.xianyu_url||''; }
    if(!p.error && Array.isArray(p.data)){
      DZ.products=p.data.map(r=>({...r,price:Number(r.price),updated:Date.parse(r.updated_at)||0,images:window.DOUZI_IMAGES(r.images)}));
    }
  }catch(e){ console.warn('Supabase load failed, showing built-in products',e); }
  DZ.loaded=true; listeners.forEach(fn=>fn());
  logVisit();
});

/* ---------- visit counter: one anonymous visit per browser session (table: visits) ---------- */
function logVisit(){
  try{
    if(!DZ.sb || sessionStorage.getItem('douzi_logged')) return;
    sessionStorage.setItem('douzi_logged','1');
    let vid=localStorage.getItem('douzi_vid');
    if(!vid){ vid=crypto.randomUUID(); localStorage.setItem('douzi_vid',vid); }
    DZ.sb.from('visits').insert({visitor_id:vid,path:location.pathname.slice(0,200),referrer:document.referrer.slice(0,500)}).then(()=>{},()=>{});
  }catch(e){ /* never break the page over analytics */ }
}

/* ---------- countdown boxes ---------- */
DZ.countdown = (el, dropISO, onLive) => {
  if(!el) return;
  const DROP=Date.parse(dropISO), cells={};
  el.querySelectorAll('[data-u]').forEach(b=>cells[b.dataset.u]=b);
  const pad=n=>String(n).padStart(2,'0');
  (function tick(){
    const ms=DROP-Date.now();
    if(ms<=0){ el.classList.add('live'); onLive&&onLive(); return; }
    const s=Math.floor(ms/1000);
    cells.d.textContent=pad(Math.floor(s/86400)); cells.h.textContent=pad(Math.floor(s%86400/3600));
    cells.m.textContent=pad(Math.floor(s%3600/60)); cells.s.textContent=pad(s%60);
    setTimeout(tick,1000-(Date.now()%1000));
  })();
};
DZ.DROPS = { wave1:'2026-12-25T00:00:00+08:00' };

/* ---------- scroll reveals ---------- */
let io;
DZ.startReveals = () => {
  if(io) return;
  if(!('IntersectionObserver' in window)){ document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in')); return; }
  io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }),{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
};
DZ.observe = root => { if(io) root.querySelectorAll('.reveal:not(.in)').forEach(el=>io.observe(el)); };

/* ---------- ticker ---------- */
DZ.ticker = () => {
  const t=$('#tick'); if(!t) return;
  t.innerHTML=Array(2).fill(['Custom Minifigs','Six-Side Printing','Small Batches','Saint Louis','New Jersey','Raffaello','Designed by Douzi']
    .map((x,i)=>`<span${i%2?' class="o"':''}>${x}</span><i>✦</i>`).join('')).join('');
};

/* ---------- full-screen menu (same on every page) ---------- */
const PAGES=[['index.html','Home'],['shop.html','Shop'],['coming-soon.html','Coming Soon'],['studio.html','Studio'],['faq.html','FAQ'],['contact.html','Contact']];
DZ.menu = () => {
  const btn=$('.menu-btn'); if(!btn) return;
  const here=(location.pathname.split('/').pop()||'index.html');
  const m=document.createElement('div'); m.className='menu'; m.id='menu'; m.setAttribute('aria-hidden','true');
  m.innerHTML=`<nav class="menu-links">${PAGES.map(([h,t],i)=>`<a href="${h}"${h===here?' class="on" aria-current="page"':''}><i>${String(i+1).padStart(2,'0')}</i><span>${t}</span></a>`).join('')}</nav>
    <div class="menu-foot"><a href="${esc(DZ.TAOBAO_SHOP)}" target="_blank" rel="noopener">淘宝 Taobao shop ↗</a><a href="mailto:douzicustoms@outlook.com">douzicustoms@outlook.com</a><span>Crafted with precision and care</span></div>`;
  document.body.appendChild(m);
  const set=open=>{ document.body.classList.toggle('menu-open',open); btn.setAttribute('aria-expanded',open); m.setAttribute('aria-hidden',!open); btn.querySelector('span').textContent=open?'Close':'Menu'; };
  btn.addEventListener('click',()=>set(!document.body.classList.contains('menu-open')));
  m.addEventListener('click',e=>{ if(e.target.closest('a')) set(false); });
  addEventListener('keydown',e=>{ if(e.key==='Escape') set(false); });
};

/* ---------- giant words that fill their line (hero + footer) ---------- */
DZ.fit = () => document.querySelectorAll('[data-fit]').forEach(el=>{
  el.style.fontSize='100px';
  const w=el.parentElement.clientWidth, sw=el.scrollWidth;
  if(!sw) return;
  let fs=100*w/sw*(+el.dataset.fit||1);
  if(el.dataset.maxvh) fs=Math.min(fs,innerHeight*el.dataset.maxvh);
  el.style.fontSize=fs+'px';
  el.parentElement.style.setProperty('--wf',fs+'px');
});
addEventListener('resize',()=>DZ.fit());
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>DZ.fit());

/* ---------- drag-to-scroll photo strips (mouse; touch scrolls natively) ---------- */
DZ.dragScroll = () => document.querySelectorAll('.gal-track').forEach(t=>{
  let x0=0, s0=0, down=false, moved=false;
  t.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse') return; down=true; moved=false; x0=e.clientX; s0=t.scrollLeft; t.classList.add('drag'); });
  addEventListener('pointermove',e=>{ if(!down) return; const dx=e.clientX-x0; if(Math.abs(dx)>3) moved=true; t.scrollLeft=s0-dx; });
  addEventListener('pointerup',()=>{ down=false; t.classList.remove('drag'); });
  t.addEventListener('click',e=>{ if(moved){ e.preventDefault(); moved=false; } },true);
});

document.addEventListener('DOMContentLoaded',()=>{ DZ.ticker(); DZ.menu(); DZ.fit(); DZ.dragScroll(); DZ.startReveals(); });
})();
