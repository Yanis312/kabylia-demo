// Comportements communs : thème, menu, en-tête, apparitions, avant/après, galerie.
const racine = document.documentElement;

// Thème jour / soir, gardé dans localStorage. Le jour est le thème par défaut.
const boutonsTheme = document.querySelectorAll('[data-theme-bouton]');
function majLibelle() {
  const soir = racine.dataset.theme === 'dark';
  boutonsTheme.forEach(b => { b.setAttribute('aria-label', soir ? b.dataset.libelleJour : b.dataset.libelleNuit); b.setAttribute('aria-pressed', String(soir)); });
}
const q = new URLSearchParams(location.search).get('theme');
if (q === 'dark' || q === 'light') { racine.dataset.theme = q; try { localStorage.setItem('kabylia-theme', q); } catch {} }
majLibelle();
boutonsTheme.forEach(b => b.addEventListener('click', () => {
  racine.dataset.theme = racine.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('kabylia-theme', racine.dataset.theme); } catch {}
  majLibelle();
}));

const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const variante = document.body.classList.contains('v-fluide') ? 'fluide' : 'chapitres';

// Titres découpés en mots qui montent l'un après l'autre
document.querySelectorAll('.titre-mots').forEach(h => {
  const mots = h.textContent.trim().split(/\s+/);
  h.setAttribute('aria-label', h.textContent.trim());
  h.innerHTML = mots.map((m, i) => `<span class="mot" aria-hidden="true"><span style="--m:${i}">${m}</span></span>`).join(' ');
});

// Chaque section reçoit .vu quand elle arrive à l'écran
const chapitres = [...document.querySelectorAll('[data-chapitre]')];
const vu = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); vu.unobserve(e.target); } }), { threshold: .18 });
chapitres.forEach(ch => vu.observe(ch));
requestAnimationFrame(() => chapitres[0]?.classList.add('vu'));

// Variante « chapitres » : la section suivante glisse sur la précédente, qui recule
if (chapitres.length && variante === 'chapitres') {
  const caler = () => chapitres.forEach(ch => { ch.style.top = Math.min(0, innerHeight - ch.offsetHeight) + 'px'; });
  caler(); addEventListener('resize', caler);
  new ResizeObserver(caler).observe(document.body);
  const pied = document.querySelector('.pied');
  let attente = 0;
  const maj = () => {
    attente = 0;
    chapitres.forEach((ch, i) => {
      const suivant = chapitres[i + 1] || pied;
      const p = Math.min(1, Math.max(0, (innerHeight - suivant.getBoundingClientRect().top) / innerHeight));
      if (!reduit) ch.style.setProperty('--couvert', p.toFixed(3));
    });
  };
  addEventListener('scroll', () => { if (!attente) attente = requestAnimationFrame(maj); }, { passive: true });
  maj();
}

// Variante « fluide » : défilement doux (Lenis) et effets liés au défilement (GSAP)
if (!reduit && window.gsap && window.ScrollTrigger && window.Lenis) {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  // Défilement doux seulement à la souris : au doigt (iPhone), il bloquait le défilement
  if (!matchMedia('(pointer:coarse)').matches) {
    const lenis = new window.Lenis({ lerp: .09 }); window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const c = document.querySelector(a.getAttribute('href')); if (c) { e.preventDefault(); lenis.scrollTo(c, { offset: -90 }); } }));
  }
  // Héros : la photo descend plus lentement, le texte s'efface
  // Comme dans la vidéo de référence : en descendant, la photo se replie en carte
  const fond = document.querySelector('.heros .fond');
  setTimeout(() => {
    fond.style.transition = 'none';
    gsap.fromTo(fond, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(10% 7% 14% 7% round 36px)', ease: 'none', scrollTrigger: { trigger: '.heros', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.heros .fond img', { yPercent: 10, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.heros', start: 'top top', end: 'bottom top', scrub: true } });
  }, 1800);
  gsap.to('.heros-txt', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.heros', start: '35% top', end: 'bottom top', scrub: true } });
  // Photos qui s'agrandissent en entrant
  gsap.utils.toArray('.sec-final .fond img, .pq-photo img').forEach(img => gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // Volets de services : ils entrent en éventail
  // Cartes de forfaits : légère inclinaison en arrivant.
  // Lancé à l'arrivée à l'écran (pas avant) : les éléments restent visibles même si l'effet ne part jamais.
  const entree = (sel, cible, vars) => { const el = document.querySelector(cible); if (!el) return;
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); gsap.from(sel, { ...vars, clearProps: 'transform,opacity' }); } }, { threshold: .15 });
    io.observe(el); };
  entree('.volet', '.volets', { y: 80, opacity: 0, stagger: .07, duration: 1.1, ease: 'expo.out' });
  entree('.forfait-carte', '.forfaits-piste', { rotateX: 18, y: 60, opacity: 0, stagger: .12, duration: 1.2, ease: 'expo.out', transformPerspective: 1200 });
}

