// Comportements communs : thème, menu, en-tête, apparitions, avant/après, galerie.
const racine = document.documentElement;

// Thème jour / soir, gardé dans localStorage
const boutonTheme = document.querySelector('[data-theme-bouton]');
function majLibelle() {
  if (!boutonTheme) return;
  const soir = racine.dataset.theme === 'dark';
  boutonTheme.setAttribute('aria-label', soir ? boutonTheme.dataset.libelleJour : boutonTheme.dataset.libelleNuit);
  boutonTheme.setAttribute('aria-pressed', String(soir));
}
const q = new URLSearchParams(location.search).get('theme');
if (q === 'dark' || q === 'light') racine.dataset.theme = q;
majLibelle();
boutonTheme?.addEventListener('click', () => {
  racine.dataset.theme = racine.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('kabylia-theme', racine.dataset.theme); } catch {}
  majLibelle();
});

// Chapitres plein écran : le suivant glisse sur le précédent, qui recule
const chapitres = [...document.querySelectorAll('[data-chapitre]')];
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (chapitres.length) {
  // Un chapitre plus haut que l'écran colle par le bas, pour qu'on voie tout son contenu
  const caler = () => chapitres.forEach(ch => { ch.style.top = Math.min(0, innerHeight - ch.offsetHeight) + 'px'; });
  caler(); addEventListener('resize', caler);
  const pied = document.querySelector('.pied');
  const liens = [...document.querySelectorAll('.index-chap a')];
  const ancres = chapitres.map(ch => ch.previousElementSibling);
  let attente = 0;
  const maj = () => {
    attente = 0;
    chapitres.forEach((ch, i) => {
      const suivant = chapitres[i + 1] || pied;
      const haut = suivant.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (innerHeight - haut) / innerHeight));
      if (!reduit) ch.style.setProperty('--couvert', p.toFixed(3));
    });
    // Chapitre courant : la dernière ancre passée à mi-écran
    let courant = 0;
    ancres.forEach((a, i) => { if (a.getBoundingClientRect().top <= innerHeight * .5) courant = i; });
    liens.forEach((l, i) => l.toggleAttribute('aria-current', i === courant));
  };
  addEventListener('scroll', () => { if (!attente) attente = requestAnimationFrame(maj); }, { passive: true });
  maj();
  // Le texte d'un chapitre se révèle quand il arrive
  const vu = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); vu.unobserve(e.target); } }), { threshold: .3 });
  chapitres.forEach(ch => vu.observe(ch));
  requestAnimationFrame(() => chapitres[0].classList.add('vu'));
  // Aimantation douce à l'ordinateur : un chapitre à moitié arrivé finit sa course
  if (!reduit && matchMedia('(pointer: fine)').matches && 'onscrollend' in window) {
    let auto = false;
    addEventListener('scrollend', () => {
      if (auto) { auto = false; return; }
      const y = scrollY;
      const cible = ancres.map(a => a.getBoundingClientRect().top + y).find(top => Math.abs(top - y) < innerHeight * .35 && Math.abs(top - y) > 4);
      const pieds = pied.getBoundingClientRect().top + y;
      if (cible != null && y < pieds - innerHeight) { auto = true; scrollTo({ top: cible, behavior: 'smooth' }); }
    });
  }
}

// Tiroir de menu (téléphone)
const tiroir = document.querySelector('[data-tiroir]');
const ouvrir = document.querySelector('[data-menu-bouton]');
const fermer = document.querySelector('[data-menu-fermer]');
function basculer(ouvert) {
  tiroir.hidden = !ouvert; ouvrir.setAttribute('aria-expanded', String(ouvert));
  document.body.style.overflow = ouvert ? 'hidden' : '';
  (ouvert ? fermer : ouvrir).focus();
}
ouvrir?.addEventListener('click', () => basculer(true));
fermer?.addEventListener('click', () => basculer(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && tiroir && !tiroir.hidden) basculer(false); });

// Apparitions au défilement
const obs = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
}), { threshold: .15 }) : null;
document.querySelectorAll('.monte').forEach(el => obs ? obs.observe(el) : el.classList.add('visible'));

// Marqueur « Aujourd'hui » sur le calendrier des saisons
document.querySelectorAll('[data-aujourdhui]').forEach(m => {
  const d = new Date(); const pos = (d.getMonth() + (d.getDate() - 1) / 31) / 12;
  m.style.left = `calc(${(pos * 100).toFixed(2)}% - 1px)`;
});

// Curseur avant / après (souris, doigt, clavier)
document.querySelectorAll('[data-ba]').forEach(ba => {
  let actif = false;
  const poser = v => { v = Math.min(98, Math.max(2, v)); ba.style.setProperty('--x', v + '%'); ba.querySelector('button')?.setAttribute('aria-valuenow', Math.round(v)); };
  const depuis = x => { const r = ba.getBoundingClientRect(); poser((x - r.left) / r.width * 100); };
  ba.addEventListener('pointerdown', e => { actif = true; depuis(e.clientX); });
  addEventListener('pointerup', () => { actif = false; });
  addEventListener('pointermove', e => { if (actif) depuis(e.clientX); });
  ba.querySelector('button')?.addEventListener('keydown', e => {
    const v = parseFloat(getComputedStyle(ba).getPropertyValue('--x')) || 50;
    if (e.key === 'ArrowLeft') { poser(v - 5); e.preventDefault(); }
    if (e.key === 'ArrowRight') { poser(v + 5); e.preventDefault(); }
  });
});

// Galerie : filtres et visionneuse
const galerie = document.querySelector('[data-galerie]');
if (galerie) {
  const boutons = document.querySelectorAll('[data-filtre]');
  boutons.forEach(b => b.addEventListener('click', () => {
    boutons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    galerie.querySelectorAll('figure').forEach(f => { f.hidden = b.dataset.filtre !== 'tout' && f.dataset.cat !== b.dataset.filtre; });
  }));
  const dlg = document.querySelector('dialog.visionneuse');
  const img = dlg.querySelector('img');
  let liste = [], i = 0;
  const montrer = () => { const f = liste[i]; img.src = f.dataset.grand; img.alt = f.querySelector('img').alt; };
  galerie.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    liste = [...galerie.querySelectorAll('figure:not([hidden]) button')]; i = liste.indexOf(b); montrer(); dlg.showModal();
  });
  dlg.querySelector('.prec').addEventListener('click', () => { i = (i - 1 + liste.length) % liste.length; montrer(); });
  dlg.querySelector('.suiv').addEventListener('click', () => { i = (i + 1) % liste.length; montrer(); });
  dlg.querySelector('.fermer').addEventListener('click', () => dlg.close());
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') dlg.querySelector('.prec').click(); if (e.key === 'ArrowRight') dlg.querySelector('.suiv').click(); });
}
