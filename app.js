// ════════════════════════════════════════════════════════
//  app.js — Isla Margarita Bienes y Raíces  v4
//  Key design: renderProps/renderGallery are SYNCHRONOUS
//  (no translation on cards → instant render, no timeouts)
// ════════════════════════════════════════════════════════

// ── DEFAULT DATA ──────────────────────────────────────────────────
const DEFAULT_SITE = {
  nombre: 'Isla Margarita', tagline: 'Bienes y Raíces',
  hero_titulo: 'Tu paraíso te espera en', hero_titulo_em: 'Margarita',
  hero_subtitulo: 'Encuentra la propiedad perfecta en la perla del Caribe venezolano.',
  hero_img: 'img/hero.png', hero_video: '',
  nosotros_texto: 'Somos la inmobiliaria de referencia en la Isla de Margarita, especializados en conectar personas con propiedades únicas frente al mar Caribe.',
  nosotros_img: 'img/prop1.png',
  whatsapp: '+58 414 000 0000', email: 'info@islamargarita.com',
  telefono: '+58 295 000 0000', direccion: 'Porlamar, Isla de Margarita, Venezuela',
  instagram: '#', facebook: '#', parallax_img: 'img/hero.png',
  password: 'admin123'
};

const DEFAULT_PROPS = [
  { id:1, titulo:'Villa Frente al Mar – Playa El Agua', ubicacion:'Playa El Agua, Margarita', tipo:'venta', precio:'$285,000', moneda:'USD', hab:4, banos:3, m2:320,
    desc:'Espectacular villa privada con acceso directo a la playa. Piscina infinita con vista al Caribe, cocina gourmet, terraza panorámica y jardín tropical.',
    images:['img/prop1.png'], videos:[] },
  { id:2, titulo:'Apartamento Panorámico – Pampatar', ubicacion:'Pampatar, Margarita', tipo:'venta', precio:'$120,000', moneda:'USD', hab:3, banos:2, m2:150,
    desc:'Luminoso apartamento en piso alto con vistas de 180° al Caribe. Totalmente amueblado, balcón amplio y estacionamiento cubierto.',
    images:['img/prop2.png'], videos:[] },
  { id:3, titulo:'Casa de Playa – La Restinga', ubicacion:'La Restinga, Margarita', tipo:'alquiler', precio:'$1,800/mes', moneda:'USD', hab:2, banos:2, m2:95,
    desc:'Encantadora casa de playa rodeada de naturaleza. Arquitectura caribeña con toques modernos. Acceso al parque nacional La Restinga.',
    images:['img/prop3.png'], videos:[] }
];

const DEFAULT_GALLERY = [
  { id:1, titulo:'Playa El Agua', categoria:'Playa',
    desc:'Una de las playas más famosas de Venezuela, con 4 km de arena blanca y aguas cristalinas perfectas para el baño.',
    images:['img/hero.png'], videos:[] },
  { id:2, titulo:'Pampatar', categoria:'Cultura',
    desc:'Histórico pueblo costero con el Castillo de San Carlos Borromeo y un animado malecón lleno de vida.',
    images:['img/prop2.png'], videos:[] },
  { id:3, titulo:'Parque Nacional La Restinga', categoria:'Naturaleza',
    desc:'Lagunas de manglares declaradas patrimonio natural. Un paraíso para la observación de aves.',
    images:['img/prop3.png'], videos:[] }
];

// ── DATA MIGRATION ────────────────────────────────────────────────
function migrateProp(p) {
  if (!Array.isArray(p.images)) {
    p.images = [p.img, p.img2, p.img3].filter(Boolean);
    delete p.img; delete p.img2; delete p.img3;
  }
  if (!Array.isArray(p.videos)) { p.videos = p.video ? [p.video] : []; delete p.video; }
  return p;
}
function migrateGal(g) {
  if (!Array.isArray(g.images)) { g.images = g.img ? [g.img] : []; delete g.img; }
  if (!Array.isArray(g.videos)) { g.videos = g.video ? [g.video] : []; delete g.video; }
  return g;
}

// ── STATE — safe load with fallback to defaults ──────────────────
function safeLoadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) && typeof parsed !== 'object') return fallback;
    return parsed;
  } catch(e) { return fallback; }
}

let siteData     = safeLoadJSON('mg_site', null)   || DEFAULT_SITE;
let rawProps     = safeLoadJSON('mg_props', null);
let rawGallery   = safeLoadJSON('mg_gallery', null);
let props        = (rawProps   && rawProps.length   ? rawProps   : DEFAULT_PROPS).map(migrateProp);
let galleryItems = (rawGallery && rawGallery.length ? rawGallery : DEFAULT_GALLERY).map(migrateGal);
let editId       = null;
let editGalId    = null;
let currentFilter= 'todos';
let isLoggedIn   = false;
let propFormImages=[], propFormVideos=[], galFormImages=[], galFormVideos=[];

