// Logique métier partagée par le générateur (Node) et les formulaires (navigateur). Aucune dépendance.

// Prix d'exemple pour la démo (à fixer avec Morad)
export const TARIFS = {
  ouverture: { creusee: 289, horsterre: 249 },
  fermeture: { creusee: 269, horsterre: 229 },
  forfaits: { argent: 89, or: 149, diamant: 239 },
  options: { analyse: 25, couverture: 60 },
};
export const PRIX = { ouverture: 289, fermeture: 269, argent: 89, or: 149, diamant: 239 };

const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

// Prix d'un service réservable, taxes comprises. null si le service est sur soumission.
export function prixService(service, { type = 'creusee', province = 'QC', options = [] } = {}) {
  const base = TARIFS[service]?.[type];
  if (base == null) return null;
  const sousTotal = r2(base + options.reduce((s, o) => s + (TARIFS.options[o] || 0), 0));
  if (province === 'ON') { const tvh = r2(sousTotal * 0.13); return { sousTotal, tvh, total: r2(sousTotal + tvh) }; }
  const tps = r2(sousTotal * 0.05), tvq = r2(sousTotal * 0.09975);
  return { sousTotal, tps, tvq, total: r2(sousTotal + tps + tvq) };
}

// Jours proposés à la réservation : pas de dimanche, pas de jour plein. Dates ISO AAAA-MM-JJ.
export function datesDisponibles(debut, nbJours, reservations = {}, capaciteParJour = 6) {
  const [a, m, j] = debut.split('-').map(Number);
  const out = [];
  for (let i = 0; i < nbJours; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i));
    const iso = d.toISOString().slice(0, 10);
    if (d.getUTCDay() === 0) continue;
    if ((reservations[iso] || 0) >= capaciteParJour) continue;
    out.push(iso);
  }
  return out;
}

// Questions de l'étape 2, selon le service (feuille de Morad, partie 5)
const L = (fr, en) => ({ fr, en });
const TYPE = { nom: 'type', type: 'radio', requis: true, label: L('Type de piscine', 'Pool type'), options: [['creusee', L('Creusée', 'In-ground')], ['horsterre', L('Hors terre', 'Above-ground')]] };
const FORME = { nom: 'forme', type: 'select', requis: true, label: L('Forme', 'Shape'), options: [['rectangulaire', L('Rectangulaire', 'Rectangular')], ['libre', L('Forme libre', 'Free-form')], ['ovale', L('Ovale', 'Oval')], ['ronde', L('Ronde', 'Round')], ['autre', L('Autre', 'Other')]] };
const DIM = { nom: 'dimensions', type: 'text', requis: true, label: L('Dimensions', 'Size'), aide: L('Par exemple 16 x 32 pi', 'For example 16 x 32 ft') };
const PHOTOS = { nom: 'photos', type: 'file', requis: false, label: L('Photos', 'Photos'), aide: L('Jusqu\'à 6 photos. Elles nous aident à vous donner un prix juste.', 'Up to 6 photos. They help us give you an accurate price.') };
const DESC = (requis = false) => ({ nom: 'description', type: 'textarea', requis, label: L('Description', 'Description'), aide: L('Ce que vous voyez, depuis quand, ce que vous voulez.', 'What you see, since when, what you want.') });
const MOMENT = { nom: 'moment', type: 'select', requis: false, label: L('Date souhaitée', 'Preferred timing'), options: [['printemps', L('Ce printemps', 'This spring')], ['ete', L('Cet été', 'This summer')], ['automne', L('Cet automne', 'This fall')], ['flexible', L('Je suis flexible', 'I am flexible')]] };

