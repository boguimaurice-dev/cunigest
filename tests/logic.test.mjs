import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoState } from '../js/model.js';
import {
  activeTreatments,
  activeWithdrawals,
  alerts,
  cagesWithOccupancy,
  cashBalance,
  financeByMonth,
  financeSummary,
  getFeedCoverage,
  getLittersToWean,
  getUpcomingKindlings,
  herdSummary,
  lowStockItems,
  reproductionStats,
  activeAnimals,
} from '../js/logic.js';
import { periodRange, todayISO } from '../js/utils.js';

test('démo : le cheptel, les catégories et les sexes sont cohérents', () => {
  const state = createDemoState();
  const summary = herdSummary(state);
  assert.equal(summary.total, 26);
  assert.equal(summary.byCategory.reproducteur, 2);
  assert.equal(summary.byCategory.reproductrice, 4);
  assert.equal(summary.byCategory.jeune, 15);
  assert.equal(summary.byCategory.engraissement, 5);
  assert.equal(summary.bySex.F, 6);
  assert.equal(summary.bySex.M, 2);
  assert.equal(summary.bySex['?'], 18);
  assert.equal(activeAnimals(state).length, 26);
});

test('démo : reproduction, alertes et sevrages attendus', () => {
  const state = createDemoState();
  const summary = herdSummary(state);
  assert.equal(summary.gestating.length, 1);
  assert.equal(summary.pending.length, 1);
  assert.equal(summary.dueWeek.length, 1);
  assert.equal(summary.unweanedLitters.length, 2);

  const upcoming = getUpcomingKindlings(state);
  assert.equal(upcoming.length, 2);
  assert.equal(upcoming[0].doe.name, 'Bintou');
  assert.equal(upcoming[0].daysUntil, 7);

  const toWean = getLittersToWean(state);
  assert.equal(toWean.length, 1);
  assert.equal(toWean[0].code, 'P-002');

  const list = alerts(state);
  assert.ok(list.length >= 7);
  assert.ok(list.some((alert) => alert.kind === 'kindling-soon'));
  assert.ok(list.some((alert) => alert.kind === 'pregnancy-check'));
  assert.ok(list.some((alert) => alert.kind === 'weaning'));
  assert.ok(list.some((alert) => alert.kind === 'stock'));
  assert.ok(list.some((alert) => alert.kind === 'treatment'));
  assert.ok(list.some((alert) => alert.kind === 'withdrawal'));
});

test('démo : finances globales et trésorerie', () => {
  const state = createDemoState();
  const fin = financeSummary(state, '2000-01-01', todayISO());
  assert.equal(fin.revenue, 222000);
  assert.equal(fin.expense, 221500);
  assert.equal(fin.net, 500);
  assert.equal(cashBalance(state), 500500);
  assert.equal(fin.revenueCount + fin.expenseCount, state.transactions.length);
  assert.equal(financeByMonth(state, 6).length, 6);
  assert.equal(financeByMonth(state, 6).at(-1).key, todayISO().slice(0, 7));
});

test('démo : alimentation, clapiers, santé', () => {
  const state = createDemoState();

  const coverage = getFeedCoverage(state);
  assert.equal(coverage.concentrateStockKg, 145);
  assert.ok(Math.abs(coverage.dailyConcentrateKg - 2.93) < 0.001);
  assert.equal(coverage.rows.find((row) => row.category === 'reproducteur').detail, '2 animaux');
  assert.equal(lowStockItems(state).length, 2);

  const cages = cagesWithOccupancy(state);
  assert.equal(cages.length, 5);
  assert.equal(cages.reduce((total, cage) => total + cage.activeCount, 0), 26);
  assert.equal(cages.some((cage) => cage.overCapacity), false);

  assert.equal(activeTreatments(state).length, 1);
  assert.equal(activeWithdrawals(state).length, 1);
  assert.equal(activeWithdrawals(state)[0].animal.code, 'K-010');
});

test('périodes : bornes inclusives', () => {
  const now = new Date(2026, 11, 28);
  const month = periodRange('ce-mois', {}, now);
  assert.deepEqual(month, { from: '2026-12-01', to: '2026-12-28' });
  const last = periodRange('mois-dernier', {}, now);
  assert.deepEqual(last, { from: '2026-11-01', to: '2026-11-30' });
  const thirty = periodRange('30j', {}, now);
  assert.equal(thirty.from, '2026-11-29');
  assert.equal(thirty.to, '2026-12-28');
  const custom = periodRange('personnalise', { from: '2026-01-01', to: '2026-01-31' }, now);
  assert.deepEqual(custom, { from: '2026-01-01', to: '2026-01-31' });
});

test('statistiques de reproduction', () => {
  const state = createDemoState();
  const stats = reproductionStats(state, '2000-01-01', todayISO());
  assert.equal(stats.kindlings, 3);
  assert.equal(stats.bornAlive, 22);
  assert.equal(stats.stillborn, 1);
  assert.equal(stats.deaths, 1);
  assert.ok(Math.abs(stats.avgBornAlive - 22 / 3) < 0.001);
});