function save() {
  try {
    localStorage.setItem('mg_site',    JSON.stringify(siteData));
    localStorage.setItem('mg_props',   JSON.stringify(props));
    localStorage.setItem('mg_gallery', JSON.stringify(galleryItems));
  } catch(e) { showToast('⚠️ Almacenamiento lleno. Las imágenes en Base64 son muy pesadas. Intenta reducir las imágenes.'); }
}

// ── HELPERS ───────────────────────────────────────────────────────
function $id(id)     { return document.getElementById(id); }
function safeText(id,v){ const el=$id(id); if(el) el.textContent=v||''; }
function safeHTML(id,v){ const el=$id(id); if(el) el.innerHTML=v||''; }
function getCover(item){ return (item.images&&item.images.length) ? item.images[0] : 'img/hero.png'; }
function mediaCount(item){ return ((item.images||[]).length)+((item.videos||[]).length); }
function stripHtml(h){ return h ? h.replace(/<[^>]*>/g,'') : ''; }

// ── DARK MODE ─────────────────────────────────────────────────────
let darkMode = localStorage.getItem('mg_dark') === '1';
function applyTheme() {
  document.documentElement.setAttribute('data-theme', darkMode?'dark':'light');
  const btn=$id('theme-toggle'); if(btn) btn.textContent = darkMode?'☀️':'🌙';
}
$id('theme-toggle').addEventListener('click', () => {
  darkMode = !darkMode;
  localStorage.setItem('mg_dark', darkMode?'1':'0');
  applyTheme();
});

// ── NAV ───────────────────────────────────────────────────────────
window.addEventListener('scroll', () => {
  $id('main-nav').classList.toggle('scrolled', window.scrollY > 60);
});
$id('hamburger').addEventListener('click',    ()=>$id('mobile-menu').classList.add('open'));
$id('mobile-close').addEventListener('click', ()=>$id('mobile-menu').classList.remove('open'));
document.querySelectorAll('#mobile-menu a').forEach(a=>a.addEventListener('click',()=>$id('mobile-menu').classList.remove('open')));
$id('lang-select').addEventListener('change', function(){ setLang(this.value); });

// ── BRAND / HERO ──────────────────────────────────────────────────
function applyBrand() {
  ['nav-brand','footer-brand','footer-copy'].forEach(id=>safeText(id,siteData.nombre));
  safeText('nav-tagline', siteData.tagline);
  safeHTML('hero-titulo', `${siteData.hero_titulo} <em>${siteData.hero_titulo_em}</em>`);
  safeText('hero-subtitulo', siteData.hero_subtitulo);
  safeText('about-text', siteData.nosotros_texto);
  const ai=$id('about-img'); if(ai) ai.src=siteData.nosotros_img;
  safeText('footer-email', siteData.email);
  safeText('footer-tel',   siteData.telefono);
  safeText('footer-dir',   siteData.direccion);
  safeText('contact-wa-text',    siteData.whatsapp);
  safeText('contact-email-text', siteData.email);
  safeText('contact-tel-text',   siteData.telefono);
  safeText('contact-dir-text',   siteData.direccion);
  const waA=$id('contact-wa'); if(waA) waA.href='https://wa.me/'+siteData.whatsapp.replace(/\D/g,'');
  const ig=$id('footer-ig'); if(ig) ig.href=siteData.instagram||'#';
  const fb=$id('footer-fb'); if(fb) fb.href=siteData.facebook||'#';
  document.title = siteData.nombre+' – Bienes y Raíces en Margarita';
  const vid=$id('hero-video'), img=$id('hero-fallback');
  if(siteData.hero_video){ vid.style.display='block'; vid.src=siteData.hero_video; }
  else vid.style.display='none';
  if(img) img.style.backgroundImage=`url("${siteData.hero_img}")`;
  const par=$id('parallax-img'); if(par) par.style.backgroundImage=`url("${siteData.parallax_img}")`;
}

// ── REVEAL ────────────────────────────────────────────────────────
function setupReveal() {
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(entries=>{
      entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold:0.05, rootMargin:'0px 0px -20px 0px' });
    document.querySelectorAll('.reveal:not(.visible)').forEach(el=>obs.observe(el));
  }
  // Fallback: show all after 1.5s if observer hasn't fired
  setTimeout(()=>{
    document.querySelectorAll('.reveal:not(.visible)').forEach(el=>el.classList.add('visible'));
  }, 1500);
}