export const QUESTIONS = {
  ouverture: [TYPE, { nom: 'options', type: 'checkbox', requis: false, label: L('Options', 'Options'), options: [['analyse', L('Analyse complète de l\'eau (+25 $)', 'Full water test (+$25)')], ['couverture', L('Retrait de couverture de sécurité (+60 $)', 'Safety cover removal (+$60)')]] }],
  fermeture: [TYPE, { nom: 'options', type: 'checkbox', requis: false, label: L('Options', 'Options'), options: [['analyse', L('Analyse complète de l\'eau (+25 $)', 'Full water test (+$25)')], ['couverture', L('Pose de couverture de sécurité (+60 $)', 'Safety cover installation (+$60)')]] }],
  entretien: [{ nom: 'forfait', type: 'radio', requis: true, label: L('Forfait', 'Plan'), options: [['argent', L('Argent, 89 $ / mois', 'Silver, $89 / mo')], ['or', L('Or, 149 $ / mois', 'Gold, $149 / mo')], ['diamant', L('Diamant, 239 $ / mois', 'Diamond, $239 / mo')]] }, TYPE, { ...DIM, requis: false }, { nom: 'equipements', type: 'checkbox', requis: false, label: L('Équipements', 'Equipment'), options: [['thermopompe', L('Thermopompe', 'Heat pump')], ['sel', L('Système au sel', 'Salt system')], ['robot', L('Robot nettoyeur', 'Robotic cleaner')]] }],
  toile: [FORME, DIM, { nom: 'profondeur', type: 'text', requis: true, label: L('Profondeur', 'Depth'), aide: L('Par exemple 3 à 8 pi', 'For example 3 to 8 ft') }, { nom: 'age', type: 'select', requis: true, label: L('Âge de la toile actuelle', 'Current liner age'), options: [['moins5', L('Moins de 5 ans', 'Under 5 years')], ['5a10', L('5 à 10 ans', '5 to 10 years')], ['plus10', L('Plus de 10 ans', 'Over 10 years')], ['inconnu', L('Je ne sais pas', 'I do not know')]] }, PHOTOS, MOMENT],
  renovation: [{ nom: 'travaux', type: 'checkbox', requis: true, label: L('Travaux souhaités', 'Work needed'), options: [['toile', L('Toile', 'Liner')], ['ecumoire', L('Écumoire', 'Skimmer')], ['retours', L('Retours', 'Returns')], ['marches', L('Marches', 'Steps')], ['pompe', L('Pompe', 'Pump')], ['filtration', L('Filtration', 'Filtration')], ['thermopompe', L('Thermopompe', 'Heat pump')], ['chauffage', L('Chauffage', 'Heater')]] }, PHOTOS, DESC()],
  installation: [{ nom: 'typeProjet', type: 'select', requis: true, label: L('Type de piscine', 'Pool type'), options: [['creusee', L('Creusée', 'In-ground')], ['horsterre', L('Hors terre', 'Above-ground')], ['inconnu', L('Je ne sais pas encore', 'Not sure yet')]] }, { ...DIM, label: L('Dimensions souhaitées', 'Desired size') }, { nom: 'acces', type: 'select', requis: true, label: L('Accès à la cour', 'Yard access'), options: [['large', L('Large, plus de 3 m', 'Wide, over 3 m')], ['etroit', L('Étroit', 'Narrow')], ['inconnu', L('Je ne sais pas', 'Not sure')]] }, { nom: 'delai', type: 'select', requis: true, label: L('Délai', 'Timeline'), options: [['2027', L('Été 2027', 'Summer 2027')], ['2028', L('2028', '2028')], ['reflexion', L('Je me renseigne', 'Just looking')]] }, { nom: 'budget', type: 'select', requis: true, label: L('Budget indicatif', 'Rough budget'), options: [['moins40', L('Moins de 40 000 $', 'Under $40,000')], ['40a70', L('40 000 à 70 000 $', '$40,000 to $70,000')], ['plus70', L('Plus de 70 000 $', 'Over $70,000')], ['inconnu', L('Je ne sais pas', 'Not sure')]] }, { ...PHOTOS, label: L('Photos du terrain', 'Photos of the yard') }],
  horsterre: [{ nom: 'besoin', type: 'select', requis: true, label: L('Votre besoin', 'What you need'), options: [['achat', L('Achat d\'une piscine', 'Buy a pool')], ['montage', L('Montage', 'Assembly')], ['demontage', L('Démontage', 'Removal')], ['toile', L('Changement de toile', 'Liner replacement')]] }, { nom: 'diametre', type: 'text', requis: false, label: L('Diamètre ou dimensions', 'Diameter or size'), aide: L('Par exemple 24 pi', 'For example 24 ft') }, PHOTOS],
  reparation: [{ nom: 'probleme', type: 'select', requis: true, label: L('Type de problème', 'Type of problem'), options: [['fuite', L('Fuite d\'eau', 'Water leak')], ['pompe', L('Pompe', 'Pump')], ['filtre', L('Filtre', 'Filter')], ['thermopompe', L('Thermopompe', 'Heat pump')], ['toile', L('Toile déchirée ou décrochée', 'Torn or loose liner')], ['autre', L('Autre', 'Other')]] }, { nom: 'urgence', type: 'radio', requis: true, label: L('Urgence', 'Urgency'), options: [['urgent', L('Urgent', 'Urgent')], ['semaine', L('Cette semaine', 'This week')], ['flexible', L('Pas pressé', 'No rush')]] }, DESC(true), PHOTOS],
  equipements: [{ nom: 'equipement', type: 'select', requis: true, label: L('Équipement', 'Equipment'), options: [['pompe', L('Pompe', 'Pump')], ['filtre', L('Filtre', 'Filter')], ['thermopompe', L('Thermopompe', 'Heat pump')], ['sel', L('Système au sel', 'Salt system')], ['autre', L('Autre', 'Other')]] }, DESC(), PHOTOS],
  couvertures: [FORME, DIM, PHOTOS],
  analyse: [DESC(true)],
  produits: [DESC(true)],
};

