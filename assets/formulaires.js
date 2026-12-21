// Formulaires de la démo : soumission en 3 étapes, rendez-vous avec faux paiement, facture, contact.
// Rien n'est envoyé : tout reste dans la page.
import { prixService, datesDisponibles, validerEtape, QUESTIONS, SERVICES_FORM } from './logique.mjs';

const lang = document.documentElement.lang.startsWith('en') ? 'en' : 'fr';
const fr = lang === 'fr';
const T = fr
  ? { continuer: 'Continuer', envoyer: 'Envoyer la demande', payer: 'Payer', choisir: 'Choisir', facultatif: 'facultatif', sousTotal: 'Sous-total', tps: 'TPS (5 %)', tvq: 'TVQ (9,975 %)', tvh: 'TVH (13 %)', total: 'Total', service: 'Service', date: 'Date', adresse: 'Adresse', facture: 'Facture', nom: 'Nom', ville: 'Ville', complet: 'complet', dimanche: 'fermé le dimanche', places: n => `${n} place${n > 1 ? 's' : ''}`, choisirDate: 'Choisissez une date dans le calendrier.', carte: 'Carte refusée (démo). Utilisez la carte de test 4242 4242 4242 4242.', exp: 'Entrez une date future au format MM/AA.', cvc: 'Entrez 3 ou 4 chiffres.', introuvable: 'Facture introuvable. Vérifiez le numéro, par exemple KAB-2027-0142.', requis: 'Ce champ est obligatoire.', courriel: 'Entrez un courriel valide, par exemple nom@exemple.ca.', jours: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], photos: n => `${n} photo${n > 1 ? 's' : ''} (non envoyées)`, typeP: { creusee: 'Creusée', horsterre: 'Hors terre' }, msg: 'Votre message' }
  : { continuer: 'Continue', envoyer: 'Send request', payer: 'Pay', choisir: 'Choose', facultatif: 'optional', sousTotal: 'Subtotal', tps: 'GST (5%)', tvq: 'QST (9.975%)', tvh: 'HST (13%)', total: 'Total', service: 'Service', date: 'Date', adresse: 'Address', facture: 'Invoice', nom: 'Name', ville: 'City', complet: 'full', dimanche: 'closed on Sundays', places: n => `${n} spot${n > 1 ? 's' : ''}`, choisirDate: 'Pick a date in the calendar.', carte: 'Card declined (demo). Use test card 4242 4242 4242 4242.', exp: 'Enter a future date as MM/YY.', cvc: 'Enter 3 or 4 digits.', introuvable: 'Invoice not found. Check the number, for example KAB-2027-0142.', requis: 'This field is required.', courriel: 'Enter a valid email, for example name@example.com.', jours: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], photos: n => `${n} photo${n > 1 ? 's' : ''} (not sent)`, typeP: { creusee: 'In-ground', horsterre: 'Above-ground' }, msg: 'Your message' };

