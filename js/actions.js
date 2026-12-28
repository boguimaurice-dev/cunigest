/* CuniGest — opérations métier validées.
 * Chaque fonction reçoit l'état complet, le modifie et renvoie l'élément créé ou modifié.
 */

import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  EXPENSE_LABELS,
  FEED_CATEGORIES,
  FEED_CATEGORY_LABELS,
  FEED_UNITS,
  HEALTH_STATUSES,
  HEALTH_TYPES,
  HEALTH_TYPE_LABELS,
  INCOME_CATEGORIES,
  INCOME_LABELS,
  ORIGINS,
  PAYMENT_METHODS,
  STATUS_LABELS,
  addDays,
  animalLabel,
  parseISO,
  toISO,
  todayISO,
  uid,
} from './utils.js';
import { getActiveMatingForDoe, getAnimal } from './logic.js';

const CATEGORY_VALUES = new Set(Object.keys(CATEGORY_LABELS));
const STATUS_VALUES = new Set(Object.keys(STATUS_LABELS));
const ORIGIN_VALUES = new Set(ORIGINS.map((value) => value.value));
const HEALTH_TYPE_VALUES = new Set(HEALTH_TYPES.map((value) => value.value));
const HEALTH_STATUS_VALUES = new Set(HEALTH_STATUSES.map((value) => value.value));
const FEED_CATEGORY_VALUES = new Set(FEED_CATEGORIES.map((value) => value.value));
const FEED_UNIT_VALUES = new Set(FEED_UNITS.map((value) => value.value));
const INCOME_VALUES = new Set(INCOME_CATEGORIES.map((value) => value.value));
const EXPENSE_VALUES = new Set(EXPENSE_CATEGORIES.map((value) => value.value));
const PAYMENT_VALUES = new Set(PAYMENT_METHODS.map((value) => value.value));

const DONE_HEALTH_TYPES = new Set(['mortalite', 'vaccination', 'deparasitage', 'controle']);

function fail(message) {
  const error = new Error(message);
  error.name = 'CuniGestValidationError';
  throw error;
}

function requiredText(value, label) {
  const text = String(value ?? '').trim();
  if (!text) fail(`${label} est requis.`);
  return text;
}

function optionalText(value) {
  return String(value ?? '').trim();
}

function requireDate(value, label, { notFuture = true, fallback = '' } = {}) {
  const raw = String(value ?? '').trim() || fallback;
  if (!raw) fail(`${label} est requis.`);
  const parsed = parseISO(raw);
  if (!parsed) fail(`${label} n’est pas une date valide.`);
  const iso = toISO(parsed);
  if (notFuture && iso > todayISO()) fail(`${label} ne peut pas être dans le futur.`);
  return iso;
}

function requireNumber(value, label, { min = 0, max = 1e12, fallback } = {}) {
  if ((value === '' || value === null || value === undefined) && fallback === undefined) {
    fail(`${label} est requis.`);
  }
  const raw = value === '' || value === null || value === undefined ? fallback : value;
  const number = Number(String(raw ?? '').replace(',', '.'));
  if (!Number.isFinite(number)) fail(`${label} doit être un nombre valide.`);
  if (number < min) fail(`${label} doit être supérieur ou égal à ${min}.`);
  if (number > max) fail(`${label} est trop élevé.`);
  return number;
}

function requireInteger(value, label, { min = 0, max = 1000, fallback } = {}) {
  const number = requireNumber(value, label, { min, max, fallback });
  if (!Number.isInteger(number)) fail(`${label} doit être un nombre entier.`);
  return number;
}

function isChecked(value) {
  return value === true || value === 'on' || value === 'true' || value === '1' || value === 1;
}

function cleanPayment(value) {
  const payment = String(value || 'especes');
  return PAYMENT_VALUES.has(payment) ? payment : 'especes';
}

function ensureUniqueAnimalCode(state, code, exceptId = null) {
  const lower = code.toLowerCase();
  const duplicate = state.animals.some(
    (animal) => animal.id !== exceptId && String(animal.code).toLowerCase() === lower,
  );
  if (duplicate) fail(`Le matricule « ${code} » existe déjà.`);
}