export const SERVICES_FORM = [
  ['ouverture', L('Ouverture', 'Opening')], ['fermeture', L('Fermeture', 'Closing')], ['entretien', L('Entretien', 'Maintenance')], ['toile', L('Changement de toile', 'Liner replacement')],
  ['renovation', L('Rénovation', 'Renovation')], ['installation', L('Piscine neuve', 'New pool')], ['horsterre', L('Hors terre', 'Above-ground')], ['reparation', L('Réparation ou fuite', 'Repair or leak')],
  ['equipements', L('Pompe, filtre, thermopompe', 'Pump, filter, heat pump')], ['couvertures', L('Couverture de sécurité', 'Safety cover')], ['analyse', L('Analyse d\'eau', 'Water testing')], ['produits', L('Produits', 'Supplies')],
];

const MSG = {
  fr: { requis: 'Ce champ est obligatoire.', choix: 'Choisissez une option.', service: 'Choisissez un service.', courriel: 'Entrez un courriel valide, par exemple nom@exemple.ca.', telephone: 'Entrez un numéro à 10 chiffres, par exemple 819-555-0142.', consentement: 'Cochez la case pour que l\'on puisse vous répondre.', unAuMoins: 'Cochez au moins une option.' },
  en: { requis: 'This field is required.', choix: 'Choose an option.', service: 'Choose a service.', courriel: 'Enter a valid email, for example name@example.com.', telephone: 'Enter a 10-digit number, for example 819-555-0142.', consentement: 'Check the box so we can reply to you.', unAuMoins: 'Check at least one option.' },
};
const vide = v => v == null || (Array.isArray(v) ? v.length === 0 : String(v).trim() === '');

// Valide une étape du formulaire de soumission. Renvoie { ok, erreurs: { champ: message } }.
export function validerEtape(etape, donnees, service, lang = 'fr') {
  const M = MSG[lang] || MSG.fr; const e = {};
  if (etape === 1) {
    if (!QUESTIONS[service] && !QUESTIONS[donnees.service]) e.service = M.service;
  } else if (etape === 2) {
    for (const q of QUESTIONS[service] || []) {
      if (!q.requis || !vide(donnees[q.nom])) continue;
      e[q.nom] = q.type === 'checkbox' ? M.unAuMoins : (q.type === 'select' || q.type === 'radio') ? M.choix : M.requis;
    }
  } else if (etape === 3) {
    for (const k of ['nom', 'adresse', 'ville']) if (vide(donnees[k])) e[k] = M.requis;
    if (vide(donnees.courriel)) e.courriel = M.requis;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(donnees.courriel).trim())) e.courriel = M.courriel;
    const chiffres = String(donnees.telephone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (vide(donnees.telephone)) e.telephone = M.requis;
    else if (chiffres.length !== 10) e.telephone = M.telephone;
    if (!donnees.consentement) e.consentement = M.consentement;
  }
  return { ok: Object.keys(e).length === 0, erreurs: e };
}