// ══════════════════════════════════════════════════════════════════
//  RENDER PROPERTIES — SYNCHRONOUS (no await/translation on cards)
// ══════════════════════════════════════════════════════════════════
function renderProps() {
  const grid = $id('props-grid');
  if (!grid) return;

  const filtered = currentFilter==='todos' ? props : props.filter(p=>p.tipo===currentFilter);
  if (!filtered.length) {
    grid.innerHTML = `<div class="no-props"><h3>No hay propiedades</h3><p>Agrega propiedades desde el panel de administración.</p></div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => {
    const cover   = getCover(p);
    const cnt     = mediaCount(p);
    const tipoBadge = p.tipo==='alquiler' ? 'Alquiler' : 'Venta';
    const desc    = stripHtml(p.desc||'').slice(0,140);
    return `
      <div class="prop-card" onclick="openModal(${p.id})">
        <div class="prop-img-wrap">
          <img src="${cover}" alt="${p.titulo}" loading="lazy" onerror="this.src='img/hero.png'">
          <span class="prop-badge${p.tipo==='alquiler'?' alquiler':''}">${tipoBadge}</span>
          ${cnt>1?`<span class="prop-media-count">📷 ${cnt}</span>`:''}
        </div>
        <div class="prop-body">
          <div class="prop-location">📍 ${p.ubicacion}</div>
          <h3 class="prop-title">${p.titulo}</h3>
          <p class="prop-desc">${desc}</p>
          <div class="prop-features">
            ${p.hab   ? `<span class="prop-feat">🛏 ${p.hab} habitaciones</span>` : ''}
            ${p.banos ? `<span class="prop-feat">🚿 ${p.banos} baños</span>` : ''}
            ${p.m2    ? `<span class="prop-feat">📐 ${p.m2} m²</span>` : ''}
          </div>
          <div class="prop-footer">
            <div class="prop-price">${p.precio} <small>${p.moneda}</small></div>
            <span class="prop-link">Ver más →</span>
          </div>
        </div>
      </div>`;
  }).join('');
  setupReveal();
}

// Property filter buttons — use data-propfilter to avoid conflict with gallery filters
document.querySelectorAll('#props-filters .filter-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('#props-filters .filter-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter || 'todos';
    renderProps();
  });
});

// ── PROPERTY MODAL CAROUSEL ───────────────────────────────────────
let carIdx=0, carSlides=[];

function buildSlides(p) {
  const s=[];
  (p.images||[]).forEach(src=>s.push({type:'image',src}));
  (p.videos||[]).forEach(src=>{
    const yt=src.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
    if(yt) s.push({type:'youtube',src:`https://www.youtube.com/embed/${yt[1]}`});
    else   s.push({type:'video',src});
  });
  if(!s.length) s.push({type:'image',src:'img/hero.png'});
  return s;
}

function renderCarousel(slides) {
  carSlides=slides; carIdx=0;
  const track=$id('modal-carousel-track');
  if(!track) return;
  track.innerHTML = slides.map(sl=>{
    if(sl.type==='image')   return `<div class="modal-carousel-slide"><img src="${sl.src}" alt="" onerror="this.src='img/hero.png'"></div>`;
    if(sl.type==='youtube') return `<div class="modal-carousel-slide"><iframe src="${sl.src}" allowfullscreen></iframe></div>`;
    return `<div class="modal-carousel-slide"><video controls src="${sl.src}"></video></div>`;
  }).join('');
  track.style.transform='translateX(0)';
  const ctr=$id('modal-carousel-counter'); if(ctr) ctr.textContent=`1 / ${slides.length}`;
  const dots=$id('modal-carousel-dots');
  if(dots) dots.innerHTML=slides.map((_,i)=>`<button class="modal-carousel-dot${i===0?' active':''}" onclick="carouselGo(${i})"></button>`).join('');
  const show=slides.length>1;
  document.querySelectorAll('.modal-carousel-btn').forEach(b=>b.style.display=show?'flex':'none');
  if(dots) dots.style.display=show?'flex':'none';
}

function carouselGoTo(i) {
  carIdx=(i+carSlides.length)%carSlides.length;
  const track=$id('modal-carousel-track');
  if(track) track.style.transform=`translateX(-${carIdx*100}%)`;
  const ctr=$id('modal-carousel-counter'); if(ctr) ctr.textContent=`${carIdx+1} / ${carSlides.length}`;
  document.querySelectorAll('.modal-carousel-dot').forEach((d,idx)=>d.classList.toggle('active',idx===carIdx));
}

function carouselPrev() { carouselGoTo(carIdx-1); }
function carouselNext() { carouselGoTo(carIdx+1); }
function carouselGo(i)  { carouselGoTo(i); }

function openModal(id) {
  const p=props.find(x=>x.id===id); if(!p) return;
  renderCarousel(buildSlides(p));
  const tipoEl=$id('modal-tipo');
  if(tipoEl){ tipoEl.textContent=p.tipo==='alquiler'?'Alquiler':'Venta'; tipoEl.className='modal-badge tipo'+(p.tipo==='alquiler'?' alquiler':''); }
  safeText('modal-ubicacion', p.ubicacion);
  safeText('modal-title',  p.titulo);
  safeText('modal-price',  p.precio+' '+p.moneda);
  safeText('modal-hab',    p.hab  ?`🛏 ${p.hab} habitaciones`:'');
  safeText('modal-banos',  p.banos?`🚿 ${p.banos} baños`:'');
  safeText('modal-m2',     p.m2   ?`📐 ${p.m2} m²`:'');
  const descEl=$id('modal-desc'); if(descEl) descEl.innerHTML=p.desc||'';
  const waEl=$id('modal-wa');
  if(waEl){ waEl.href=`https://wa.me/${siteData.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent('Hola, me interesa: '+p.titulo+' ('+p.precio+')')}`; waEl.textContent='📱 Consultar por WhatsApp'; }
  const fbEl=$id('modal-form-btn'); if(fbEl) fbEl.textContent='✉️ Enviar Formulario';
  $id('prop-modal').classList.add('open');
  document.body.style.overflow='hidden';
}