// En-tête : se cache quand on descend, revient quand on remonte
const entete = document.querySelector('[data-entete]');
let dernierY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  entete?.classList.toggle('cache', y > 240 && y > dernierY + 4);
  if (y < dernierY - 4 || y < 240) entete?.classList.remove('cache');
  dernierY = y;
}, { passive: true });

// Badge Google : les étoiles se remplissent quand il apparaît
const badges = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => { e.target.classList.add('allume'); }, 700); badges.unobserve(e.target); } }), { threshold: .6 });
document.querySelectorAll('.badge-google').forEach(b => badges.observe(b)); // la note reste affichée (4,8) ; seules les étoiles se remplissent

// Volets de services : un seul ouvert à la fois
document.querySelectorAll('[data-volets]').forEach(groupe => {
  const volets = [...groupe.querySelectorAll('.volet')];
  const ouvrir = v => volets.forEach(x => { const o = x === v; x.toggleAttribute('data-ouvert', o); x.querySelector('.volet-tete').setAttribute('aria-expanded', String(o)); });
  volets.forEach(v => {
    v.querySelector('.volet-tete').addEventListener('click', () => ouvrir(v));
    if (matchMedia('(pointer: fine)').matches) v.addEventListener('mouseenter', () => ouvrir(v));
  });
});