const argent = n => fr ? n.toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0$' : '$' + n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nomService = k => SERVICES_FORM.find(s => s[0] === k)?.[1][lang] || k;
const dateLongue = iso => new Date(iso + 'T12:00:00').toLocaleDateString(fr ? 'fr-CA' : 'en-CA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Lit les champs d'un conteneur : radio = valeur, case = liste, fichier = nombre
function lire(racine) {
  const d = {};
  racine.querySelectorAll('input[name], select[name], textarea[name]').forEach(el => {
    if (el.closest('[hidden]') && !el.closest('[data-etape]')) return;
    const n = el.name;
    if (el.type === 'radio') { if (el.checked) d[n] = el.value; else if (!(n in d)) d[n] = ''; }
    else if (el.type === 'checkbox') { if (n === 'consentement') d[n] = el.checked; else { d[n] = d[n] || []; if (el.checked) d[n].push(el.value); } }
    else if (el.type === 'file') d[n] = el.files.length ? [...el.files].map(f => f.name) : [];
    else d[n] = el.value.trim();
  });
  return d;
}

// Affiche les erreurs près des champs et met le focus sur le premier
function erreurs(racine, errs) {
  racine.querySelectorAll('.erreur').forEach(e => { e.textContent = ''; });
  racine.querySelectorAll('[data-erreur]').forEach(e => e.removeAttribute('data-erreur'));
  racine.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
  let premier = null;
  for (const [k, m] of Object.entries(errs)) {
    const span = racine.querySelector(`#${CSS.escape(k)}-err`);
    if (span) span.textContent = m;
    const champ = racine.querySelector(`[name="${k}"]`);
    if (champ) { champ.setAttribute('aria-invalid', 'true'); champ.closest('.champ, fieldset')?.setAttribute('data-erreur', ''); premier ||= champ; }
  }
  premier?.focus();
  return Object.keys(errs).length === 0;
}

// Pas à pas commun
function pasAPas(form, { total, valider, entrer, terminer, libelleFinal }) {
  let n = 1;
  const prec = form.querySelector('[data-precedent]'), suiv = form.querySelector('[data-suivant]');
  const montrer = k => {
    n = k;
    form.querySelectorAll('[data-etape]').forEach(f => { f.hidden = Number(f.dataset.etape) !== n; });
    form.querySelectorAll('.progression li').forEach(li => { const p = Number(li.dataset.pas); li.classList.toggle('fait', p < n); if (p === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    if (prec) prec.hidden = n === 1;
    suiv.textContent = n === total ? libelleFinal : T.continuer;
    entrer?.(n);
    const titre = form.querySelector(`[data-etape="${n}"] .titre-etape`);
    if (k > 1) { titre?.focus({ preventScroll: true }); form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  };
  prec?.addEventListener('click', () => { erreurs(form, {}); montrer(n - 1); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!erreurs(form, valider(n))) return;
    if (n < total) montrer(n + 1);
    else {
      form.querySelectorAll('[data-etape], .actions-form, .progression').forEach(x => { x.hidden = true; });
      const fin = form.querySelector('[data-fin]'); terminer(); fin.hidden = false; fin.focus(); fin.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
  montrer(1);
  return { montrer, get n() { return n; } };
}

const recap = lignes => lignes.filter(([, v]) => v !== '' && v != null).map(([k, v, cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

// Paiement de démonstration
function validerCarte(d) {
  const e = {};
  if (String(d.carte || '').replace(/\s/g, '') !== '4242424242424242') e.carte = T.carte;
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(d.expiration || '');
  const maintenant = new Date();
  if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1], 0) < maintenant) e.expiration = T.exp;
  if (!/^\d{3,4}$/.test(d.cvc || '')) e.cvc = T.cvc;
  return e;
}
document.querySelectorAll('input[name="carte"]').forEach(i => i.addEventListener('input', () => {
  const v = i.value.replace(/\D/g, '').slice(0, 16); i.value = v.replace(/(\d{4})(?=\d)/g, '$1 ');
}));
document.querySelectorAll('input[name="expiration"]').forEach(i => i.addEventListener('input', e => {
  if (e.inputType?.startsWith('delete')) return;
  const v = i.value.replace(/\D/g, '').slice(0, 4); i.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v;
}));
const numeroFacture = () => 'KAB-2027-' + String(Math.floor(1000 + Math.random() * 9000));

// ---------- Soumission ----------
const soum = document.querySelector('[data-soumission]');
if (soum) {
  const zone = soum.querySelector('[data-questions]');
  const service = () => soum.querySelector('input[name="service"]:checked')?.value || '';
  const q = new URLSearchParams(location.search).get('service');
  if (q) soum.querySelector(`input[name="service"][value="${CSS.escape(q)}"]`)?.click();
  let rendu = '';
  const dessiner = () => {
    const s = service(); if (s === rendu) return; rendu = s;
    zone.innerHTML = (QUESTIONS[s] || []).map(x => {
      const lab = `${esc(x.label[lang])}${x.requis ? '' : ` <span class="aide">(${T.facultatif})</span>`}`;
      const aide = x.aide ? `<span class="aide" id="${x.nom}-aide">${esc(x.aide[lang])}</span>` : '';
      const desc = `aria-describedby="${x.aide ? x.nom + '-aide ' : ''}${x.nom}-err"`;
      const err = `<span class="erreur" id="${x.nom}-err" aria-live="polite"></span>`;
      const req = x.requis ? ' required aria-required="true"' : '';
      if (x.type === 'radio' || x.type === 'checkbox') return `<fieldset class="champ plein"><legend>${lab}</legend>${aide}<div class="choix">${x.options.map(([v, l]) => `<label><input type="${x.type}" name="${x.nom}" value="${v}">${esc(l[lang])}</label>`).join('')}</div>${err}</fieldset>`;
      if (x.type === 'select') return `<div class="champ"><label for="${x.nom}">${lab}</label>${aide}<select id="${x.nom}" name="${x.nom}"${req} ${desc}><option value="">${T.choisir}</option>${x.options.map(([v, l]) => `<option value="${v}">${esc(l[lang])}</option>`).join('')}</select>${err}</div>`;
      if (x.type === 'textarea') return `<div class="champ plein"><label for="${x.nom}">${lab}</label>${aide}<textarea id="${x.nom}" name="${x.nom}"${req} ${desc}></textarea>${err}</div>`;
      if (x.type === 'file') return `<div class="champ plein"><label for="${x.nom}">${lab}</label>${aide}<input id="${x.nom}" name="${x.nom}" type="file" accept="image/*" multiple ${desc}>${err}</div>`;
      return `<div class="champ"><label for="${x.nom}">${lab}</label>${aide}<input id="${x.nom}" name="${x.nom}" type="text"${req} ${desc}>${err}</div>`;
    }).join('');
  };
  pasAPas(soum, {
    total: 3, libelleFinal: T.envoyer,
    valider: n => n === 1 ? validerEtape(1, {}, service(), lang).erreurs : validerEtape(n, lire(soum.querySelector(`[data-etape="${n}"]`)), service(), lang).erreurs,
    entrer: n => {
      if (n === 2) dessiner();
      // Réponses déjà données (assistant, carte de forfait) : on préremplit les champs qui existent
      const etape = soum.querySelector(`[data-etape="${n}"]`);
      for (const [k, v] of new URLSearchParams(location.search)) {
        if (k === 'service') continue;
        const choix = etape?.querySelector(`input[name="${CSS.escape(k)}"][value="${CSS.escape(v)}"]`);
        if (choix && !etape.querySelector(`input[name="${CSS.escape(k)}"]:checked`)) choix.checked = true;
        const liste = etape?.querySelector(`select[name="${CSS.escape(k)}"]`);
        if (liste && !liste.value && [...liste.options].some(o => o.value === v)) liste.value = v;
      }
    },
    terminer: () => {
      const d2 = lire(soum.querySelector('[data-etape="2"]')), d3 = lire(soum.querySelector('[data-etape="3"]'));
      const lignes = [[T.service, nomService(service())]];
      for (const x of QUESTIONS[service()] || []) {
        let v = d2[x.nom];
        if (x.type === 'file') v = v?.length ? T.photos(v.length) : '';
        else if (Array.isArray(v)) v = v.map(k => x.options.find(o => o[0] === k)?.[1][lang]).join(', ');
        else if (x.options) v = x.options.find(o => o[0] === v)?.[1][lang] || '';
        lignes.push([x.label[lang], v]);
      }
      const ville = soum.querySelector('#ville'); lignes.push([T.nom, d3.nom], [T.ville, ville.options[ville.selectedIndex].text]);
      soum.querySelector('[data-recap]').innerHTML = recap(lignes);
    },
  });
}

// ---------- Rendez-vous ----------
const rdv = document.querySelector('[data-rdv]');
if (rdv) {
  let dateChoisie = '', page = 0;
  const debutSaison = { ouverture: '2027-04-19', fermeture: '2027-09-13' };
  const svc = () => rdv.querySelector('input[name="service"]:checked')?.value || '';
  const q = new URLSearchParams(location.search).get('service');
  if (q === 'ouverture' || q === 'fermeture') rdv.querySelector(`input[name="service"][value="${q}"]`).checked = true;
  // Réservations fictives, stables d'un chargement à l'autre
  const occupees = iso => { let h = 7; for (const ch of iso) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h % 9; };
  const province = () => rdv.querySelector('#ville')?.selectedOptions[0]?.dataset.province || 'QC';
  const prix = () => { const d = lire(rdv.querySelector('[data-etape="1"]')); return prixService(svc(), { type: d.type, options: d.options, province: province() }); };
  const lignesPrix = () => { const p = prix(); if (!p) return []; return [[T.sousTotal, argent(p.sousTotal)], ...(p.tvh != null ? [[T.tvh, argent(p.tvh)]] : [[T.tps, argent(p.tps)], [T.tvq, argent(p.tvq)]]), [T.total, argent(p.total), 'total']]; };
  const majPrix = () => { rdv.querySelector('[data-recap-prix]').innerHTML = recap([[T.service, `${nomService(svc())}, ${T.typeP[lire(rdv).type] || ''}`], [T.date, dateChoisie ? dateLongue(dateChoisie) : ''], ...lignesPrix()]); };
  rdv.querySelector('#ville')?.addEventListener('change', majPrix);
  const cal = rdv.querySelector('[data-calendrier]');
  const dessinerCal = () => {
    const [a, m, j] = debutSaison[svc()].split('-').map(Number);
    const debut = new Date(Date.UTC(a, m - 1, j + page * 14)).toISOString().slice(0, 10);
    const reservations = {}; const jours = [];
    for (let i = 0; i < 14; i++) { const iso = new Date(Date.UTC(a, m - 1, j + page * 14 + i)).toISOString().slice(0, 10); reservations[iso] = occupees(iso); jours.push(iso); }
    const libres = new Set(datesDisponibles(debut, 14, reservations, 6));
    rdv.querySelector('[data-cal-titre]').textContent = `${new Date(jours[0] + 'T12:00:00').toLocaleDateString(fr ? 'fr-CA' : 'en-CA', { day: 'numeric', month: 'long' })} – ${new Date(jours[13] + 'T12:00:00').toLocaleDateString(fr ? 'fr-CA' : 'en-CA', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    rdv.querySelector('[data-cal-prec]').disabled = page === 0;
    cal.innerHTML = T.jours.map(n => `<span class="jour-nom" aria-hidden="true">${n}</span>`).join('') + jours.map(iso => {
      const d = new Date(iso + 'T12:00:00'); const dim = d.getDay() === 0; const libre = libres.has(iso);
      const reste = 6 - reservations[iso];
      const etiquette = `${dateLongue(iso)}${dim ? ', ' + T.dimanche : !libre ? ', ' + T.complet : ', ' + T.places(reste)}`;
      return `<button type="button" data-date="${iso}" aria-label="${esc(etiquette)}" aria-pressed="${iso === dateChoisie}"${libre ? '' : ' disabled'}>${d.getDate()}<span class="places">${dim ? '' : libre ? T.places(reste) : T.complet}</span></button>`;
    }).join('');
  };
  cal.addEventListener('click', e => { const b = e.target.closest('button[data-date]'); if (!b || b.disabled) return; dateChoisie = b.dataset.date; cal.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); rdv.querySelector('#date-err').textContent = ''; });
  rdv.querySelector('[data-cal-prec]').addEventListener('click', () => { page = Math.max(0, page - 1); dessinerCal(); });
  rdv.querySelector('[data-cal-suiv]').addEventListener('click', () => { page = Math.min(5, page + 1); dessinerCal(); });
  let svcAvant = '';
  pasAPas(rdv, {
    total: 3, libelleFinal: T.payer,
    valider: n => {
      if (n === 1) return svc() ? {} : { service: fr ? 'Choisissez un service.' : 'Choose a service.' };
      if (n === 2) return dateChoisie ? {} : { date: T.choisirDate };
      const d = lire(rdv.querySelector('[data-etape="3"]'));
      return { ...validerEtape(3, d, svc(), lang).erreurs, ...validerCarte(d) };
    },
    entrer: n => {
      if (n === 2) { if (svc() !== svcAvant) { svcAvant = svc(); page = 0; dateChoisie = ''; } dessinerCal(); }
      if (n === 3) { majPrix(); const b = rdv.querySelector('[data-suivant]'); b.textContent = `${T.payer} ${argent(prix().total)}`; rdv.querySelector('#ville').addEventListener('change', () => { b.textContent = `${T.payer} ${argent(prix().total)}`; }); }
    },
    terminer: () => {
      const d = lire(rdv.querySelector('[data-etape="3"]'));
      rdv.querySelector('[data-recap]').innerHTML = recap([[T.facture, numeroFacture()], [T.service, nomService(svc())], [T.date, dateLongue(dateChoisie)], [T.adresse, d.adresse], ...lignesPrix()]);
    },
  });
}

// ---------- Payer une facture ----------
const fac = document.querySelector('[data-facture]');
if (fac) {
  let trouvee = false; const bouton = fac.querySelector('[data-suivant]');
  const p = prixService('ouverture', { type: 'creusee', options: ['analyse'] });
  const lignes = () => [[T.facture, fac.querySelector('#numero').value.toUpperCase()], [T.service, `${nomService('ouverture')}, ${fr ? 'avec analyse de l\'eau' : 'with water test'}`], [T.date, dateLongue('2027-04-27')], [T.sousTotal, argent(p.sousTotal)], [T.tps, argent(p.tps)], [T.tvq, argent(p.tvq)], [T.total, argent(p.total), 'total']];
  fac.addEventListener('submit', e => {
    e.preventDefault();
    if (!trouvee) {
      const d = lire(fac.querySelector('[data-etape="1"]')); const errs = {};
      if (!d.numero) errs.numero = T.requis; else if (!/^KAB-\d{4}-\d{4}$/i.test(d.numero)) errs.numero = T.introuvable;
      if (!d.fcourriel) errs.fcourriel = T.requis; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.fcourriel)) errs.fcourriel = T.courriel;
      if (!erreurs(fac, errs)) return;
      trouvee = true; fac.querySelector('[data-etape="1"]').hidden = true; const e2 = fac.querySelector('[data-etape="2"]'); e2.hidden = false;
      fac.querySelector('[data-recap-facture]').innerHTML = recap(lignes()); bouton.textContent = `${T.payer} ${argent(p.total)}`; fac.querySelector('#carte').focus();
      return;
    }
    const d = lire(fac.querySelector('[data-etape="2"]'));
    if (!erreurs(fac, validerCarte(d))) return;
    fac.querySelectorAll('[data-etape], .actions-form, .bandeau-demo').forEach(x => { x.hidden = true; });
    fac.querySelector('[data-recap]').innerHTML = recap(lignes()); const fin = fac.querySelector('[data-fin]'); fin.hidden = false; fin.focus();
  });
}

// ---------- Contact ----------
const contact = document.querySelector('[data-form-contact]');
if (contact) contact.addEventListener('submit', e => {
  e.preventDefault();
  const d = lire(contact); const errs = {};
  if (!d.nom) errs.nom = T.requis;
  if (!d.courriel) errs.courriel = T.requis; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.courriel)) errs.courriel = T.courriel;
  if (!d.message) errs.message = T.requis;
  if (!erreurs(contact, errs)) return;
  contact.querySelectorAll('.champs, .actions-form').forEach(x => { x.hidden = true; });
  const fin = contact.querySelector('.confirmation'); fin.hidden = false; fin.focus();
});