function closeModal() {
  $id('prop-modal').classList.remove('open');
  document.body.style.overflow='';
  document.querySelectorAll('#modal-carousel-track video').forEach(v=>v.pause());
}

$id('prop-modal').addEventListener('click', e=>{ if(e.target===$id('prop-modal')) closeModal(); });

// ══════════════════════════════════════════════════════════════════
//  RENDER GALLERY — SYNCHRONOUS with category filter
// ══════════════════════════════════════════════════════════════════
let currentGalFilter = 'todos';

function renderGallery() {
  const grid=$id('gallery-grid');
  if(!grid) return;

  const filtered = currentGalFilter==='todos'
    ? galleryItems
    : galleryItems.filter(g => (g.categoria||'').toLowerCase() === currentGalFilter.toLowerCase());

  if(!filtered.length){
    grid.innerHTML='<p style="color:var(--muted);text-align:center;padding:40px;grid-column:1/-1">No hay lugares en esta categoría. Agrega lugares desde el panel admin.</p>';
    return;
  }
  grid.innerHTML = filtered.map(g=>{
    const cover=getCover(g);
    const cnt=mediaCount(g);
    return `
      <div class="gallery-card" onclick="openGalleryModal(${g.id})">
        <div class="gallery-cover">
          <img src="${cover}" alt="${g.titulo}" loading="lazy" onerror="this.src='img/hero.png'">
          <div class="gallery-cover-overlay">
            <div class="gallery-cover-info">
              <div class="gallery-cover-category">${g.categoria||''}</div>
              <h3 class="gallery-cover-title">${g.titulo}</h3>
              <p class="gallery-cover-desc">${g.desc||''}</p>
            </div>
          </div>
          ${cnt>1?`<span class="gallery-cover-count">📷 ${cnt} medios</span>`:''}
        </div>
      </div>`;
  }).join('');
}

// Gallery filter buttons
document.querySelectorAll('#gallery-filters .filter-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('#gallery-filters .filter-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    currentGalFilter = btn.dataset.gfilter;
    renderGallery();
  });
});

// ── GALLERY FULLSCREEN MODAL ──────────────────────────────────────
let galIdx=0, galMedia=[];

function buildGalMedia(g) {
  const m=[];
  (g.images||[]).forEach(src=>m.push({type:'image',src}));
  (g.videos||[]).forEach(src=>{
    const yt=src.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
    if(yt) m.push({type:'youtube',src:`https://www.youtube.com/embed/${yt[1]}`});
    else m.push({type:'video',src});
  });
  if(!m.length) m.push({type:'image',src:'img/hero.png'});
  return m;
}

function renderGalSlide(i) {
  const m=galMedia[i];
  const el=$id('gallery-modal-media');
  if(!el) return;
  if(m.type==='image')   el.innerHTML=`<img src="${m.src}" alt="">`;
  else if(m.type==='video') el.innerHTML=`<video controls autoplay src="${m.src}"></video>`;
  else                    el.innerHTML=`<iframe src="${m.src}" allowfullscreen></iframe>`;
  const cap=$id('gallery-modal-caption'); if(cap) cap.textContent=`${i+1} / ${galMedia.length}`;
  document.querySelectorAll('.gallery-modal-dot').forEach((d,idx)=>d.classList.toggle('active',idx===i));
}

function galGoTo(i) {
  const el=$id('gallery-modal-media');
  if(el){ el.querySelectorAll('video').forEach(v=>v.pause()); }
  galIdx=(i+galMedia.length)%galMedia.length;
  renderGalSlide(galIdx);
}

function galleryModalPrev()  { galGoTo(galIdx-1); }
function galleryModalNext()  { galGoTo(galIdx+1); }
function galModalGo(i)       { galGoTo(i); }

function openGalleryModal(id) {
  const g=galleryItems.find(x=>x.id===id); if(!g) return;
  galMedia=buildGalMedia(g); galIdx=0;
  safeText('gallery-modal-title', g.titulo);
  const dots=$id('gallery-modal-dots');
  if(dots) dots.innerHTML=galMedia.map((_,i)=>`<button class="gallery-modal-dot${i===0?' active':''}" onclick="galModalGo(${i})"></button>`).join('');
  const show=galMedia.length>1;
  document.querySelectorAll('.gallery-modal-nav').forEach(b=>b.style.display=show?'flex':'none');
  if(dots) dots.style.display=show?'flex':'none';
  renderGalSlide(0);
  $id('gallery-modal').classList.add('open');
  document.body.style.overflow='hidden';
}