// Forfaits : la carte se retourne, l'estimation se calcule
const pisteForfaits = document.querySelector('[data-piste]');
const centrerCarte = carte => {
  if (pisteForfaits) pisteForfaits.scrollTo({ left: carte.offsetLeft - pisteForfaits.offsetLeft - parseFloat(getComputedStyle(pisteForfaits).paddingLeft), behavior: reduit ? 'auto' : 'smooth' });
  const haut = carte.offsetHeight < innerHeight - 120 ? (innerHeight - carte.offsetHeight) / 2 : 96;
  const r = carte.getBoundingClientRect();
  if (r.top < 90 || r.bottom > innerHeight - 20) {
    if (window.__lenis) window.__lenis.scrollTo(carte, { offset: -haut, duration: 1 });
    else { carte.style.scrollMarginTop = haut + 'px'; carte.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' }); }
  }
};
document.querySelectorAll('[data-forfait]').forEach(carte => {
  const faces = carte.querySelectorAll('.fc-face');
  const fr = carte.dataset.lang === 'fr';
  const total = carte.querySelector('[data-total]');
  carte.querySelectorAll('[data-tourner]').forEach(b => b.addEventListener('click', () => {
    if (pisteForfaits?.dataset.glisse === '1') return;
    const t = carte.classList.toggle('tournee');
    faces[0].inert = t; faces[1].inert = !t;
    carte.style.setProperty('--rx', '0deg'); carte.style.setProperty('--ry', '0deg');
    carte.parentElement.classList.toggle('une-tournee', !!carte.parentElement.querySelector('.tournee'));
    if (t) centrerCarte(carte);
    setTimeout(() => (t ? faces[1].querySelector('input') : faces[0].querySelector('[data-tourner]'))?.focus({ preventScroll: true }), reduit ? 0 : 450);
  }));
  // Estimation = base + ajouts des choix cochés
  carte.addEventListener('change', () => {
    const v = [...carte.querySelectorAll('input[data-ajout]:checked')].reduce((s, i) => s + +i.dataset.ajout, +carte.dataset.base);
    total.textContent = fr ? v + '\u00a0$' : '$' + v;
    total.classList.remove('bouge'); void total.offsetWidth; total.classList.add('bouge');
  });
});

// Piste des cartes : glisser à la souris, flèches, reflet et inclinaison qui suivent le pointeur
if (pisteForfaits) {
  const fleches = [...document.querySelectorAll('[data-defiler]')];
  const pas = () => (pisteForfaits.querySelector('.forfait-carte')?.getBoundingClientRect().width ?? 300) + 24;
  const majFleches = () => {
    const fin = pisteForfaits.scrollWidth - pisteForfaits.clientWidth - 8;
    fleches.forEach(b => { b.disabled = b.dataset.defiler === '-1' ? pisteForfaits.scrollLeft <= 4 : pisteForfaits.scrollLeft >= fin; });
  };
  fleches.forEach(b => b.addEventListener('click', () => pisteForfaits.scrollBy({ left: +b.dataset.defiler * pas(), behavior: reduit ? 'auto' : 'smooth' })));
  pisteForfaits.addEventListener('scroll', majFleches, { passive: true });
  addEventListener('resize', majFleches); majFleches();
  // Distance de chaque carte au centre de la piste (0 = au centre, 1 = une carte plus loin) : sert au retrait des voisines
  const cartesPiste = [...pisteForfaits.querySelectorAll('.forfait-carte')];
  let image = 0;
  const majDistances = () => {
    image = 0;
    const r = pisteForfaits.getBoundingClientRect(); const centre = r.left + r.width / 2;
    cartesPiste.forEach(k => { const b = k.getBoundingClientRect(); k.style.setProperty('--d', Math.min(1, Math.abs(b.left + b.width / 2 - centre) / b.width).toFixed(3)); });
  };
  pisteForfaits.addEventListener('scroll', () => { if (!image) image = requestAnimationFrame(majDistances); }, { passive: true });
  addEventListener('resize', majDistances); majDistances();
  let saisie = null;
  pisteForfaits.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a, input, label, .tournee')) return;
    saisie = { x: e.clientX, depart: pisteForfaits.scrollLeft, bouge: false };
  });
  addEventListener('pointermove', e => {
    if (!saisie) return;
    const dx = e.clientX - saisie.x;
    if (!saisie.bouge && Math.abs(dx) > 5) { saisie.bouge = true; pisteForfaits.classList.add('saisie'); pisteForfaits.dataset.glisse = '1'; }
    if (saisie.bouge) pisteForfaits.scrollLeft = saisie.depart - dx;
  });
  addEventListener('pointerup', () => {
    if (!saisie) return;
    const bouge = saisie.bouge; saisie = null;
    pisteForfaits.classList.remove('saisie');
    setTimeout(() => { delete pisteForfaits.dataset.glisse; }, 0);
    if (bouge) pisteForfaits.scrollTo({ left: Math.round(pisteForfaits.scrollLeft / pas()) * pas(), behavior: reduit ? 'auto' : 'smooth' });
  });
  if (!reduit && matchMedia('(hover: hover)').matches) {
    pisteForfaits.querySelectorAll('.forfait-carte').forEach(carte => {
      carte.addEventListener('pointermove', e => {
        if (saisie?.bouge || carte.classList.contains('tournee')) return;
        const r = carte.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        carte.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); carte.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        carte.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg'); carte.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
      });
      carte.addEventListener('pointerleave', () => { carte.style.setProperty('--rx', '0deg'); carte.style.setProperty('--ry', '0deg'); });
    });
  }
}