function nextTrailingNumber(items, field = 'code') {
  return items.reduce((max, item) => {
    const match = String(item[field] || '').match(/(\d+)\s*$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
}

export function suggestAnimalCode(state, prefix = 'LAP') {
  const width = prefix === 'K' ? 3 : 4;
  const max = nextTrailingNumber(state.animals, 'code');
  return `${prefix}-${String(max + 1).padStart(width, '0')}`;
}

export function suggestLitterCode(state) {
  const max = nextTrailingNumber(state.litters, 'code');
  return `P-${String(max + 1).padStart(3, '0')}`;
}

function resolveCage(state, cageId) {
  if (!cageId) return null;
  const cage = state.cages.find((item) => item.id === cageId);
  if (!cage) fail('Le clapier sélectionné n’existe pas.');
  return cage.id;
}

function resolveParents(state, motherId, fatherId, selfId = null) {
  let mother = null;
  let father = null;
  if (motherId) {
    if (motherId === selfId) fail('Un animal ne peut pas être sa propre mère.');
    mother = getAnimal(state, motherId);
    if (!mother) fail('La mère sélectionnée n’existe pas.');
    if (mother.sex !== 'F') fail('La mère sélectionnée doit être une femelle.');
  }
  if (fatherId) {
    if (fatherId === selfId) fail('Un animal ne peut pas être son propre père.');
    father = getAnimal(state, fatherId);
    if (!father) fail('Le père sélectionné n’existe pas.');
    if (father.sex !== 'M') fail('Le père sélectionné doit être un mâle.');
  }
  return { mother, father };
}

function validateAnimalSexCategory(sex, category) {
  if (category === 'reproducteur' && sex !== 'M') {
    fail('Un reproducteur doit être de sexe mâle.');
  }
  if (category === 'reproductrice' && sex !== 'F') {
    fail('Une reproductrice doit être de sexe femelle.');
  }
}

function pushWeight(state, animalId, date, weightKg, notes = '') {
  const weight = {
    id: uid('w'),
    animalId,
    date,
    weightKg,
    notes,
  };
  state.weights.push(weight);
  return weight;
}

function pushTransaction(state, data) {
  const transaction = {
    id: uid('tx'),
    date: data.date,
    type: data.type,
    category: data.category,
    amount: data.amount,
    label: data.label,
    quantity: data.quantity ?? 1,
    paymentMethod: data.paymentMethod || 'especes',
    notes: data.notes || '',
    animalId: data.animalId || null,
    healthId: data.healthId || null,
  };
  state.transactions.push(transaction);
  return transaction;
}

/* -------------------------------------------------------------------------- */
/*                                  ANIMAUX                                   */
/* -------------------------------------------------------------------------- */

export function addAnimal(state, input) {
  const sex = ['F', 'M', '?'].includes(input.sex) ? input.sex : '?';
  const category = String(input.category || 'jeune');
  if (!CATEGORY_VALUES.has(category)) fail('Catégorie d’animal invalide.');
  validateAnimalSexCategory(sex, category);

  const birthDate = requireDate(input.birthDate, 'La date de naissance');
  const entryDate = requireDate(input.entryDate, 'La date d’entrée', {
    fallback: input.origin === 'naissance' ? birthDate : todayISO(),
  });
  if (entryDate < birthDate) fail('La date d’entrée ne peut pas précéder la naissance.');
  const origin = ORIGIN_VALUES.has(input.origin) ? input.origin : 'naissance';
  const code = requiredText(input.code || suggestAnimalCode(state), 'Le matricule');
  ensureUniqueAnimalCode(state, code);

  const motherId = input.motherId || null;
  const fatherId = input.fatherId || null;
  resolveParents(state, motherId, fatherId);
  const cageId = resolveCage(state, input.cageId || null);
  const status = STATUS_VALUES.has(input.status) ? input.status : 'actif';

  const animal = {
    id: uid('a'),
    code,
    name: optionalText(input.name),
    sex,
    breed: optionalText(input.breed),
    birthDate,
    category,
    status,
    cageId,
    origin,
    entryDate,
    purchasePrice: requireNumber(input.purchasePrice, 'Le prix d’achat', { min: 0, max: 1e9, fallback: 0 }),
    salePrice: null,
    saleDate: null,
    deathDate: status === 'mort' ? entryDate : null,
    exitDate: ['vendu', 'mort', 'abattu', 'reforme'].includes(status) ? entryDate : null,
    motherId,
    fatherId,
    litterId: input.litterId || null,
    notes: optionalText(input.notes),
    createdAt: new Date().toISOString(),
  };

  state.animals.push(animal);

  if (input.initialWeight !== undefined && input.initialWeight !== '') {
    const initialWeight = requireNumber(input.initialWeight, 'Le poids initial', { min: 0.01, max: 20 });
    const weightDate = requireDate(input.weightDate, 'La date de pesée', { fallback: todayISO() });
    pushWeight(state, animal.id, weightDate, initialWeight, 'Poids à l’entrée');
  }

  if (isChecked(input.addExpense) && origin === 'achat' && animal.purchasePrice > 0) {
    pushTransaction(state, {
      date: animal.entryDate,
      type: 'depense',
      category: 'achat_animaux',
      amount: animal.purchasePrice,
      label: `Achat de ${animalLabel(animal)}`,
      quantity: 1,
      paymentMethod: 'especes',
      notes: 'Dépense créée depuis la fiche animal.',
      animalId: animal.id,
    });
  }

  return animal;
}

export function updateAnimal(state, id, input) {
  const animal = getAnimal(state, id);
  if (!animal) fail('Animal introuvable.');

  const sex = ['F', 'M', '?'].includes(input.sex) ? input.sex : animal.sex;
  const category = String(input.category || animal.category);
  if (!CATEGORY_VALUES.has(category)) fail('Catégorie d’animal invalide.');
  validateAnimalSexCategory(sex, category);

  const code = requiredText(input.code ?? animal.code, 'Le matricule');
  ensureUniqueAnimalCode(state, code, id);
  const birthDate = requireDate(input.birthDate ?? animal.birthDate, 'La date de naissance');
  const entryDate = requireDate(input.entryDate ?? animal.entryDate, 'La date d’entrée', { fallback: birthDate });
  if (entryDate < birthDate) fail('La date d’entrée ne peut pas précéder la naissance.');

  const status = STATUS_VALUES.has(input.status) ? input.status : animal.status;
  const motherId = input.motherId !== undefined ? input.motherId || null : animal.motherId;
  const fatherId = input.fatherId !== undefined ? input.fatherId || null : animal.fatherId;
  resolveParents(state, motherId, fatherId, id);

  if (animal.status !== 'actif' && status === 'actif') {
    const linkedSale = state.transactions.some(
      (transaction) => transaction.animalId === id && transaction.category === 'vente_animaux',
    );
    const linkedDeath = state.health.some(
      (event) => event.animalId === id && event.type === 'mortalite',
    );
    if (linkedSale) fail('Cette fiche est liée à une vente. Corrigez ou supprimez d’abord la transaction.');
    if (linkedDeath) fail('Cette fiche est liée à un décès enregistré. Corrigez d’abord l’événement de santé.');
  }

  const oldStatus = animal.status;
  const updates = {
    code,
    name: optionalText(input.name ?? animal.name),
    sex,
    breed: optionalText(input.breed ?? animal.breed),
    birthDate,
    category,
    status,
    cageId: input.cageId !== undefined ? resolveCage(state, input.cageId || null) : animal.cageId,
    origin: ORIGIN_VALUES.has(input.origin) ? input.origin : animal.origin,
    entryDate,
    purchasePrice: requireNumber(input.purchasePrice, 'Le prix d’achat', { min: 0, max: 1e9, fallback: animal.purchasePrice || 0 }),
    motherId,
    fatherId,
    notes: optionalText(input.notes ?? animal.notes),
  };

  if (oldStatus === 'actif' && status !== 'actif') {
    updates.exitDate = input.exitDate ? requireDate(input.exitDate, 'La date de sortie') : todayISO();
    if (status === 'vendu') {
      updates.saleDate = input.saleDate ? requireDate(input.saleDate, 'La date de vente') : todayISO();
      updates.salePrice = requireNumber(input.salePrice, 'Le prix de vente', { min: 0, max: 1e9, fallback: animal.salePrice || 0 });
    }
    if (status === 'mort') {
      updates.deathDate = input.deathDate ? requireDate(input.deathDate, 'La date de décès') : todayISO();
    }
  } else if (oldStatus !== 'actif' && status === 'actif') {
    updates.exitDate = null;
    updates.deathDate = null;
    updates.saleDate = null;
    updates.salePrice = null;
  }

  Object.assign(animal, updates);
  return animal;
}

export function deleteAnimal(state, id) {
  const animal = getAnimal(state, id);
  if (!animal) fail('Animal introuvable.');

  const reasons = [];
  if (state.animals.some((other) => other.id !== id && (other.motherId === id || other.fatherId === id))) {
    reasons.push('il est parent d’un autre animal');
  }
  if (state.matings.some((mating) => mating.doeId === id || mating.buckId === id)) {
    reasons.push('des saillies le référencent');
  }
  if (state.litters.some((litter) => litter.doeId === id || litter.buckId === id)) {
    reasons.push('des portées le référencent');
  }
  if (state.health.some((event) => event.animalId === id)) reasons.push('un suivi santé existe');
  if (state.weights.some((weight) => weight.animalId === id)) reasons.push('des pesées existent');
  if (state.transactions.some((transaction) => transaction.animalId === id)) reasons.push('des transactions le référencent');

  if (reasons.length > 0) {
    fail(`Suppression impossible : ${reasons.join(', ')}. Changez plutôt son statut (réformé, vendu, mort) pour conserver l’historique.`);
  }
  state.animals = state.animals.filter((item) => item.id !== id);
  return true;
}

export function addWeight(state, input) {
  const animal = getAnimal(state, input.animalId);
  if (!animal) fail('Animal introuvable.');
  const date = requireDate(input.date, 'La date de pesée', { fallback: todayISO() });
  const weightKg = requireNumber(input.weightKg, 'Le poids', { min: 0.01, max: 20 });
  if (weightKg > 12) fail('Ce poids paraît trop élevé pour un lapin. Vérifiez la valeur.');
  return pushWeight(state, animal.id, date, weightKg, optionalText(input.notes));
}

/* -------------------------------------------------------------------------- */
/*                                REPRODUCTION                                */
/* -------------------------------------------------------------------------- */

export function addMating(state, input) {
  const doe = getAnimal(state, input.doeId);
  const buck = getAnimal(state, input.buckId);
  if (!doe) fail('Sélectionnez une femelle.');
  if (!buck) fail('Sélectionnez un mâle.');
  if (doe.id === buck.id) fail('Une femelle et un mâle distincts sont nécessaires.');
  if (doe.sex !== 'F') fail('Le parent femelle sélectionné n’est pas une femelle.');
  if (buck.sex !== 'M') fail('Le parent mâle sélectionné n’est pas un mâle.');
  if (doe.status !== 'actif' || buck.status !== 'actif') fail('Les deux animaux doivent être actifs.');
  if (getActiveMatingForDoe(state, doe.id)) {
    fail(`${animalLabel(doe)} a déjà une saillie en attente ou une gestation en cours.`);
  }
  const date = requireDate(input.date, 'La date de saillie', { fallback: todayISO() });
  const mating = {
    id: uid('m'),
    doeId: doe.id,
    buckId: buck.id,
    date,
    expectedKindlingDate: addDays(date, 31),
    status: 'attente',
    kindlingDate: null,
    litterId: null,
    notes: optionalText(input.notes),
  };
  state.matings.push(mating);
  return mating;
}

export function confirmPregnancy(state, matingId) {
  const mating = state.matings.find((item) => item.id === matingId);
  if (!mating) fail('Saillie introuvable.');
  if (mating.status !== 'attente') fail('Cette saillie a déjà été confirmée ou clôturée.');
  mating.status = 'gestante';
  return mating;
}

export function markNotPregnant(state, matingId) {
  const mating = state.matings.find((item) => item.id === matingId);
  if (!mating) fail('Saillie introuvable.');
  if (mating.status === 'mise_bas') fail('Cette saillie a déjà donné lieu à une mise bas.');
  if (mating.status === 'non_gestante') return mating;
  mating.status = 'non_gestante';
  return mating;
}

export function deleteMating(state, matingId) {
  const mating = state.matings.find((item) => item.id === matingId);
  if (!mating) fail('Saillie introuvable.');
  if (mating.status === 'mise_bas' || mating.litterId) {
    fail('Impossible de supprimer une saillie qui a déjà donné lieu à une mise bas.');
  }
  state.matings = state.matings.filter((item) => item.id !== matingId);
  return true;
}

export function recordKindling(state, matingId, input) {
  const mating = state.matings.find((item) => item.id === matingId);
  if (!mating) fail('Saillie introuvable.');
  if (mating.status === 'mise_bas') fail('Une mise bas est déjà enregistrée pour cette saillie.');
  const doe = getAnimal(state, mating.doeId);
  const buck = getAnimal(state, mating.buckId);
  if (!doe || !buck) fail('La femelle ou le mâle de cette saillie est introuvable.');

  const birthDate = requireDate(input.birthDate, 'La date de mise bas', { fallback: todayISO() });
  if (birthDate < mating.date) fail('La mise bas ne peut pas précéder la saillie.');
  const bornAlive = requireInteger(input.bornAlive, 'Le nombre de nés vivants', { min: 0, max: 30 });
  const stillborn = requireInteger(input.stillborn, 'Le nombre de mort-nés', { min: 0, max: 30 });
  if (bornAlive + stillborn === 0) fail('Indiquez au moins un lapereau (né vivant ou mort-né).');

  const litter = {
    id: uid('l'),
    code: suggestLitterCode(state),
    doeId: doe.id,
    buckId: buck.id,
    matingId: mating.id,
    birthDate,
    bornAlive,
    stillborn,
    weaningDate: null,
    notes: optionalText(input.notes),
  };
  state.litters.push(litter);

  const kits = [];
  for (let i = 0; i < bornAlive; i += 1) {
    const kit = {
      id: uid('a'),
      code: suggestAnimalCode(state, 'K'),
      name: '',
      sex: '?',
      breed: doe.breed || '',
      birthDate,
      category: 'jeune',
      status: 'actif',
      cageId: doe.cageId || null,
      origin: 'naissance',
      entryDate: birthDate,
      purchasePrice: 0,
      salePrice: null,
      saleDate: null,
      deathDate: null,
      exitDate: null,
      motherId: doe.id,
      fatherId: buck.id,
      litterId: litter.id,
      notes: '',
      createdAt: new Date().toISOString(),
    };
    state.animals.push(kit);
    kits.push(kit);
  }

  mating.status = 'mise_bas';
  mating.kindlingDate = birthDate;
  mating.litterId = litter.id;
  return { litter, kits, mating };
}

export function recordWeaning(state, litterId, input) {
  const litter = state.litters.find((item) => item.id === litterId);
  if (!litter) fail('Portée introuvable.');
  if (litter.weaningDate) fail('Cette portée est déjà marquée comme sevrée.');
  const date = requireDate(input.date, 'La date de sevrage', { fallback: todayISO() });
  if (date < litter.birthDate) fail('Le sevrage ne peut pas précéder la naissance.');
  litter.weaningDate = date;
  litter.weaningNotes = optionalText(input.notes);
  return litter;
}

/* -------------------------------------------------------------------------- */
/*                                   SANTÉ                                    */
/* -------------------------------------------------------------------------- */

function healthWithdrawalEnd(date, withdrawalDays) {
  return withdrawalDays > 0 ? addDays(date, withdrawalDays) : null;
}

function setAnimalDeceased(animal, date) {
  animal.status = 'mort';
  animal.deathDate = date;
  animal.exitDate = date;
}

function hasOtherMortalityEvent(state, animalId, excludedHealthId = null) {
  return state.health.some(
    (event) =>
      event.id !== excludedHealthId &&
      event.animalId === animalId &&
      event.type === 'mortalite',
  );
}

function revertMortalityIfOwned(state, animalId, excludedHealthId) {
  const animal = getAnimal(state, animalId);
  if (!animal) return;
  if (animal.status !== 'mort' || hasOtherMortalityEvent(state, animalId, excludedHealthId)) return;
  animal.status = 'actif';
  animal.deathDate = null;
  animal.exitDate = null;
}

function normalizeHealthFields(input, existing = null) {
  const type = String(input.type || existing?.type || 'traitement');
  if (!HEALTH_TYPE_VALUES.has(type)) fail('Type de suivi santé invalide.');
  const date = requireDate(input.date ?? existing?.date, 'La date des soins', {
    fallback: todayISO(),
  });
  const withdrawalDays = requireInteger(input.withdrawalDays, 'Le délai d’attente', {
    min: 0,
    max: 365,
    fallback: existing?.withdrawalDays ?? 0,
  });
  return { type, date, withdrawalDays };
}

export function addHealth(state, input) {
  const animal = getAnimal(state, input.animalId);
  if (!animal) fail('Sélectionnez un animal.');
  const fields = normalizeHealthFields(input);
  const status = DONE_HEALTH_TYPES.has(fields.type)
    ? 'termine'
    : HEALTH_STATUS_VALUES.has(input.status)
      ? input.status
      : 'en_cours';
  if (fields.type === 'mortalite' && animal.status !== 'actif') {
    fail('Un décès ne peut être enregistré que pour un animal actif.');
  }
  const title = optionalText(input.title) || HEALTH_TYPE_LABELS[fields.type];
  const cost = requireNumber(input.cost, 'Le coût', { min: 0, max: 1e9, fallback: 0 });

  const event = {
    id: uid('ht'),
    animalId: animal.id,
    date: fields.date,
    type: fields.type,
    title,
    symptoms: optionalText(input.symptoms),
    diagnosis: optionalText(input.diagnosis),
    product: optionalText(input.product),
    dosage: optionalText(input.dosage),
    withdrawalDays: fields.withdrawalDays,
    withdrawalEnd: healthWithdrawalEnd(fields.date, fields.withdrawalDays),
    cost,
    vet: optionalText(input.vet),
    status,
    endDate: status === 'termine' ? fields.date : null,
    notes: optionalText(input.notes),
    transactionId: null,
  };

  if (fields.type === 'mortalite') setAnimalDeceased(animal, fields.date);

  if (isChecked(input.addExpense) && cost > 0) {
    const transaction = pushTransaction(state, {
      date: fields.date,
      type: 'depense',
      category: 'sante',
      amount: cost,
      label: `Soin — ${title}${animal ? ` — ${animalLabel(animal)}` : ''}`,
      quantity: 1,
      paymentMethod: cleanPayment(input.paymentMethod),
      notes: optionalText(input.notes),
      animalId: animal.id,
      healthId: event.id,
    });
    event.transactionId = transaction.id;
  }

  state.health.push(event);
  return event;
}

export function updateHealth(state, id, input) {
  const event = state.health.find((item) => item.id === id);
  if (!event) fail('Événement santé introuvable.');

  const newAnimal = getAnimal(state, input.animalId ?? event.animalId);
  if (!newAnimal) fail('Animal introuvable.');
  const fields = normalizeHealthFields(input, event);
  const cost = requireNumber(input.cost, 'Le coût', { min: 0, max: 1e9, fallback: event.cost || 0 });
  const title = optionalText(input.title) || HEALTH_TYPE_LABELS[fields.type];

  if (fields.type === 'mortalite' && newAnimal.status !== 'actif' && newAnimal.id !== event.animalId) {
    fail('Un décès ne peut être enregistré que pour un animal actif.');
  }
  if (fields.type === 'mortalite' && event.type !== 'mortalite' && newAnimal.status !== 'actif') {
    fail('Un décès ne peut être enregistré que pour un animal actif.');
  }

  const status = DONE_HEALTH_TYPES.has(fields.type)
    ? 'termine'
    : HEALTH_STATUS_VALUES.has(input.status)
      ? input.status
      : event.status;

  // Gestion des décès liés à l'événement
  const oldAnimalId = event.animalId;
  if (event.type === 'mortalite' && (fields.type !== 'mortalite' || newAnimal.id !== oldAnimalId)) {
    revertMortalityIfOwned(state, oldAnimalId, event.id);
  }
  if (fields.type === 'mortalite') {
    if (newAnimal.id === oldAnimalId && event.type === 'mortalite' && newAnimal.status === 'mort') {
      newAnimal.deathDate = fields.date;
      newAnimal.exitDate = fields.date;
    } else if (newAnimal.status === 'actif') {
      setAnimalDeceased(newAnimal, fields.date);
    } else if (newAnimal.id !== oldAnimalId) {
      fail('L’animal sélectionné n’est pas actif et ne peut pas être marqué comme décédé.');
    }
  }

  Object.assign(event, {
    animalId: newAnimal.id,
    date: fields.date,
    type: fields.type,
    title,
    symptoms: optionalText(input.symptoms ?? event.symptoms),
    diagnosis: optionalText(input.diagnosis ?? event.diagnosis),
    product: optionalText(input.product ?? event.product),
    dosage: optionalText(input.dosage ?? event.dosage),
    withdrawalDays: fields.withdrawalDays,
    withdrawalEnd: healthWithdrawalEnd(fields.date, fields.withdrawalDays),
    cost,
    vet: optionalText(input.vet ?? event.vet),
    status,
    notes: optionalText(input.notes ?? event.notes),
  });

  if (status === 'termine') {
    if (!event.endDate || event.status !== 'termine') event.endDate = input.endDate || event.endDate || fields.date;
  } else {
    event.endDate = null;
  }

  copyCostToLinkedTransaction(state, event);
  return event;
}

function copyCostToLinkedTransaction(state, event) {
  if (!event.transactionId) return;
  const transaction = state.transactions.find((item) => item.id === event.transactionId);
  if (!transaction) {
    event.transactionId = null;
    return;
  }
  if (Number(event.cost) > 0) {
    transaction.amount = Number(event.cost);
    transaction.date = event.date;
    transaction.animalId = event.animalId;
    transaction.label = `Soin — ${event.title || HEALTH_TYPE_LABELS[event.type] || 'santé'}${event.animalId ? ` — ${animalLabel(getAnimal(state, event.animalId))}` : ''}`;
  } else {
    state.transactions = state.transactions.filter((item) => item.id !== transaction.id);
    event.transactionId = null;
  }
}

export function finishHealth(state, id, date = todayISO()) {
  const event = state.health.find((item) => item.id === id);
  if (!event) fail('Événement santé introuvable.');
  if (event.status === 'termine') return event;
  event.status = 'termine';
  event.endDate = requireDate(date, 'La date de fin', { fallback: todayISO() });
  return event;
}

export function deleteHealth(state, id) {
  const event = state.health.find((item) => item.id === id);
  if (!event) fail('Événement santé introuvable.');
  if (event.transactionId) {
    state.transactions = state.transactions.filter((item) => item.id !== event.transactionId);
  }
  if (event.type === 'mortalite') {
    revertMortalityIfOwned(state, event.animalId, event.id);
  }
  state.health = state.health.filter((item) => item.id !== id);
  return true;
}

/* -------------------------------------------------------------------------- */
/*                                ALIMENTATION                                */
/* -------------------------------------------------------------------------- */

export function addFeedItem(state, input) {
  const name = requiredText(input.name, 'Le nom de l’aliment');
  const category = String(input.category || 'concentre');
  if (!FEED_CATEGORY_VALUES.has(category)) fail('Catégorie d’aliment invalide.');
  const unit = String(input.unit || 'kg');
  if (!FEED_UNIT_VALUES.has(unit)) fail('Unité invalide.');
  const stockQty = requireNumber(input.stockQty, 'Le stock initial', { min: 0, max: 1e9, fallback: 0 });
  const minStock = requireNumber(input.minStock, 'Le seuil d’alerte', { min: 0, max: 1e9, fallback: 0 });
  const unitPrice = requireNumber(input.unitPrice, 'Le prix unitaire', { min: 0, max: 1e9, fallback: 0 });
  const item = {
    id: uid('f'),
    name,
    category,
    unit,
    stockQty,
    minStock,
    unitPrice,
    supplier: optionalText(input.supplier),
    notes: optionalText(input.notes),
  };
  state.feedItems.push(item);
  if (stockQty > 0) {
    state.feedMovements.push({
      id: uid('fm'),
      feedId: item.id,
      type: 'entree',
      qty: stockQty,
      date: todayISO(),
      unitCost: unitPrice,
      notes: 'Stock initial',
    });
  }
  return item;
}

export function updateFeedItem(state, id, input) {
  const item = state.feedItems.find((feed) => feed.id === id);
  if (!item) fail('Aliment introuvable.');
  const name = requiredText(input.name ?? item.name, 'Le nom de l’aliment');
  const category = String(input.category || item.category);
  if (!FEED_CATEGORY_VALUES.has(category)) fail('Catégorie d’aliment invalide.');
  const unit = String(input.unit || item.unit);
  if (!FEED_UNIT_VALUES.has(unit)) fail('Unité invalide.');
  const stockQty = requireNumber(input.stockQty, 'Le stock actuel', { min: 0, max: 1e9, fallback: item.stockQty });
  const minStock = requireNumber(input.minStock, 'Le seuil d’alerte', { min: 0, max: 1e9, fallback: item.minStock });
  const unitPrice = requireNumber(input.unitPrice, 'Le prix unitaire', { min: 0, max: 1e9, fallback: item.unitPrice });

  const previousStock = Number(item.stockQty) || 0;
  if (stockQty !== previousStock) {
    state.feedMovements.push({
      id: uid('fm'),
      feedId: item.id,
      type: stockQty > previousStock ? 'entree' : 'sortie',
      qty: Math.abs(stockQty - previousStock),
      date: todayISO(),
      unitCost: null,
      notes: 'Ajustement manuel du stock',
    });
  }

  Object.assign(item, {
    name,
    category,
    unit,
    stockQty,
    minStock,
    unitPrice,
    supplier: optionalText(input.supplier ?? item.supplier),
    notes: optionalText(input.notes ?? item.notes),
  });
  return item;
}

export function deleteFeedItem(state, id) {
  const item = state.feedItems.find((feed) => feed.id === id);
  if (!item) fail('Aliment introuvable.');
  if (state.feedMovements.some((movement) => movement.feedId === id)) {
    fail('Cet aliment possède un historique de mouvements. Vous pouvez le conserver avec un stock à zéro.');
  }
  state.feedItems = state.feedItems.filter((feed) => feed.id !== id);
  return true;
}

export function restockFeed(state, input) {
  const item = state.feedItems.find((feed) => feed.id === input.feedId);
  if (!item) fail('Sélectionnez un aliment.');
  const qty = requireNumber(input.qty, 'La quantité', { min: 0.001, max: 1e9 });
  const date = requireDate(input.date, 'La date', { fallback: todayISO() });
  const unitCost = requireNumber(input.unitCost, 'Le coût unitaire', {
    min: 0,
    max: 1e9,
    fallback: Number(item.unitPrice) || 0,
  });
  item.stockQty = (Number(item.stockQty) || 0) + qty;
  if (unitCost > 0) item.unitPrice = unitCost;
  if (input.supplier) item.supplier = optionalText(input.supplier);

  const movement = {
    id: uid('fm'),
    feedId: item.id,
    type: 'entree',
    qty,
    date,
    unitCost,
    notes: optionalText(input.notes),
  };
  state.feedMovements.push(movement);

  let transaction = null;
  if (isChecked(input.addExpense)) {
    const amount = qty * unitCost;
    if (amount > 0) {
      transaction = pushTransaction(state, {
        date,
        type: 'depense',
        category: 'alimentation',
        amount,
        label: `Achat ${item.name} — ${qty} ${item.unit}`,
        quantity: qty,
        paymentMethod: cleanPayment(input.paymentMethod),
        notes: optionalText(input.notes),
        animalId: null,
      });
    }
  }
  return { item, movement, transaction };
}

export function consumeFeed(state, input) {
  const item = state.feedItems.find((feed) => feed.id === input.feedId);
  if (!item) fail('Sélectionnez un aliment.');
  const qty = requireNumber(input.qty, 'La quantité', { min: 0.001, max: 1e9 });
  if (qty > Number(item.stockQty)) {
    fail(`Stock insuffisant : il reste ${item.stockQty} ${item.unit}.`);
  }
  const date = requireDate(input.date, 'La date', { fallback: todayISO() });
  item.stockQty = Math.max(0, Number(item.stockQty) - qty);
  const movement = {
    id: uid('fm'),
    feedId: item.id,
    type: 'sortie',
    qty,
    date,
    unitCost: null,
    notes: optionalText(input.notes),
  };
  state.feedMovements.push(movement);
  return { item, movement };
}

/* -------------------------------------------------------------------------- */
/*                                  ÉCONOMIE                                  */
/* -------------------------------------------------------------------------- */

function validateTransactionCategory(type, category) {
  if (type === 'revenu' && !INCOME_VALUES.has(category)) fail('Catégorie de revenu invalide.');
  if (type === 'depense' && !EXPENSE_VALUES.has(category)) fail('Catégorie de dépense invalide.');
}

export function addTransaction(state, input) {
  const type = input.type === 'revenu' ? 'revenu' : input.type === 'depense' ? 'depense' : '';
  if (!type) fail('Le type de transaction est requis.');
  const category = String(input.category || '');
  validateTransactionCategory(type, category);
  const amount = requireNumber(input.amount, 'Le montant', { min: 1, max: 1e12 });
  const date = requireDate(input.date, 'La date', { fallback: todayISO() });
  const label = optionalText(input.label) || (type === 'revenu' ? INCOME_LABELS[category] : EXPENSE_LABELS[category]);

  let animalId = null;
  if (type === 'revenu' && category === 'vente_animaux' && input.animalId) {
    const animal = getAnimal(state, input.animalId);
    if (!animal) fail('L’animal sélectionné n’existe pas.');
    if (animal.status !== 'actif') fail('Cet animal n’est pas actif et ne peut pas être vendu.');
    animalId = animal.id;
  }

  const transaction = pushTransaction(state, {
    date,
    type,
    category,
    amount,
    label,
    quantity: requireNumber(input.quantity, 'La quantité', { min: 1, max: 1e6, fallback: 1 }),
    paymentMethod: cleanPayment(input.paymentMethod),
    notes: optionalText(input.notes),
    animalId,
  });

  if (animalId) {
    const animal = getAnimal(state, animalId);
    animal.status = 'vendu';
    animal.salePrice = amount;
    animal.saleDate = date;
    animal.exitDate = date;
  }
  return transaction;
}

function revertSaleForAnimal(state, animalId, transactionDate, excludedTransactionId = null) {
  const animal = getAnimal(state, animalId);
  if (!animal) return;
  if (animal.status !== 'vendu') return;
  const anotherSale = state.transactions.some(
    (transaction) =>
      transaction.id !== excludedTransactionId &&
      transaction.animalId === animalId &&
      transaction.category === 'vente_animaux',
  );
  if (anotherSale) return;
  if (animal.saleDate && transactionDate && animal.saleDate !== transactionDate) return;
  animal.status = 'actif';
  animal.saleDate = null;
  animal.salePrice = null;
  animal.exitDate = null;
}

export function updateTransaction(state, id, input) {
  const transaction = state.transactions.find((item) => item.id === id);
  if (!transaction) fail('Transaction introuvable.');
  const type = transaction.type;
  const category = String(input.category || transaction.category);
  validateTransactionCategory(type, category);
  const amount = requireNumber(input.amount, 'Le montant', { min: 1, max: 1e12 });
  const date = requireDate(input.date, 'La date', { fallback: transaction.date });

  const oldAnimalId = transaction.animalId;
  let newAnimalId = oldAnimalId;

  if (type === 'revenu') {
    if (category === 'vente_animaux') {
      newAnimalId = input.animalId || null;
      if (newAnimalId) {
        const animal = getAnimal(state, newAnimalId);
        if (!animal) fail('L’animal sélectionné n’existe pas.');
        if (newAnimalId !== oldAnimalId && animal.status !== 'actif') {
          fail('Cet animal n’est pas actif et ne peut pas être vendu.');
        }
      }
    } else {
      newAnimalId = null;
    }

    if (oldAnimalId && oldAnimalId !== newAnimalId) {
      revertSaleForAnimal(state, oldAnimalId, transaction.date, transaction.id);
    }
  }

  const label = optionalText(input.label) || (type === 'revenu' ? INCOME_LABELS[category] : EXPENSE_LABELS[category]);
  Object.assign(transaction, {
    date,
    category,
    amount,
    label,
    quantity: requireNumber(input.quantity, 'La quantité', { min: 1, max: 1e6, fallback: transaction.quantity || 1 }),
    paymentMethod: cleanPayment(input.paymentMethod ?? transaction.paymentMethod),
    notes: optionalText(input.notes ?? transaction.notes),
    animalId: type === 'revenu' ? newAnimalId : oldAnimalId,
  });

  if (type === 'revenu' && category === 'vente_animaux' && newAnimalId) {
    const animal = getAnimal(state, newAnimalId);
    if (animal.status !== 'vendu') {
      animal.status = 'vendu';
      animal.exitDate = date;
    }
    animal.salePrice = amount;
    animal.saleDate = date;
  }

  if (transaction.healthId) {
    const event = state.health.find((item) => item.id === transaction.healthId);
    if (event) {
      event.cost = amount;
      event.date = date;
      event.transactionId = transaction.id;
    }
  }
  return transaction;
}

export function deleteTransaction(state, id) {
  const transaction = state.transactions.find((item) => item.id === id);
  if (!transaction) fail('Transaction introuvable.');
  if (transaction.type === 'revenu' && transaction.category === 'vente_animaux' && transaction.animalId) {
    revertSaleForAnimal(state, transaction.animalId, transaction.date, transaction.id);
  }
  if (transaction.healthId) {
    const event = state.health.find((item) => item.id === transaction.healthId);
    if (event) {
      event.transactionId = null;
      event.cost = 0;
    }
  }
  state.transactions = state.transactions.filter((item) => item.id !== id);
  return true;
}

export function sellAnimal(state, input) {
  const animal = getAnimal(state, input.animalId);
  if (!animal) fail('Animal introuvable.');
  if (animal.status !== 'actif') fail('Cet animal n’est pas actif.');
  const date = requireDate(input.date, 'La date de vente', { fallback: todayISO() });
  const amount = requireNumber(input.price, 'Le prix de vente', { min: 1, max: 1e12 });
  return addTransaction(state, {
    type: 'revenu',
    category: 'vente_animaux',
    amount,
    date,
    label: optionalText(input.label) || `Vente de ${animalLabel(animal)}`,
    quantity: 1,
    paymentMethod: cleanPayment(input.paymentMethod),
    notes: optionalText(input.notes),
    animalId: animal.id,
  });
}

/* -------------------------------------------------------------------------- */
/*                                  CLIERS                                    */
/* -------------------------------------------------------------------------- */

export function addCage(state, input) {
  const name = requiredText(input.name, 'Le nom du clapier');
  if (state.cages.some((cage) => cage.name.toLowerCase() === name.toLowerCase())) {
    fail(`Un clapier nommé « ${name} » existe déjà.`);
  }
  const allowedTypes = new Set(['maternite', 'reproduction', 'engraissement', 'quarantaine', 'mixte']);
  const cage = {
    id: uid('c'),
    name,
    type: allowedTypes.has(input.type) ? input.type : 'mixte',
    capacity: requireInteger(input.capacity, 'La capacité', { min: 1, max: 200, fallback: 6 }),
    location: optionalText(input.location),
    notes: optionalText(input.notes),
  };
  state.cages.push(cage);
  return cage;
}

export function updateCage(state, id, input) {
  const cage = state.cages.find((item) => item.id === id);
  if (!cage) fail('Clapier introuvable.');
  const name = requiredText(input.name ?? cage.name, 'Le nom du clapier');
  if (state.cages.some((item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) {
    fail(`Un clapier nommé « ${name} » existe déjà.`);
  }
  const allowedTypes = new Set(['maternite', 'reproduction', 'engraissement', 'quarantaine', 'mixte']);
  Object.assign(cage, {
    name,
    type: allowedTypes.has(input.type) ? input.type : cage.type,
    capacity: requireInteger(input.capacity, 'La capacité', { min: 1, max: 200, fallback: cage.capacity }),
    location: optionalText(input.location ?? cage.location),
    notes: optionalText(input.notes ?? cage.notes),
  });
  return cage;
}

export function deleteCage(state, id) {
  const cage = state.cages.find((item) => item.id === id);
  if (!cage) fail('Clapier introuvable.');
  if (state.animals.some((animal) => animal.cageId === id)) {
    fail('Ce clapier est encore attribué à des animaux. Réaffectez-les avant de le supprimer.');
  }
  state.cages = state.cages.filter((item) => item.id !== id);
  return true;
}