function closeGalleryModal() {
  const el=$id('gallery-modal-media');
  if(el){ el.querySelectorAll('video').forEach(v=>v.pause()); el.innerHTML=''; }
  $id('gallery-modal').classList.remove('open');
  document.body.style.overflow='';
}

$id('gallery-modal').addEventListener('click',e=>{ if(e.target===$id('gallery-modal')) closeGalleryModal(); });

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){ closeModal(); closeGalleryModal(); }
  if($id('prop-modal').classList.contains('open')){
    if(e.key==='ArrowLeft') carouselPrev();
    if(e.key==='ArrowRight') carouselNext();
  }
  if($id('gallery-modal').classList.contains('open')){
    if(e.key==='ArrowLeft') galleryModalPrev();
    if(e.key==='ArrowRight') galleryModalNext();
  }
});

// ── CONTACT FORM ──────────────────────────────────────────────────
$id('contact-form').addEventListener('submit', function(e){
  e.preventDefault();
  const nombre  = this.querySelector('[name=nombre]').value||'';
  const mensaje = this.querySelector('[name=mensaje]').value||'';
  window.open(`https://wa.me/${siteData.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(`Hola, soy ${nombre}. ${mensaje}`)}`, '_blank');
  const ok=$id('form-success');
  if(ok){ ok.textContent='¡Mensaje enviado! Te contactaremos pronto.'; ok.style.display='block'; }
  this.reset();
  setTimeout(()=>{ if(ok) ok.style.display='none'; }, 4000);
});

// ── RICH TEXT ─────────────────────────────────────────────────────
function richCmd(cmd,val) {
  document.execCommand(cmd,false,val||null);
  const ed=$id('pf_desc'); if(ed) ed.focus();
}

// ── TOAST ─────────────────────────────────────────────────────────
function showToast(msg) {
  let el=document.getElementById('toast');
  if(!el){ el=document.createElement('div'); el.id='toast'; document.body.appendChild(el); }
  el.textContent=msg; el.style.opacity='1';
  clearTimeout(el._t); el._t=setTimeout(()=>el.style.opacity='0', 3000);
}

// ── ADMIN OPEN/CLOSE ──────────────────────────────────────────────
$id('admin-fab').addEventListener('click',   openAdmin);
$id('admin-close').addEventListener('click', closeAdmin);
$id('admin-panel').addEventListener('click', e=>{ if(e.target===$id('admin-panel')) closeAdmin(); });

function openAdmin() {
  const lock=SEC.isLockedOut();
  if(lock){ showLogin(); SEC.startLockoutCountdown(lock); }
  else if(!isLoggedIn) showLogin();
  else showAdminMain();
  $id('admin-panel').classList.add('open');
}
function closeAdmin() { $id('admin-panel').classList.remove('open'); }
function showLogin() { $id('admin-login').style.display='flex'; $id('admin-main').style.display='none'; }
function showAdminMain() {
  $id('admin-login').style.display='none'; $id('admin-main').style.display='block';
  fillSiteForm(); renderAdminPropList(); renderAdminGalList(); showSection('site');
}

$id('login-btn').addEventListener('click', async()=>{
  if(SEC.isLockedOut()){ SEC.startLockoutCountdown(SEC.isLockedOut()); return; }
  const pw=$id('admin-pw').value;
  const ok=await SEC.checkPassword(pw);
  if(ok){
    isLoggedIn=true; SEC.clearAttempts(); SEC.startSession();
    $id('login-error').style.display='none'; showAdminMain();
  } else {
    const a=SEC.recordFailure();
    const err=$id('login-error'); err.style.display='block';
    err.textContent=`❌ Contraseña incorrecta. Intentos restantes: ${Math.max(0,SEC.MAX_ATTEMPTS-a.count)}`;
    if(SEC.isLockedOut()) SEC.startLockoutCountdown(SEC.isLockedOut());
  }
});
$id('admin-pw').addEventListener('keydown', e=>{ if(e.key==='Enter') $id('login-btn').click(); });

document.querySelectorAll('.admin-tab').forEach(tab=>{
  tab.addEventListener('click',()=>{
    document.querySelectorAll('.admin-tab').forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    showSection(tab.dataset.section);
  });
});

function showSection(s) {
  document.querySelectorAll('.admin-section').forEach(el=>el.style.display='none');
  const el=$id('admin-sec-'+s); if(el) el.style.display='block';
}

// ── SITE SETTINGS ─────────────────────────────────────────────────
function fillSiteForm() {
  ['nombre','tagline','hero_titulo','hero_titulo_em','hero_subtitulo','nosotros_texto','whatsapp','email','telefono','direccion','instagram','facebook'].forEach(k=>{
    const el=$id('ad_'+k); if(el) el.value=siteData[k]||'';
  });
  const hp=$id('ad_hero_img_preview'); if(hp&&siteData.hero_img){ hp.src=siteData.hero_img; hp.classList.add('has-img','show'); }
  const ap=$id('ad_about_img_preview'); if(ap&&siteData.nosotros_img){ ap.src=siteData.nosotros_img; ap.classList.add('has-img'); }
  const pp=$id('ad_parallax_preview'); if(pp&&siteData.parallax_img){ pp.src=siteData.parallax_img; pp.classList.add('has-img'); }
}

