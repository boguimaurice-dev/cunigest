/* CuniGest — modèle de données et jeu de démonstration */

import {
  addDays,
  todayISO,
  uid,
  DEFAULT_CURRENCY,
} from './utils.js';

export const STATE_VERSION = 1;

export function createBlankState(nowDate = new Date()) {
  const nowIso = nowDate.toISOString();
  const today = todayISO(nowDate);
  return {
    version: STATE_VERSION,
    meta: {
      onboarded: false,
      demo: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    farm: {
      name: 'Mon élevage',
      manager: '',
      country: 'Côte d’Ivoire',
      location: '',
      phone: '',
      vetName: '',
      vetPhone: '',
      currency: DEFAULT_CURRENCY,
      startDate: today,
      openingCash: 0,
    },
    settings: {
      voiceEnabled: true,
      voiceRate: 1,
      ai: {
        enabled: false,
        provider: 'deepseek',
        baseUrl: 'https://api.deepseek.com',
        model: 'deepseek-chat',
        apiKey: '',
        temperature: 0.4,
      },
    },
    cages: [],
    animals: [],
    matings: [],
    litters: [],
    weights: [],
    health: [],
    feedItems: [],
    feedMovements: [],
    transactions: [],
  };
}

function pad3(value) {
  return String(value).padStart(3, '0');
}

function makeAnimal(defaults, extra) {
  return {
    id: '',
    code: '',
    name: '',
    sex: '?',
    breed: '',
    birthDate: '',
    category: 'jeune',
    status: 'actif',
    cageId: null,
    origin: 'naissance',
    entryDate: '',
    purchasePrice: 0,
    salePrice: null,
    saleDate: null,
    deathDate: null,
    exitDate: null,
    motherId: null,
    fatherId: null,
    litterId: null,
    notes: '',
    createdAt: defaults.nowIso,
    ...extra,
  };
}

export function createDemoState(nowDate = new Date()) {
  const state = createBlankState(nowDate);
  const today = todayISO(nowDate);
  const ago = (days) => addDays(today, -days);
  const future = (days) => addDays(today, days);
  const nowIso = nowDate.toISOString();

  state.meta = {
    onboarded: true,
    demo: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  state.farm = {
    name: 'Ferme Les Petits Bondisseurs',
    manager: 'Aïcha Koné',
    country: 'Côte d’Ivoire',
    location: 'Abidjan — Bingerville',
    phone: '+225 07 12 34 56 78',
    vetName: 'Dr Koffi',
    vetPhone: '+225 01 23 45 67 89',
    currency: 'FCFA',
    startDate: ago(150),
    openingCash: 500000,
  };

  state.cages = [
    { id: 'c1', name: 'Maternité 1', type: 'maternite', capacity: 10, location: 'Sous le manguier', notes: 'Réservée aux femelles avec portée.' },
    { id: 'c2', name: 'Reproduction A', type: 'reproduction', capacity: 8, location: 'Hangar principal', notes: 'Adultes reproducteurs.' },
    { id: 'c3', name: 'Engraissement 1', type: 'engraissement', capacity: 20, location: 'Hangar principal', notes: 'Lapins en croissance.' },
    { id: 'c4', name: 'Quarantaine', type: 'quarantaine', capacity: 4, location: 'Arrière-cour', notes: 'Nouveaux arrivants et animaux malades.' },
    { id: 'c5', name: 'Maternité 2', type: 'maternite', capacity: 10, location: 'Hangar principal', notes: 'Portée de Noisette.' },
  ];

  const animals = [];
  const addAnimal = (extra) => {
    const animal = makeAnimal({ nowIso }, extra);
    animals.push(animal);
    return animal;
  };

  // Adultes
  addAnimal({ id: 'a_b001', code: 'B-001', name: 'Moka', sex: 'M', breed: 'Néo-Zélandais', birthDate: ago(420), category: 'reproducteur', cageId: 'c2', origin: 'achat', entryDate: ago(240), purchasePrice: 25000, notes: 'Mâle reproducteur calme, bon libido.' });
  addAnimal({ id: 'a_b002', code: 'B-002', name: 'Cacao', sex: 'M', breed: 'Californien', birthDate: ago(270), category: 'reproducteur', cageId: 'c2', origin: 'achat', entryDate: ago(120), purchasePrice: 20000, notes: 'Bon gabarit, utilisé en alternance avec Moka.' });
  addAnimal({ id: 'a_f001', code: 'F-001', name: 'Vanille', sex: 'F', breed: 'Néo-Zélandaise', birthDate: ago(360), category: 'reproductrice', cageId: 'c1', origin: 'achat', entryDate: ago(300), purchasePrice: 22000, notes: 'Très bonne mère, portées régulières.' });
  addAnimal({ id: 'a_f002', code: 'F-002', name: 'Noisette', sex: 'F', breed: 'Californienne', birthDate: ago(300), category: 'reproductrice', cageId: 'c5', origin: 'achat', entryDate: ago(240), purchasePrice: 20000, notes: 'Portée de 7 lapereaux à sevrer.' });
  addAnimal({ id: 'a_f003', code: 'F-003', name: 'Bintou', sex: 'F', breed: 'Race locale améliorée', birthDate: ago(250), category: 'reproductrice', cageId: 'c2', origin: 'achat', entryDate: ago(170), purchasePrice: 15000, notes: 'Gestante, mise bas attendue.' });
  addAnimal({ id: 'a_f004', code: 'F-004', name: 'Rokia', sex: 'F', breed: 'Argenté de Champagne', birthDate: ago(285), category: 'reproductrice', cageId: 'c2', origin: 'achat', entryDate: ago(190), purchasePrice: 18000, notes: 'Saillie récente à confirmer.' });
  addAnimal({ id: 'a_f005', code: 'F-005', name: 'Safran', sex: 'F', breed: 'Néo-Zélandaise', birthDate: ago(150), category: 'jeune', cageId: 'c2', origin: 'achat', entryDate: ago(90), purchasePrice: 10000, notes: 'Future reproductrice, à mettre à la reproduction vers 5 mois.' });
  addAnimal({ id: 'a_f006', code: 'F-006', name: 'Yoyo', sex: 'F', breed: 'Californienne', birthDate: ago(100), category: 'jeune', cageId: 'c2', origin: 'naissance', entryDate: ago(100), notes: 'Jeune femelle née sur la ferme.' });

  // Portée P-001 (Vanille × Moka) : 9 nés vivants, sevrés.
  for (let i = 1; i <= 9; i += 1) {
    const code = `K-${pad3(i)}`;
    const extra = { id: `a_k${pad3(i)}`, code, sex: '?', breed: 'Néo-Zélandais', birthDate: ago(120), category: 'engraissement', cageId: 'c3', origin: 'naissance', entryDate: ago(120), motherId: 'a_f001', fatherId: 'a_b001', litterId: 'l1', notes: '' };
    if (i === 6) Object.assign(extra, { status: 'vendu', saleDate: ago(40), salePrice: 12000, exitDate: ago(40) });
    if (i === 7) Object.assign(extra, { status: 'vendu', saleDate: ago(8), salePrice: 12000, exitDate: ago(8) });
    if (i === 8) Object.assign(extra, { status: 'vendu', saleDate: ago(15), salePrice: 12000, exitDate: ago(15) });
    if (i === 9) Object.assign(extra, { status: 'mort', deathDate: ago(60), exitDate: ago(60), notes: 'Mort subite, cause non déterminée.' });
    addAnimal(extra);
  }

  // Portée P-002 (Noisette × Cacao) : 7 nés vivants, non sevrés.
  for (let i = 10; i <= 16; i += 1) {
    addAnimal({
      id: `a_k${pad3(i)}`,
      code: `K-${pad3(i)}`,
      sex: '?',
      breed: 'Californien',
      birthDate: ago(36),
      category: 'jeune',
      cageId: 'c5',
      origin: 'naissance',
      entryDate: ago(36),
      motherId: 'a_f002',
      fatherId: 'a_b002',
      litterId: 'l2',
      notes: i === 10 ? 'Suivi de près (rhinite).' : '',
    });
  }

  // Portée P-003 (Vanille × Moka) : 6 nés vivants, 1 mort-né.
  for (let i = 17; i <= 22; i += 1) {
    addAnimal({
      id: `a_k${pad3(i)}`,
      code: `K-${pad3(i)}`,
      sex: '?',
      breed: 'Néo-Zélandais',
      birthDate: ago(18),
      category: 'jeune',
      cageId: 'c1',
      origin: 'naissance',
      entryDate: ago(18),
      motherId: 'a_f001',
      fatherId: 'a_b001',
      litterId: 'l3',
      notes: '',
    });
  }

  state.animals = animals;

  state.litters = [
    { id: 'l1', code: 'P-001', doeId: 'a_f001', buckId: 'a_b001', matingId: 'm1', birthDate: ago(120), bornAlive: 9, stillborn: 0, weaningDate: ago(85), notes: 'Très bonne croissance.' },
    { id: 'l2', code: 'P-002', doeId: 'a_f002', buckId: 'a_b002', matingId: 'm2', birthDate: ago(36), bornAlive: 7, stillborn: 0, weaningDate: null, notes: 'Sevrage à programmer.' },
    { id: 'l3', code: 'P-003', doeId: 'a_f001', buckId: 'a_b001', matingId: 'm3', birthDate: ago(18), bornAlive: 6, stillborn: 1, weaningDate: null, notes: '1 mort-né.' },
  ];

  state.matings = [
    { id: 'm1', doeId: 'a_f001', buckId: 'a_b001', date: ago(151), expectedKindlingDate: ago(120), status: 'mise_bas', kindlingDate: ago(120), litterId: 'l1', notes: '' },
    { id: 'm2', doeId: 'a_f002', buckId: 'a_b002', date: ago(67), expectedKindlingDate: ago(36), status: 'mise_bas', kindlingDate: ago(36), litterId: 'l2', notes: '' },
    { id: 'm3', doeId: 'a_f001', buckId: 'a_b001', date: ago(49), expectedKindlingDate: ago(18), status: 'mise_bas', kindlingDate: ago(18), litterId: 'l3', notes: '' },
    { id: 'm4', doeId: 'a_f003', buckId: 'a_b002', date: ago(24), expectedKindlingDate: future(7), status: 'gestante', kindlingDate: null, litterId: null, notes: 'Gestation confirmée.' },
    { id: 'm5', doeId: 'a_f004', buckId: 'a_b001', date: ago(12), expectedKindlingDate: future(19), status: 'attente', kindlingDate: null, litterId: null, notes: 'À confirmer dans quelques jours.' },
    { id: 'm6', doeId: 'a_f003', buckId: 'a_b001', date: ago(85), expectedKindlingDate: ago(54), status: 'non_gestante', kindlingDate: null, litterId: null, notes: 'Saillie non fécondante.' },
  ];

  // Portées
  state.weights = [];
  let weightCounter = 0;
  const addWeight = (animalId, date, weightKg, notes = '') => {
    weightCounter += 1;
    state.weights.push({ id: `w${String(weightCounter).padStart(3, '0')}`, animalId, date, weightKg, notes });
  };

  const adultWeights = {
    a_b001: [[45, 3.5], [5, 3.7]],
    a_b002: [[40, 3.2], [4, 3.3]],
    a_f001: [[40, 3.1], [4, 3.2]],
    a_f002: [[30, 2.9], [2, 3.0]],
    a_f003: [[35, 2.8], [3, 3.0]],
    a_f004: [[32, 2.7], [5, 2.8]],
    a_f005: [[30, 2.0], [2, 2.2]],
    a_f006: [[30, 1.8], [3, 1.95]],
  };
  for (const [animalId, entries] of Object.entries(adultWeights)) {
    for (const [daysAgo, kg] of entries) addWeight(animalId, ago(daysAgo), kg, 'Contrôle de croissance');
  }

  for (let i = 1; i <= 5; i += 1) {
    addWeight(`a_k${pad3(i)}`, ago(30), Number((2.1 + i * 0.03).toFixed(2)), 'Pesée mensuelle');
    addWeight(`a_k${pad3(i)}`, ago(2 + i), Number((2.6 + i * 0.06).toFixed(2)), 'Pesée avant vente');
  }
  for (let i = 10; i <= 16; i += 1) {
    addWeight(`a_k${pad3(i)}`, ago(2), Number((0.82 + (i - 10) * 0.02).toFixed(2)), 'Pesée de contrôle');
  }
  for (let i = 17; i <= 22; i += 1) {
    addWeight(`a_k${pad3(i)}`, ago(2), Number((0.45 + (i - 17) * 0.025).toFixed(2)), 'Pesée de contrôle');
  }

  state.health = [
    { id: 'ht_mortalite', animalId: 'a_k009', date: ago(60), type: 'mortalite', title: 'Mort subite', symptoms: 'Aucun signe particulier la veille', diagnosis: 'Cause non déterminée', product: '', dosage: '', withdrawalDays: 0, withdrawalEnd: null, cost: 0, vet: '', status: 'termine', endDate: ago(60), notes: 'Surveiller l’hygiène du clapier.', transactionId: null },
    { id: 'ht_rhinite', animalId: 'a_k010', date: ago(2), type: 'traitement', title: 'Traitement respiratoire', symptoms: 'Éternuements et nez humide', diagnosis: 'Rhinite suspecte', product: 'Amoxicilline 15 %', dosage: 'Selon prescription vétérinaire, 5 jours', withdrawalDays: 10, withdrawalEnd: future(8), cost: 3500, vet: 'Dr Koffi', status: 'en_cours', endDate: null, notes: 'Isoler l’animal si les symptômes s’aggravent.', transactionId: 'tx_health_current' },
    { id: 'ht_controle', animalId: 'a_f002', date: ago(25), type: 'controle', title: 'Contrôle post-partum', symptoms: 'Bon état général', diagnosis: 'Aucune anomalie', product: '', dosage: '', withdrawalDays: 0, withdrawalEnd: null, cost: 0, vet: '', status: 'termine', endDate: ago(25), notes: '', transactionId: null },
    { id: 'ht_deparasitage', animalId: 'a_b001', date: ago(40), type: 'deparasitage', title: 'Déparasitage interne', symptoms: '', diagnosis: 'Prévention', product: 'Ivermectine', dosage: 'Selon prescription', withdrawalDays: 14, withdrawalEnd: ago(26), cost: 2000, vet: '', status: 'termine', endDate: ago(40), notes: '', transactionId: null },
    { id: 'ht_vitamines', animalId: 'a_f001', date: ago(16), type: 'traitement', title: 'Vitamines post-partum', symptoms: '', diagnosis: 'Récupération post-mise bas', product: 'Complexe vitaminique', dosage: 'Selon prescription', withdrawalDays: 0, withdrawalEnd: null, cost: 1500, vet: '', status: 'termine', endDate: ago(16), notes: '', transactionId: null },
  ];

  state.feedItems = [
    { id: 'f1', name: 'Provende de reproduction', category: 'concentre', unit: 'kg', stockQty: 38, minStock: 25, unitPrice: 600, supplier: 'Provendi CI', notes: 'Formule 16 % de protéines.' },
    { id: 'f2', name: 'Provende de croissance', category: 'concentre', unit: 'kg', stockQty: 62, minStock: 30, unitPrice: 550, supplier: 'Provendi CI', notes: '' },
    { id: 'f3', name: 'Son de blé', category: 'concentre', unit: 'kg', stockQty: 45, minStock: 20, unitPrice: 300, supplier: 'Moulin du quartier', notes: '' },
    { id: 'f4', name: 'Foin de Panicum', category: 'foin', unit: 'botte', stockQty: 14, minStock: 8, unitPrice: 1500, supplier: 'Producteur local', notes: '' },
    { id: 'f5', name: 'Feuilles de patate douce', category: 'fourrage', unit: 'kg', stockQty: 35, minStock: 15, unitPrice: 150, supplier: 'Maraîcher voisin', notes: 'À donner après flétrissement.' },
    { id: 'f6', name: 'Moringa', category: 'fourrage', unit: 'kg', stockQty: 12, minStock: 15, unitPrice: 250, supplier: 'Récolte de la ferme', notes: 'Complément protéique.' },
    { id: 'f7', name: 'Minéraux', category: 'mineraux', unit: 'kg', stockQty: 4, minStock: 5, unitPrice: 900, supplier: 'Agro-Service', notes: '' },
  ];

  state.feedMovements = [
    { id: 'fm1', feedId: 'f6', type: 'entree', qty: 10, date: ago(15), unitCost: 0, notes: 'Récolte de la ferme' },
    { id: 'fm2', feedId: 'f1', type: 'entree', qty: 20, date: ago(12), unitCost: 600, notes: 'Achat provende reproduction' },
    { id: 'fm3', feedId: 'f2', type: 'sortie', qty: 14, date: ago(6), unitCost: null, notes: 'Distribution' },
    { id: 'fm4', feedId: 'f4', type: 'sortie', qty: 2, date: ago(4), unitCost: null, notes: 'Distribution' },
    { id: 'fm5', feedId: 'f1', type: 'sortie', qty: 8, date: ago(3), unitCost: null, notes: 'Distribution' },
    { id: 'fm6', feedId: 'f7', type: 'sortie', qty: 1, date: ago(2), unitCost: null, notes: 'Distribution' },
  ];

  state.transactions = [
    { id: 'tx_meat_1', date: ago(110), type: 'revenu', category: 'vente_viande', amount: 45000, label: 'Vente de viande — restaurant Le Baobab', quantity: 1, paymentMethod: 'mobile_money', notes: 'Lot de lapins abattus.', animalId: null, healthId: null },
    { id: 'tx_animals_1', date: ago(110), type: 'depense', category: 'achat_animaux', amount: 22000, label: 'Achat de Vanille', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_manure_1', date: ago(120), type: 'revenu', category: 'vente_fumier', amount: 10000, label: 'Vente de fumier — maraîcher', quantity: 1, paymentMethod: 'especes', notes: 'Fumier composté.', animalId: null, healthId: null },
    { id: 'tx_feed_1', date: ago(100), type: 'depense', category: 'alimentation', amount: 25000, label: 'Achat provende et son de blé', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_health_1', date: ago(95), type: 'depense', category: 'sante', amount: 8000, label: 'Produits vétérinaires', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_animals_2', date: ago(90), type: 'depense', category: 'achat_animaux', amount: 15000, label: 'Achat de Safran', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_feed_2', date: ago(80), type: 'depense', category: 'alimentation', amount: 25000, label: 'Achat provende', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_meat_2', date: ago(75), type: 'revenu', category: 'vente_viande', amount: 40000, label: 'Vente de viande — lot familial', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_manure_2', date: ago(70), type: 'revenu', category: 'vente_fumier', amount: 12000, label: 'Vente de fumier', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_equipment', date: ago(60), type: 'depense', category: 'equipement', amount: 25000, label: 'Aménagement du clapier — bois et grillage', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_feed_3', date: ago(55), type: 'depense', category: 'alimentation', amount: 25000, label: 'Achat provende', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_meat_3', date: ago(45), type: 'revenu', category: 'vente_viande', amount: 35000, label: 'Vente de viande — restaurant', quantity: 1, paymentMethod: 'mobile_money', notes: '', animalId: null, healthId: null },
    { id: 'tx_labor_1', date: ago(45), type: 'depense', category: 'main_oeuvre', amount: 15000, label: 'Aide saisonnière — nettoyage et fourrage', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_sale_1', date: ago(40), type: 'revenu', category: 'vente_animaux', amount: 12000, label: 'Vente de K-006', quantity: 1, paymentMethod: 'especes', notes: 'Lapin de 4 mois.', animalId: 'a_k006', healthId: null },
    { id: 'tx_feed_4', date: ago(30), type: 'depense', category: 'alimentation', amount: 25000, label: 'Achat provende', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_manure_3', date: ago(25), type: 'revenu', category: 'vente_fumier', amount: 8000, label: 'Vente de fumier', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_labor_2', date: ago(20), type: 'depense', category: 'main_oeuvre', amount: 15000, label: 'Aide ponctuelle', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_meat_4', date: ago(18), type: 'revenu', category: 'vente_viande', amount: 30000, label: 'Vente de viande — restaurant', quantity: 1, paymentMethod: 'mobile_money', notes: '', animalId: null, healthId: null },
    { id: 'tx_sale_2', date: ago(15), type: 'revenu', category: 'vente_animaux', amount: 12000, label: 'Vente de K-008', quantity: 1, paymentMethod: 'especes', notes: '', animalId: 'a_k008', healthId: null },
    { id: 'tx_feed_5', date: ago(12), type: 'depense', category: 'alimentation', amount: 12000, label: 'Achat provende de reproduction', quantity: 20, paymentMethod: 'especes', notes: '20 kg.', animalId: null, healthId: null },
    { id: 'tx_sale_3', date: ago(8), type: 'revenu', category: 'vente_animaux', amount: 12000, label: 'Vente de K-007', quantity: 1, paymentMethod: 'especes', notes: '', animalId: 'a_k007', healthId: null },
    { id: 'tx_water', date: ago(8), type: 'depense', category: 'eau_electricite', amount: 6000, label: 'Eau et électricité', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_manure_4', date: ago(5), type: 'revenu', category: 'vente_fumier', amount: 6000, label: 'Vente de fumier', quantity: 1, paymentMethod: 'especes', notes: '', animalId: null, healthId: null },
    { id: 'tx_health_current', date: ago(2), type: 'depense', category: 'sante', amount: 3500, label: 'Traitement K-010', quantity: 1, paymentMethod: 'especes', notes: 'Amoxicilline et soins.', animalId: 'a_k010', healthId: 'ht_rhinite' },
  ];

  state.meta.updatedAt = nowIso;
  return state;
}

/** Crée un identifiant vide utile pour les nouveaux enregistrements. */
export function newId(prefix) {
  return uid(prefix);
}
