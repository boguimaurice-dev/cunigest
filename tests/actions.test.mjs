import test from 'node:test';
import assert from 'node:assert/strict';
import { createBlankState } from '../js/model.js';
import * as actions from '../js/actions.js';
import { addDays, todayISO } from '../js/utils.js';

function newFarm({ withAnimals = true } = {}) {
  const state = createBlankState();
  const cage = actions.addCage(state, { name: 'Clapier test', type: 'mixte', capacity: 12 });
  if (!withAnimals) return { state, cage };
  const today = todayISO();
  const doe = actions.addAnimal(state, {
    code: 'F-001',
    name: 'Lapine test',
    sex: 'F',
    category: 'reproductrice',
    breed: 'Néo-Zélandaise',
    birthDate: addDays(today, -220),
    entryDate: addDays(today, -120),
    origin: 'achat',
    purchasePrice: 22000,
    cageId: cage.id,
  });
  const buck = actions.addAnimal(state, {
    code: 'B-001',
    name: 'Mâle test',
    sex: 'M',
    category: 'reproducteur',
    breed: 'Californien',
    birthDate: addDays(today, -230),
    entryDate: addDays(today, -100),
    origin: 'achat',
    purchasePrice: 25000,
    cageId: cage.id,
  });
  return { state, cage, doe, buck };
}

test('animaux : validation, codes, catégories et pesée initiale', () => {
  const { state, cage, doe } = newFarm();
  const today = todayISO();
  assert.equal(state.animals.length, 2);
  assert.equal(doe.code, 'F-001');
  assert.ok(actions.suggestAnimalCode(state, 'LAP').startsWith('LAP-'));

  assert.throws(
    () => actions.addAnimal(state, {
      code: 'F-001', sex: 'F', category: 'reproductrice',
      birthDate: addDays(today, -100), entryDate: today,
    }),
    /existe déjà/,
  );
  assert.throws(
    () => actions.addAnimal(state, {
      code: 'X-1', sex: 'M', category: 'reproductrice',
      birthDate: addDays(today, -100), entryDate: today,
    }),
    /doit être de sexe femelle/,
  );

  const young = actions.addAnimal(state, {
    sex: '?',
    category: 'jeune',
    birthDate: addDays(today, -20),
    entryDate: addDays(today, -20),
    origin: 'naissance',
    cageId: cage.id,
    initialWeight: 0.55,
  });
  assert.equal(young.sex, '?');
  assert.ok(state.weights.some((weight) => weight.animalId === young.id && weight.weightKg === 0.55));
  assert.equal(young.litterId, null);
});

test('reproduction : saillie, confirmation, mise bas et sevrage', () => {
  const { state, doe, buck } = newFarm();
  const today = todayISO();
  const mating = actions.addMating(state, { doeId: doe.id, buckId: buck.id, date: today });
  assert.equal(mating.status, 'attente');
  assert.equal(mating.expectedKindlingDate, addDays(today, 31));
  assert.throws(
    () => actions.addMating(state, { doeId: doe.id, buckId: buck.id, date: today }),
    /déjà une saillie/,
  );

  actions.confirmPregnancy(state, mating.id);
  assert.equal(mating.status, 'gestante');

  assert.throws(
    () => actions.recordKindling(state, mating.id, { birthDate: today, bornAlive: 0, stillborn: 0 }),
    /au moins un lapereau/,
  );

  const result = actions.recordKindling(state, mating.id, { birthDate: today, bornAlive: 3, stillborn: 1 });
  assert.equal(result.litter.code, 'P-001');
  assert.equal(result.litter.bornAlive, 3);
  assert.equal(result.litter.stillborn, 1);
  assert.equal(result.kits.length, 3);
  assert.equal(mating.status, 'mise_bas');
  assert.equal(mating.litterId, result.litter.id);
  const kits = state.animals.filter((animal) => animal.litterId === result.litter.id);
  assert.equal(kits.length, 3);
  assert.ok(kits.every((kit) => kit.category === 'jeune' && kit.sex === '?' && kit.motherId === doe.id));
  assert.throws(
    () => actions.recordKindling(state, mating.id, { birthDate: today, bornAlive: 2, stillborn: 0 }),
    /déjà enregistrée/,
  );

  actions.recordWeaning(state, result.litter.id, { date: today });
  assert.equal(result.litter.weaningDate, today);
  assert.throws(() => actions.recordWeaning(state, result.litter.id, { date: today }), /déjà marquée/);
});

test('vente liée à un animal : statut, modification et suppression', () => {
  const { state, doe, buck } = newFarm();
  const today = todayISO();
  const sale = actions.addTransaction(state, {
    type: 'revenu',
    category: 'vente_animaux',
    amount: 12000,
    date: today,
    animalId: doe.id,
    label: 'Vente test',
  });
  assert.equal(doe.status, 'vendu');
  assert.equal(doe.salePrice, 12000);
  assert.equal(sale.animalId, doe.id);
  assert.throws(
    () => actions.addTransaction(state, {
      type: 'revenu', category: 'vente_animaux', amount: 9000, date: today, animalId: doe.id,
    }),
    /pas actif/,
  );

  actions.updateTransaction(state, sale.id, {
    category: 'vente_animaux',
    amount: 13500,
    date: today,
    animalId: buck.id,
    label: 'Vente réaffectée',
  });
  assert.equal(doe.status, 'actif');
  assert.equal(doe.salePrice, null);
  assert.equal(buck.status, 'vendu');
  assert.equal(buck.salePrice, 13500);

  actions.deleteTransaction(state, sale.id);
  assert.equal(buck.status, 'actif');
  assert.equal(buck.salePrice, null);
  assert.equal(state.transactions.length, 0);
});