$id('btn-save-site').addEventListener('click', async()=>{
  ['nombre','tagline','hero_titulo','hero_titulo_em','hero_subtitulo','nosotros_texto','whatsapp','email','telefono','direccion','instagram','facebook'].forEach(k=>{
    const el=$id('ad_'+k); if(el) siteData[k]=el.value;
  });
  const np=($id('ad_password').value||'').trim();
  if(np.length>=4){ await SEC.hashAndStore(np); siteData.password=np; $id('ad_password').value=''; }
  save(); applyBrand(); applyLang();
  showToast('✅ Configuración guardada');
});

function setupFileInput(inputId, previewId, cb) {
  const inp=$id(inputId); if(!inp) return;
  inp.addEventListener('change',function(){
    const f=this.files[0]; if(!f) return;
    if(f.size>15*1024*1024){ showToast('⚠️ Imagen muy grande (máx. 15MB)'); return; }
    const r=new FileReader();
    r.onload=e=>{ const prev=$id(previewId); if(prev){ prev.src=e.target.result; prev.classList.add('has-img','show'); } cb(e.target.result); };
    r.readAsDataURL(f);
  });
}
setupFileInput('ad_hero_img_file',  'ad_hero_img_preview',  d=>{ siteData.hero_img=d; });
setupFileInput('ad_about_img_file', 'ad_about_img_preview', d=>{ siteData.nosotros_img=d; });
setupFileInput('ad_parallax_file',  'ad_parallax_preview',  d=>{ siteData.parallax_img=d; });
const hvInp=$id('ad_hero_video_file');
if(hvInp) hvInp.addEventListener('change',function(){
  const f=this.files[0]; if(!f) return;
  const r=new FileReader(); r.onload=e=>{ siteData.hero_video=e.target.result; showToast('🎬 Video cargado'); }; r.readAsDataURL(f);
});

// ── DYNAMIC MEDIA LIST ────────────────────────────────────────────
function renderMediaList(containerId, arr, type, delFnName) {
  const el=$id(containerId); if(!el) return;
  if(!arr.length){ el.innerHTML='<p class="admin-media-empty" style="font-size:.8rem;color:var(--muted);padding:8px 0">Sin medios añadidos.</p>'; return; }
  el.innerHTML=arr.map((src,i)=>{
    const yt=typeof src==='string'&&src.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
    let thumb='';
    if(type==='image') thumb=`<img src="${src}" onerror="this.src='img/hero.png'">`;
    else if(yt) thumb=`<img src="https://img.youtube.com/vi/${yt[1]}/mqdefault.jpg"><span class="admin-media-video-badge">▶ YT</span>`;
    else thumb=`<video src="${src}"></video><span class="admin-media-video-badge">▶</span>`;
    return `<div class="admin-media-item">${thumb}<button class="admin-media-del" onclick="${delFnName}(${i})">✕</button></div>`;
  }).join('');
}

function pickFiles(inputId, arr, listId, type, delFnName) {
  const inp=$id(inputId); if(!inp) return;
  inp.click();
  inp.onchange=function(){
    const files=[...this.files]; this.value='';
    files.forEach(f=>{
      if(f.size>50*1024*1024){ showToast('⚠️ Archivo muy grande (máx. 50MB)'); return; }
      const r=new FileReader();
      r.onload=e=>{ arr.push(e.target.result); renderMediaList(listId,arr,type,delFnName); };
      r.readAsDataURL(f);
    });
  };
}

// ── PROPERTY CRUD ─────────────────────────────────────────────────
window.delPropImg=i=>{ propFormImages.splice(i,1); renderMediaList('pf-images-list',propFormImages,'image','delPropImg'); };
window.delPropVid=i=>{ propFormVideos.splice(i,1); renderMediaList('pf-videos-list',propFormVideos,'video','delPropVid'); };

function clearPropForm() {
  propFormImages=[]; propFormVideos=[]; editId=null;
  ['titulo','ubicacion','precio','hab','banos','m2'].forEach(k=>{ const el=$id('pf_'+k); if(el) el.value=''; });
  const t=$id('pf_tipo'); if(t) t.value='venta';
  const m=$id('pf_moneda'); if(m) m.value='USD';
  const d=$id('pf_desc'); if(d) d.innerHTML='';
  renderMediaList('pf-images-list',[],  'image','delPropImg');
  renderMediaList('pf-videos-list',[],  'video','delPropVid');
  safeText('admin-prop-form-title','Nueva Propiedad');
  showSection('form');
}
function fillPropForm(p) {
  propFormImages=[...(p.images||[])]; propFormVideos=[...(p.videos||[])]; editId=p.id;
  ['titulo','ubicacion','tipo','precio','moneda','hab','banos','m2'].forEach(k=>{ const el=$id('pf_'+k); if(el) el.value=p[k]||''; });
  const d=$id('pf_desc'); if(d) d.innerHTML=p.desc||'';
  renderMediaList('pf-images-list',propFormImages,'image','delPropImg');
  renderMediaList('pf-videos-list',propFormVideos,'video','delPropVid');
  safeText('admin-prop-form-title','Editar Propiedad');
  showSection('form');
}