// Tiroir de menu (téléphone)
const tiroir = document.querySelector('[data-tiroir]');
const ouvrir = document.querySelector('[data-menu-bouton]');
const fermer = document.querySelector('[data-menu-fermer]');
let minuteurTiroir;
function basculer(ouvert) {
  clearTimeout(minuteurTiroir);
  tiroir.classList.remove('ferme');
  if (ouvert || reduit) tiroir.hidden = !ouvert;
  else { tiroir.classList.add('ferme'); minuteurTiroir = setTimeout(() => { tiroir.hidden = true; tiroir.classList.remove('ferme'); }, 250); }
  ouvrir.setAttribute('aria-expanded', String(ouvert));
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


// Curseur avant / après : il va et vient tout seul tant qu'on n'y touche pas.
// Le curseur est un input range natif : souris, doigt et flèches du clavier marchent sans code.
document.querySelectorAll('[data-ba]').forEach(ba => {
  const champ = ba.querySelector('input[type=range]');
  let libre = !reduit, visible = false, debut = 0;
  const poser = v => { ba.style.setProperty('--x', v + '%'); };
  champ.addEventListener('input', () => { libre = false; poser(+champ.value); });
  champ.addEventListener('pointerdown', () => { libre = false; });
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(ba);
  const boucle = t => {
    if (!libre) return;
    if (visible) { if (!debut) debut = t; const v = 50 + 22 * Math.sin((t - debut) / 7000 * 2 * Math.PI); poser(v); champ.value = Math.round(v); }
    requestAnimationFrame(boucle);
  };
  if (libre) requestAnimationFrame(boucle);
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

// ---------- Améliorations du 23 déc. (branche d'essai) ----------
const petitEcran = matchMedia('(max-width: 760px)').matches;

// Pied de page : Services et Zones repliés au téléphone
if (petitEcran) document.querySelectorAll('.pied-pli').forEach(d => { d.open = false; });

// Bouton « Question » de la barre du bas : ouvre le chat
document.querySelectorAll('[data-chat-ouvrir]').forEach(b => b.addEventListener('click', () => document.querySelector('.chat-lanceur')?.click()));

// Comment ça se passe : au téléphone, la ligne suit le défilement et allume l'étape atteinte
const listeEtapes = document.querySelector('[data-etapes]');
if (listeEtapes && petitEcran) {
  const lis = [...listeEtapes.querySelectorAll('.etape')];
  listeEtapes.classList.add('suivi');
  let attente = false;
  const majEtapes = () => {
    attente = false;
    const r = listeEtapes.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .62 - r.top) / r.height));
    listeEtapes.style.setProperty('--p', p.toFixed(3));
    const atteint = p * listeEtapes.offsetHeight;
    lis.forEach(li => li.classList.toggle('allumee', li.offsetTop + 32 <= atteint + 4));
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(majEtapes); } }, { passive: true });
  majEtapes();
}

// Forfaits sur ordinateur : glisser les cartes à la souris, avec un peu d'élan
const pisteSouris = document.querySelector('[data-piste]');
if (pisteSouris && matchMedia('(pointer: fine)').matches) {
  let tire = false, bouge = false, x0 = 0, s0 = 0, dernierX = 0, dernierT = 0, vitesse = 0;
  pisteSouris.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a, button, input, label, select')) return;
    tire = true; bouge = false; x0 = dernierX = e.clientX; s0 = pisteSouris.scrollLeft; dernierT = performance.now(); vitesse = 0;
  });
  addEventListener('pointermove', e => {
    if (!tire) return;
    const dx = e.clientX - x0;
    if (!bouge && Math.abs(dx) > 5) { bouge = true; pisteSouris.classList.add('tire'); }
    if (!bouge) return;
    const t = performance.now(); vitesse = (e.clientX - dernierX) / Math.max(1, t - dernierT); dernierX = e.clientX; dernierT = t;
    pisteSouris.scrollLeft = s0 - dx;
  });
  addEventListener('pointerup', () => {
    if (!tire) return; tire = false;
    if (!bouge) return;
    pisteSouris.classList.remove('tire');
    if (!reduit && Math.abs(vitesse) > .2) pisteSouris.scrollBy({ left: -vitesse * 260, behavior: 'smooth' });
  });
  pisteSouris.addEventListener('click', e => { if (bouge) { e.preventDefault(); e.stopPropagation(); bouge = false; } }, true);
  pisteSouris.addEventListener('dragstart', e => e.preventDefault());
}