test('transactions : catégories et montant obligatoire', () => {
  const { state } = newFarm();
  const today = todayISO();
  assert.throws(
    () => actions.addTransaction(state, { type: 'depense', category: 'alimentation', amount: '', date: today }),
    /Le montant est requis/,
  );
  assert.throws(
    () => actions.addTransaction(state, { type: 'depense', category: 'vente_animaux', amount: 1000, date: today }),
    /Catégorie de dépense invalide/,
  );
  assert.throws(
    () => actions.addTransaction(state, { type: 'revenu', category: 'alimentation', amount: 1000, date: today }),
    /Catégorie de revenu invalide/,
  );
});

test('alimentation : stock, entrée, sortie, dépense et ajustement', () => {
  const { state } = newFarm({ withAnimals: false });
  const today = todayISO();
  const feed = actions.addFeedItem(state, {
    name: 'Provende test',
    category: 'concentre',
    unit: 'kg',
    stockQty: 10,
    minStock: 5,
    unitPrice: 500,
  });
  assert.equal(feed.stockQty, 10);
  assert.equal(state.feedMovements.length, 1);

  const restock = actions.restockFeed(state, {
    feedId: feed.id, qty: 5, unitCost: 600, date: today, addExpense: 'on', paymentMethod: 'especes',
  });
  assert.equal(feed.stockQty, 15);
  assert.equal(feed.unitPrice, 600);
  assert.equal(restock.transaction.amount, 3000);
  assert.equal(restock.transaction.category, 'alimentation');
  assert.equal(state.transactions.length, 1);

  actions.consumeFeed(state, { feedId: feed.id, qty: 3, date: today, notes: 'Distribution' });
  assert.equal(feed.stockQty, 12);
  assert.throws(
    () => actions.consumeFeed(state, { feedId: feed.id, qty: 999, date: today }),
    /Stock insuffisant/,
  );

  actions.updateFeedItem(state, feed.id, {
    name: feed.name, category: feed.category, unit: feed.unit, stockQty: 10,
    minStock: 5, unitPrice: 600,
  });
  assert.equal(feed.stockQty, 10);
  assert.ok(state.feedMovements.some((movement) => movement.notes === 'Ajustement manuel du stock'));
  assert.throws(() => actions.deleteFeedItem(state, feed.id), /historique de mouvements/);
});

test('santé : traitement, dépense liée, clôture et suppression', () => {
  const { state, doe } = newFarm();
  const today = todayISO();
  const event = actions.addHealth(state, {
    animalId: doe.id,
    type: 'traitement',
    date: today,
    title: 'Traitement de test',
    product: 'Produit test',
    withdrawalDays: 7,
    cost: 2000,
    status: 'en_cours',
    addExpense: 'on',
  });
  assert.equal(event.status, 'en_cours');
  assert.equal(event.withdrawalEnd, addDays(today, 7));
  assert.ok(event.transactionId);
  const linked = state.transactions.find((transaction) => transaction.id === event.transactionId);
  assert.equal(linked.amount, 2000);
  assert.equal(linked.healthId, event.id);

  actions.finishHealth(state, event.id);
  assert.equal(event.status, 'termine');
  assert.equal(event.endDate, today);

  actions.deleteHealth(state, event.id);
  assert.equal(state.health.length, 0);
  assert.equal(state.transactions.some((transaction) => transaction.healthId === event.id), false);
});

test('santé : décès et retour en arrière', () => {
  const { state, buck } = newFarm();
  const today = todayISO();
  const event = actions.addHealth(state, {
    animalId: buck.id, type: 'mortalite', date: today, title: 'Décès de test',
  });
  assert.equal(event.status, 'termine');
  assert.equal(buck.status, 'mort');
  assert.equal(buck.deathDate, today);
  actions.deleteHealth(state, event.id);
  assert.equal(buck.status, 'actif');
  assert.equal(buck.deathDate, null);
  assert.equal(buck.exitDate, null);
});

test('intégrité : suppression d’un animal ou d’un clapier utilisé refusée', () => {
  const { state, cage, doe, buck } = newFarm();
  const today = todayISO();
  actions.addMating(state, { doeId: doe.id, buckId: buck.id, date: today });
  assert.throws(() => actions.deleteAnimal(state, doe.id), /Suppression impossible/);
  assert.throws(() => actions.deleteCage(state, cage.id), /encore attribué/);
  assert.throws(
    () => actions.updateAnimal(state, buck.id, {
      code: buck.code, sex: 'M', category: 'reproductrice',
      birthDate: buck.birthDate, entryDate: buck.entryDate,
    }),
    /doit être de sexe femelle/,
  );
});