$id('btn-add-prop-img').addEventListener('click',()=>pickFiles('pf-img-input',propFormImages,'pf-images-list','image','delPropImg'));
$id('btn-add-prop-video').addEventListener('click',()=>pickFiles('pf-video-input',propFormVideos,'pf-videos-list','video','delPropVid'));

window.addPropVideoUrl=function(){
  const inp=$id('pf-video-url'); const url=(inp.value||'').trim(); if(!url) return;
  propFormVideos.push(url); renderMediaList('pf-videos-list',propFormVideos,'video','delPropVid'); inp.value=''; showToast('✅ URL de video agregado');
};

$id('btn-new-prop').addEventListener('click',   ()=>clearPropForm());
$id('btn-cancel-prop').addEventListener('click', ()=>showSection('list'));

$id('btn-save-prop').addEventListener('click',()=>{
  const titulo=($id('pf_titulo').value||'').trim();
  if(!titulo){ showToast('❌ El título es obligatorio'); return; }
  const desc = ($id('pf_desc')||{}).innerHTML||'';
  const data={
    titulo,
    ubicacion: $id('pf_ubicacion').value||'',
    tipo:      $id('pf_tipo').value||'venta',
    precio:    $id('pf_precio').value||'',
    moneda:    $id('pf_moneda').value||'USD',
    hab:       parseInt($id('pf_hab').value)||0,
    banos:     parseInt($id('pf_banos').value)||0,
    m2:        parseInt($id('pf_m2').value)||0,
    desc,
    images: [...propFormImages],
    videos: [...propFormVideos]
  };
  if(editId){ const i=props.findIndex(x=>x.id===editId); props[i]={...props[i],...data}; editId=null; showToast('✅ Propiedad actualizada'); }
  else { data.id=Date.now(); props.push(data); showToast('✅ Propiedad agregada'); }
  save(); renderProps(); renderAdminPropList(); showSection('list');
});

function renderAdminPropList() {
  const list=$id('admin-props-list'); if(!list) return;
  if(!props.length){ list.innerHTML='<p style="font-size:.85rem;color:var(--muted);text-align:center;padding:20px">No hay propiedades.</p>'; return; }
  list.innerHTML=props.map(p=>`
    <div class="admin-prop-item">
      <img class="admin-prop-thumb" src="${getCover(p)}" onerror="this.src='img/hero.png'" alt="">
      <div class="admin-prop-info"><strong>${p.titulo}</strong><span>${p.tipo==='alquiler'?'Alquiler':'Venta'} · ${p.precio} · 📷${mediaCount(p)}</span></div>
      <div class="admin-prop-actions">
        <button class="btn-edit-prop" onclick="editProp(${p.id})">✏️</button>
        <button class="btn-del-prop"  onclick="deleteProp(${p.id})">🗑</button>
      </div>
    </div>`).join('');
}

function editProp(id)  { fillPropForm(props.find(x=>x.id===id)); }
function deleteProp(id){
  if(!confirm('¿Eliminar esta propiedad?')) return;
  props=props.filter(p=>p.id!==id); save(); renderProps(); renderAdminPropList(); showToast('🗑 Propiedad eliminada');
}

// ── GALLERY CRUD ──────────────────────────────────────────────────
window.delGalImg=i=>{ galFormImages.splice(i,1); renderMediaList('gf-images-list',galFormImages,'image','delGalImg'); };
window.delGalVid=i=>{ galFormVideos.splice(i,1); renderMediaList('gf-videos-list',galFormVideos,'video','delGalVid'); };

function clearGalForm() {
  galFormImages=[]; galFormVideos=[]; editGalId=null;
  ['titulo','categoria','desc'].forEach(k=>{ const el=$id('gf_'+k); if(el) el.value=''; });
  renderMediaList('gf-images-list',[],  'image','delGalImg');
  renderMediaList('gf-videos-list',[],  'video','delGalVid');
  safeText('admin-gallery-form-title','Nuevo Lugar');
  showSection('gallery-form');
}
function fillGalForm(g) {
  galFormImages=[...(g.images||[])]; galFormVideos=[...(g.videos||[])]; editGalId=g.id;
  ['titulo','categoria','desc'].forEach(k=>{ const el=$id('gf_'+k); if(el) el.value=g[k]||''; });
  renderMediaList('gf-images-list',galFormImages,'image','delGalImg');
  renderMediaList('gf-videos-list',galFormVideos,'video','delGalVid');
  safeText('admin-gallery-form-title','Editar Lugar');
  showSection('gallery-form');
}

$id('btn-add-gal-img').addEventListener('click',()=>pickFiles('gf-img-input',galFormImages,'gf-images-list','image','delGalImg'));
$id('btn-add-gal-video').addEventListener('click',()=>pickFiles('gf-video-input',galFormVideos,'gf-videos-list','video','delGalVid'));

