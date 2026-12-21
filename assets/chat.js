// Assistant de démo : répond à partir de la FAQ et des prix, et guide une soumission.
// Aucun envoi. Sur le vrai serveur, repondre() sera remplacé par un appel à notre modèle
// hébergé (Ollama + Qwen), avec les mêmes boutons et le même format de réponse.
const cfgEl = document.getElementById('chat-config');
if (cfgEl) {
  const C = JSON.parse(cfgEl.textContent);
  const fr = C.lang === 'fr';
  const ICO = {
    bulle: '<svg class="ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path class="t2" d="M224,64V192a8,8,0,0,1-8,8H82.5a8,8,0,0,0-5.15,1.88l-32.2,28.23A8,8,0,0,1,32,224V64a8,8,0,0,1,8-8H216A8,8,0,0,1,224,64Z"/><path d="M216,48H40A16,16,0,0,0,24,64V224a15.84,15.84,0,0,0,9.25,14.5A16.05,16.05,0,0,0,40,240a15.89,15.89,0,0,0,10.25-3.78l.09-.07L83,208H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48Zm0,144H80a8,8,0,0,0-5.23,1.95L40,224V64H216ZM88,112a8,8,0,0,1,8-8h64a8,8,0,0,1,0,16H96A8,8,0,0,1,88,112Zm0,32a8,8,0,0,1,8-8h64a8,8,0,1,1,0,16H96A8,8,0,0,1,88,144Z"/></svg>',
    piscine: '<svg class="ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path class="t2" d="M184,40V184H88V40Z"/><path d="M88,152V136h96v16ZM24,200a8,8,0,0,0,8,8c16.25,0,25.42-6.08,32.79-11C71.26,192.71,76.37,189.33,88,189.33s16.74,3.38,23.21,7.67c7.37,4.92,16.54,11,32.79,11s25.42-6.08,32.79-11c6.47-4.29,11.58-7.67,23.21-7.67s16.74,3.38,23.21,7.67c7.37,4.92,16.54,11,32.79,11a8,8,0,0,0,0-16c-11.63,0-16.74-3.38-23.21-7.67C225.42,179.42,216.25,173.33,200,173.33V40a8,8,0,0,0-16,0V172.06c-9.18,1.31-15.59,5.6-21.21,9.33C156.32,185.69,151.21,189.06,144,191.08V40a8,8,0,0,0-16,0V173.65a65.07,65.07,0,0,0-16.79,7.74C104.74,185.69,99.63,189.06,88,189.06S71.26,185.69,64.79,181.39C57.42,176.48,48.25,170.4,32,170.4h0a8,8,0,0,0,0,16h0c11.63,0,16.74,3.38,23.21,7.67C62.58,199,71.75,205.06,88,205.06s25.42-6.08,32.79-11c6.47-4.29,11.58-7.67,23.21-7.67s16.74,3.38,23.21,7.67c7.37,4.92,16.54,11,32.79,11"/></svg>',
    x: '<svg class="ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg>',
    envoi: '<svg class="ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M231.87,114l-168-95.89A16,16,0,0,0,40.92,37.34L71.55,128,40.92,218.67A16,16,0,0,0,56,240a16.15,16.15,0,0,0,7.93-2.1l167.92-96.05a16,16,0,0,0,.05-27.89ZM56,224a.56.56,0,0,0,0-.12L85.74,136H144a8,8,0,0,0,0-16H85.74L56.06,32.16A.46.46,0,0,0,56,32l168,95.83Z"/></svg>',
  };
  const T = fr ? {
    lanceur: 'Une question ?', titre: 'Assistant Kabylia', statut: 'Répond tout de suite, jour et nuit',
    bonjour: 'Bonjour ! Je peux vous donner un prix, expliquer nos forfaits ou préparer votre soumission avec vous. Que voulez-vous faire ?',
    choix: ['Prix d\'une ouverture', 'Faire une soumission', 'Les forfaits', 'Villes desservies', 'Parler à quelqu\'un'],
    place: 'Écrivez votre question…', note: 'Démo : rien n\'est envoyé. Plus tard, branché sur notre propre modèle.',
    fermer: 'Fermer l\'assistant', envoyer: 'Envoyer',
  } : {
    lanceur: 'Questions?', titre: 'Kabylia assistant', statut: 'Answers right away, day and night',
    bonjour: 'Hi! I can give you a price, explain our plans or prepare your quote with you. What would you like to do?',
    choix: ['Opening price', 'Get a quote', 'Plans', 'Service areas', 'Talk to someone'],
    place: 'Type your question…', note: 'Demo: nothing is sent. Later, connected to our own model.',
    fermer: 'Close the assistant', envoyer: 'Send',
  };
  const lien = (href, txt, cls = 'btn btn-eau') => `<a class="${cls}" href="${href}">${txt}</a>`;

  // Réponses : mots-clés -> texte. L'ordre compte : le premier qui correspond gagne.
  const R = fr ? [
    [/soumission|devis|estimation|projet/, () => guide()],
    [/ouverture|ouvrir/, () => `Une ouverture coûte <b>289 $</b> pour une creusée et <b>249 $</b> pour une hors terre, plus taxes. On retire la toile d'hiver, on rebranche tout et on équilibre l'eau.${lien(C.rdv + '?service=ouverture', 'Choisir ma date')}`],
    [/fermeture|fermer|hiver/, () => `Une fermeture coûte <b>269 $</b> pour une creusée et <b>229 $</b> pour une hors terre, plus taxes. On purge les conduites, on met l'antigel et on pose la toile.${lien(C.rdv + '?service=fermeture', 'Choisir ma date')}`],
    [/forfait|entretien|abonnement|mois/, () => `Deux forfaits, de mai à septembre, ouverture et fermeture comprises : <b>L'essentiel</b> (visite aux 2 semaines) et <b>La Totale</b> (visite chaque semaine, produits compris).${lien(C.forfaits, 'Comparer les forfaits')}`],
    [/toile|liner/, () => `Le prix d'une toile dépend de la forme et des dimensions. Envoyez des photos dans la soumission, on vous répond avec un prix.${lien(C.soumission + '?service=toile', 'Soumission pour une toile')}`],
    [/r[ée]nov|marche|[ée]cumoire|thermopompe|pompe|filtre/, () => `On refait les toiles, marches, écumoires, retours, pompes, filtres et thermopompes. Dites-nous ce qui est à faire dans la soumission.${lien(C.soumission + '?service=renovation', 'Décrire mon projet')}`],
    [/ville|gatineau|ottawa|aylmer|hull|chelsea|cantley|kanata|orl[ée]ans|nepean|buckingham|masson|zone/, () => `On sert Gatineau (Hull, Aylmer, Buckingham, Masson-Angers), Chelsea, Cantley, Val-des-Monts, Ottawa, Orléans, Kanata et Nepean.${lien(C.zones, 'Voir les zones', 'btn btn-ligne')}`],
    [/payer|paiement|facture|carte/, () => `Vous payez par carte, en ligne, au moment de réserver ou avec votre facture.${lien(C.facture, 'Payer une facture', 'btn btn-ligne')}`],
    [/heure|horaire|ouvert/, () => 'Lundi au samedi, de 7 h à 17 h. En ligne, vous pouvez réserver à toute heure.'],
    [/anglais|english/, () => 'Oui, toute l\'équipe sert les clients en français et en anglais.'],
    [/parler|appeler|t[ée]l[ée]phone|humain|quelqu/, () => `Bien sûr. Appelez-nous au <a href="${C.telLien}">${C.tel}</a>, du lundi au samedi, ou écrivez à <a href="mailto:${C.courriel}">${C.courriel}</a>.`],
    [/bonjour|salut|allo/, () => 'Bonjour ! Posez-moi votre question, ou choisissez un des boutons ci-dessous.'],
  ] : [
    [/quote|estimate|project/, () => guide()],
    [/open/, () => `An opening costs <b>$289</b> for an in-ground pool and <b>$249</b> for an above-ground pool, plus tax. We remove the winter cover, reconnect everything and balance the water.${lien(C.rdv + '?service=ouverture', 'Pick my date')}`],
    [/clos|winter/, () => `A closing costs <b>$269</b> for an in-ground pool and <b>$229</b> for an above-ground pool, plus tax. We blow out the lines, add antifreeze and install the cover.${lien(C.rdv + '?service=fermeture', 'Pick my date')}`],
    [/plan|maintenance|month/, () => `Two plans, May to September, opening and closing included: <b>The Essentials</b> (a visit every 2 weeks) and <b>The Full Package</b> (a visit every week, chemicals included).${lien(C.forfaits, 'Compare plans')}`],
    [/liner/, () => `A liner price depends on the shape and size. Send photos in the quote form and we reply with a price.${lien(C.soumission + '?service=toile', 'Liner quote')}`],
    [/renov|step|skimmer|heat pump|pump|filter/, () => `We redo liners, steps, skimmers, returns, pumps, filters and heat pumps. Tell us what needs doing in the quote form.${lien(C.soumission + '?service=renovation', 'Describe my project')}`],
    [/city|area|gatineau|ottawa|aylmer|hull|chelsea|cantley|kanata|orleans|nepean|buckingham|masson/, () => `We serve Gatineau (Hull, Aylmer, Buckingham, Masson-Angers), Chelsea, Cantley, Val-des-Monts, Ottawa, Orléans, Kanata and Nepean.${lien(C.zones, 'See service areas', 'btn btn-ligne')}`],
    [/pay|invoice|card/, () => `You pay by card, online, when you book or with your invoice.${lien(C.facture, 'Pay an invoice', 'btn btn-ligne')}`],
    [/hour|open/, () => 'Monday to Saturday, 7 a.m. to 5 p.m. Online booking works any time.'],
    [/french|français/, () => 'Yes, the whole crew serves clients in English and French.'],
    [/talk|call|phone|human|someone/, () => `Of course. Call us at <a href="${C.telLien}">${C.tel}</a>, Monday to Saturday, or email <a href="mailto:${C.courriel}">${C.courriel}</a>.`],
    [/hello|hi\b|hey/, () => 'Hi! Ask me your question, or pick one of the buttons below.'],
  ];
  const inconnu = fr
    ? `Je n'ai pas la réponse à ça. Morad et l'équipe peuvent vous répondre : <a href="${C.telLien}">${C.tel}</a>, ou voyez la <a href="${C.faq}">FAQ</a>.`
    : `I do not have that answer. Morad and the crew can help: <a href="${C.telLien}">${C.tel}</a>, or see the <a href="${C.faq}">FAQ</a>.`;

  // Soumission guidée : 3 questions, puis le formulaire déjà rempli
  const ETAPES = fr ? [
    ['service', 'Pour quel service ?', [['ouverture', 'Ouverture'], ['fermeture', 'Fermeture'], ['entretien', 'Entretien'], ['toile', 'Changement de toile'], ['renovation', 'Rénovation'], ['installation', 'Piscine neuve']]],
    ['type', 'Quel type de piscine ?', [['creusee', 'Creusée'], ['horsterre', 'Hors terre']]],
    ['ville', 'Dans quelle ville ?', [['gatineau', 'Gatineau'], ['ottawa', 'Ottawa'], ['autre', 'Autre ville']]],
  ] : [
    ['service', 'Which service?', [['ouverture', 'Opening'], ['fermeture', 'Closing'], ['entretien', 'Maintenance'], ['toile', 'Liner replacement'], ['renovation', 'Renovation'], ['installation', 'New pool']]],
    ['type', 'What type of pool?', [['creusee', 'In-ground'], ['horsterre', 'Above-ground']]],
    ['ville', 'Which city?', [['gatineau', 'Gatineau'], ['ottawa', 'Ottawa'], ['autre', 'Another city']]],
  ];
  let etape = -1; const rep = {};
  function guide() { etape = 0; rep.service = rep.type = rep.ville = null; return fr ? 'Parfait, on prépare ça ensemble. ' + ETAPES[0][1] : 'Great, let us prepare it together. ' + ETAPES[0][1]; }

  // Interface
  const lanceur = document.createElement('button');
  lanceur.className = 'chat-lanceur'; lanceur.type = 'button'; lanceur.setAttribute('aria-haspopup', 'dialog');
  lanceur.innerHTML = `<span class="ico-rond">${ICO.bulle}<span class="point"></span></span><span class="txt">${T.lanceur}</span>`;
  const boite = document.createElement('section');
  boite.className = 'chat'; boite.hidden = true; boite.setAttribute('role', 'dialog'); boite.setAttribute('aria-label', T.titre);
  boite.innerHTML = `<header class="chat-tete"><span class="chat-avatar">${ICO.piscine}</span><div><strong>${T.titre}</strong><small>${T.statut}</small></div><button class="rond" type="button" data-fermer aria-label="${T.fermer}">${ICO.x}</button></header>
<div class="chat-fil" aria-live="polite"></div><div class="chat-choix"></div>
<form class="chat-saisie"><input type="text" autocomplete="off" placeholder="${T.place}" aria-label="${T.place}"><button type="submit" aria-label="${T.envoyer}">${ICO.envoi}</button></form><p class="chat-note">${T.note}</p>`;
  document.body.append(lanceur, boite);
  const fil = boite.querySelector('.chat-fil'), choix = boite.querySelector('.chat-choix'), champ = boite.querySelector('input');

  const ajouter = (html, qui) => { const m = document.createElement('div'); m.className = 'msg ' + qui; m.innerHTML = html; fil.append(m); fil.scrollTop = fil.scrollHeight; };
  const boutons = liste => { choix.innerHTML = ''; liste.forEach(([v, l]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.dataset.v = v; choix.append(b); }); };
  const accueilChoix = () => boutons(T.choix.map(x => [x, x]));
  function repondre(txt, valeur) {
    if (etape >= 0) {
      const [cle, , opts] = ETAPES[etape];
      const o = opts.find(([v, l]) => v === valeur || l.toLowerCase() === txt.toLowerCase());
      if (!o) return [(fr ? 'Choisissez une des options ci-dessous : ' : 'Pick one of the options below: ') + ETAPES[etape][1], opts];
      rep[cle] = o[0]; etape++;
      if (etape < ETAPES.length) return [ETAPES[etape][1], ETAPES[etape][2]];
      etape = -1;
      const url = `${C.soumission}?service=${rep.service}&type=${rep.type}&ville=${rep.ville}`;
      return [(fr ? 'Merci ! Le service est déjà choisi dans le formulaire, et vos réponses y sont reprises. Il reste vos coordonnées, et des photos si vous en avez.' : 'Thanks! The service is already selected in the form and your answers are carried over. All that is left is your contact details, and photos if you have some.') + lien(url, fr ? 'Finir ma soumission' : 'Finish my quote'), null];
    }
    const t = txt.toLowerCase().normalize('NFC');
    const r = R.find(([re]) => re.test(t));
    const out = r ? r[1]() : inconnu;
    return [out, etape >= 0 ? ETAPES[0][2] : null];
  }
  function envoyer(txt, valeur) {
    if (!txt.trim()) return;
    ajouter(txt.replace(/</g, '&lt;'), 'moi');
    const tape = document.createElement('div'); tape.className = 'msg bot tape'; tape.innerHTML = '<i></i><i></i><i></i>'; fil.append(tape); fil.scrollTop = fil.scrollHeight;
    setTimeout(() => {
      tape.remove();
      const [html, opts] = repondre(txt, valeur);
      ajouter(html, 'bot');
      opts ? boutons(opts) : accueilChoix();
    }, 650);
  }
  let pret = false;
  function ouvrir(o) {
    boite.hidden = !o; document.documentElement.classList.toggle('chat-ouvert', o);
    lanceur.setAttribute('aria-expanded', String(o));
    if (o && !pret) { pret = true; ajouter(T.bonjour, 'bot'); accueilChoix(); }
    (o ? champ : lanceur).focus({ preventScroll: true });
  }
  lanceur.addEventListener('click', () => ouvrir(true));
  boite.querySelector('[data-fermer]').addEventListener('click', () => ouvrir(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !boite.hidden) ouvrir(false); });
  choix.addEventListener('click', e => { const b = e.target.closest('button'); if (b) envoyer(b.textContent, b.dataset.v); });
  boite.querySelector('form').addEventListener('submit', e => { e.preventDefault(); envoyer(champ.value); champ.value = ''; });
}