window.addGalVideoUrl=function(){
  const inp=$id('gf-video-url'); const url=(inp.value||'').trim(); if(!url) return;
  galFormVideos.push(url); renderMediaList('gf-videos-list',galFormVideos,'video','delGalVid'); inp.value=''; showToast('✅ URL de video agregado');
};

$id('btn-new-gallery').addEventListener('click',   ()=>clearGalForm());
$id('btn-cancel-gallery').addEventListener('click', ()=>showSection('gallery-list'));

$id('btn-save-gallery').addEventListener('click',()=>{
  const titulo=($id('gf_titulo').value||'').trim();
  if(!titulo){ showToast('❌ El título es obligatorio'); return; }
  const data={
    titulo,
    categoria: $id('gf_categoria').value||'',
    desc:      $id('gf_desc').value||'',
    images: [...galFormImages],
    videos: [...galFormVideos]
  };
  if(editGalId){ const i=galleryItems.findIndex(x=>x.id===editGalId); galleryItems[i]={...galleryItems[i],...data}; editGalId=null; showToast('✅ Lugar actualizado'); }
  else { data.id=Date.now(); galleryItems.push(data); showToast('✅ Lugar agregado'); }
  save(); renderGallery(); renderAdminGalList(); showSection('gallery-list');
});

function renderAdminGalList() {
  const list=$id('admin-gallery-list'); if(!list) return;
  if(!galleryItems.length){ list.innerHTML='<p style="font-size:.85rem;color:var(--muted);text-align:center;padding:20px">No hay lugares.</p>'; return; }
  list.innerHTML=galleryItems.map(g=>`
    <div class="admin-prop-item">
      <img class="admin-prop-thumb" src="${getCover(g)}" onerror="this.src='img/hero.png'" alt="">
      <div class="admin-prop-info"><strong>${g.titulo}</strong><span>${g.categoria||''} · 📷${mediaCount(g)}</span></div>
      <div class="admin-prop-actions">
        <button class="btn-edit-prop"  onclick="editGallery(${g.id})">✏️</button>
        <button class="btn-del-prop"   onclick="deleteGallery(${g.id})">🗑</button>
      </div>
    </div>`).join('');
}

function editGallery(id)   { fillGalForm(galleryItems.find(x=>x.id===id)); }
function deleteGallery(id) {
  if(!confirm('¿Eliminar este lugar?')) return;
  galleryItems=galleryItems.filter(g=>g.id!==id); save(); renderGallery(); renderAdminGalList(); showToast('🗑 Lugar eliminado');
}

// ── DEVICE PREVIEW ────────────────────────────────────────────────
document.querySelectorAll('.device-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.device-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const WIDTHS={pc:1280,tablet:768,movil:375};
    const w=WIDTHS[btn.dataset.device]||1280;
    const frame=$id('preview-frame'), wrap=$id('preview-frame-wrap');
    if(!frame||!wrap) return;
    const scale=Math.min(1,(wrap.clientWidth||420)/w);
    frame.style.width=w+'px'; frame.style.height='600px';
    frame.style.transform=`scale(${scale})`;
    frame.style.transformOrigin='top left';
    wrap.style.height=Math.round(600*scale)+'px';
    if(!frame.src||frame.src==='about:blank') frame.src='index.html';
  });
});
document.querySelector('[data-section="preview"]')?.addEventListener('click',()=>{
  setTimeout(()=>document.querySelector('.device-btn.active')?.click(), 150);
});

// ── EXPOSE GLOBALS (needed for inline onclick in dynamic HTML) ────
window.openModal         = openModal;
window.closeModal        = closeModal;
window.carouselPrev      = carouselPrev;
window.carouselNext      = carouselNext;
window.carouselGo        = carouselGo;
window.openGalleryModal  = openGalleryModal;
window.closeGalleryModal = closeGalleryModal;
window.galleryModalPrev  = galleryModalPrev;
window.galleryModalNext  = galleryModalNext;
window.galModalGo        = galModalGo;
window.editProp          = editProp;
window.deleteProp        = deleteProp;
window.editGallery       = editGallery;
window.deleteGallery     = deleteGallery;
window.richCmd           = richCmd;

// ── INIT ─────────────────────────────────────────────────────────
function renderAll() {
  renderProps();
  renderGallery();
  setupReveal();
}

function initSite() {
  SEC.init(siteData.password || 'admin123');
  applyTheme();
  applyBrand();
  applyLang();
  save();
}

// Re-render when language changes (setLang dispatches this)
document.addEventListener('langchange', renderAll);

// Run base init immediately (DOM is parsed — scripts are at end of body)
initSite();

// Render grids at multiple moments to guarantee visibility
renderAll();                               // immediate attempt
setTimeout(renderAll, 0);                  // next event-loop tick
setTimeout(renderAll, 150);               // after any async applyLang side-effects
setTimeout(renderAll, 800);               // final fallback
window.addEventListener('load', renderAll); // full page load fallback


