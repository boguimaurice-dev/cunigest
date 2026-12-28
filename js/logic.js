/* CuniGest — calculs, indicateurs et alertes (sans dépendance au DOM) */

import {
  CATEGORY_LABELS,
  HEALTH_TYPE_LABELS,
  MATING_STATUS_LABELS,
  SEX_LABELS,
  addDays,
  ageLabel,
  animalLabel,
  daysBetween,
  formatMoney,
  isDateInRange,
  lastMonthKeys,
  monthKey,
  monthLabel,
  todayISO,
  toNumber,
} from './utils.js';
const ACTIVE_MATING_STATUSES = ['attente', 'gestante'];

export function getAnimal(state, id) {
  return state.animals.find((animal) => animal.id === id) || null;
}

export function getCage(state, id) {
  return state.cages.find((cage) => cage.id === id) || null;
}

export function getFeedItem(state, id) {
  return state.feedItems.find((item) => item.id === id) || null;
}

export function getLitter(state, id) {
  return state.litters.find((litter) => litter.id === id) || null;
}

export function activeAnimals(state) {
  return state.animals.filter((animal) => animal.status === 'actif');
}

export function activeMatings(state) {
  return state.matings.filter((mating) => ACTIVE_MATING_STATUSES.includes(mating.status));
}

export function getActiveMatingForDoe(state, doeId) {
  return (
    state.matings
      .filter((mating) => mating.doeId === doeId && ACTIVE_MATING_STATUSES.includes(mating.status))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || null
  );
}

export function availableDoes(state) {
  const active = activeAnimals(state);
  return active
    .filter((animal) => animal.sex === 'F' && !getActiveMatingForDoe(state, animal.id))
    .sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }));
}

export function availableBucks(state) {
  return activeAnimals(state)
    .filter((animal) => animal.sex === 'M')
    .sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }));
}

export function getUpcomingKindlings(state, nowIso = todayISO()) {
  return activeMatings(state)
    .map((mating) => ({
      ...mating,
      doe: getAnimal(state, mating.doeId),
      buck: getAnimal(state, mating.buckId),
      daysUntil: daysBetween(nowIso, mating.expectedKindlingDate),
    }))
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

export function getLitterKits(state, litterId) {
  return state.animals.filter((animal) => animal.litterId === litterId);
}

export function getAliveKits(state, litterId) {
  return getLitterKits(state, litterId).filter((animal) => animal.status === 'actif');
}

export function getLittersToWean(state, nowIso = todayISO(), thresholdDays = 35) {
  return state.litters
    .filter((litter) => !litter.weaningDate)
    .map((litter) => ({
      ...litter,
      ageDays: daysBetween(litter.birthDate, nowIso),
      aliveKits: getAliveKits(state, litter.id).length,
      doe: getAnimal(state, litter.doeId),
    }))
    .filter((litter) => litter.ageDays >= thresholdDays)
    .sort((a, b) => b.ageDays - a.ageDays);
}

export function lowStockItems(state) {
  return state.feedItems
    .filter((item) => toNumber(item.stockQty) <= toNumber(item.minStock))
    .sort((a, b) => a.stockQty - b.stockQty);
}

export function activeTreatments(state) {
  return state.health
    .filter((event) => event.type !== 'mortalite' && event.status === 'en_cours')
    .map((event) => ({ ...event, animal: getAnimal(state, event.animalId) }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function activeWithdrawals(state, nowIso = todayISO()) {
  return state.health
    .filter((event) => event.withdrawalEnd && event.withdrawalEnd >= nowIso)
    .map((event) => ({
      ...event,
      animal: getAnimal(state, event.animalId),
      daysLeft: daysBetween(nowIso, event.withdrawalEnd),
    }))
    .sort((a, b) => String(a.withdrawalEnd).localeCompare(String(b.withdrawalEnd)));
}

export function cagesWithOccupancy(state) {
  return state.cages
    .map((cage) => {
      const animals = activeAnimals(state).filter((animal) => animal.cageId === cage.id);
      const capacity = Math.max(0, toNumber(cage.capacity));
      const count = animals.length;
      return {
        ...cage,
        animals,
        activeCount: count,
        occupancyPct: capacity > 0 ? Math.round((count / capacity) * 100) : 0,
        overCapacity: capacity > 0 && count > capacity,
      };
    })
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
}

export function herdSummary(state, nowIso = todayISO()) {
  const active = activeAnimals(state);
  const byCategory = Object.fromEntries(
    Object.keys(CATEGORY_LABELS).map((key) => [key, 0]),
  );
  const bySex = { F: 0, M: 0, '?': 0 };
  for (const animal of active) {
    byCategory[animal.category] = (byCategory[animal.category] || 0) + 1;
    const sexKey = animal.sex === 'F' || animal.sex === 'M' ? animal.sex : '?';
    bySex[sexKey] += 1;
  }

  const coming = getUpcomingKindlings(state, nowIso);
  const gestating = coming.filter((mating) => mating.status === 'gestante');
  const pending = coming.filter((mating) => mating.status === 'attente');
  const dueWeek = coming.filter((mating) => mating.daysUntil >= 0 && mating.daysUntil <= 7);
  const overdue = coming.filter((mating) => mating.daysUntil < 0);

  const unweanedLitters = state.litters.filter((litter) => !litter.weaningDate);
  const lactatingDoeIds = new Set(unweanedLitters.map((litter) => litter.doeId));

  return {
    active,
    total: active.length,
    byCategory,
    bySex,
    does: active.filter((animal) => animal.sex === 'F').length,
    bucks: active.filter((animal) => animal.sex === 'M').length,
    bySexLabels: Object.fromEntries(Object.entries(bySex).map(([key, count]) => [SEX_LABELS[key], count])),
    adultsBreeding: (byCategory.reproducteur || 0) + (byCategory.reproductrice || 0),
    young: (byCategory.jeune || 0) + (byCategory.engraissement || 0) + (byCategory.compagnie || 0),
    gestating,
    pending,
    dueWeek,
    overdue,
    unweanedLitters,
    lactatingDoeIds,
    totalLitters: state.litters.length,
  };
}

export function cashBalance(state) {
  const revenue = state.transactions
    .filter((transaction) => transaction.type === 'revenu')
    .reduce((total, transaction) => total + toNumber(transaction.amount), 0);
  const expense = state.transactions
    .filter((transaction) => transaction.type === 'depense')
    .reduce((total, transaction) => total + toNumber(transaction.amount), 0);
  return toNumber(state.farm.openingCash) + revenue - expense;
}

function groupByCategory(transactions) {
  const groups = new Map();
  for (const transaction of transactions) {
    const key = transaction.category || 'autre';
    if (!groups.has(key)) groups.set(key, { category: key, amount: 0, count: 0 });
    const group = groups.get(key);
    group.amount += toNumber(transaction.amount);
    group.count += 1;
  }
  return [...groups.values()].sort((a, b) => b.amount - a.amount);
}

export function financeSummary(state, from, to) {
  const transactions = state.transactions.filter((transaction) => isDateInRange(transaction.date, from, to));
  const revenueTransactions = transactions.filter((transaction) => transaction.type === 'revenu');
  const expenseTransactions = transactions.filter((transaction) => transaction.type === 'depense');
  const revenue = revenueTransactions.reduce((total, transaction) => total + toNumber(transaction.amount), 0);
  const expense = expenseTransactions.reduce((total, transaction) => total + toNumber(transaction.amount), 0);
  const net = revenue - expense;
  return {
    from,
    to,
    revenue,
    expense,
    net,
    margin: revenue > 0 ? (net / revenue) * 100 : 0,
    revenueCount: revenueTransactions.length,
    expenseCount: expenseTransactions.length,
    transactions,
    revenueByCategory: groupByCategory(revenueTransactions),
    expenseByCategory: groupByCategory(expenseTransactions),
    cash: cashBalance(state),
  };
}

export function financeByMonth(state, count = 6, endIso = todayISO()) {
  const keys = lastMonthKeys(count, endIso);
  return keys.map((key) => {
    const rows = state.transactions.filter((transaction) => monthKey(transaction.date) === key);
    const revenue = rows
      .filter((transaction) => transaction.type === 'revenu')
      .reduce((total, transaction) => total + toNumber(transaction.amount), 0);
    const expense = rows
      .filter((transaction) => transaction.type === 'depense')
      .reduce((total, transaction) => total + toNumber(transaction.amount), 0);
    return { key, label: monthLabel(key), revenue, expense, net: revenue - expense };
  });
}

export function reproductionStats(state, from, to) {
  const litters = state.litters.filter((litter) => isDateInRange(litter.birthDate, from, to));
  const bornAlive = litters.reduce((total, litter) => total + toNumber(litter.bornAlive), 0);
  const stillborn = litters.reduce((total, litter) => total + toNumber(litter.stillborn), 0);
  const totalBorn = bornAlive + stillborn;
  const weanedLitters = state.litters.filter(
    (litter) => litter.weaningDate && isDateInRange(litter.weaningDate, from, to),
  ).length;
  const deaths = state.animals.filter(
    (animal) => animal.status === 'mort' && animal.deathDate && isDateInRange(animal.deathDate, from, to),
  ).length;
  const currentLitters = state.litters.filter((litter) => !litter.weaningDate).length;

  return {
    kindlings: litters.length,
    bornAlive,
    stillborn,
    totalBorn,
    avgBornAlive: litters.length > 0 ? bornAlive / litters.length : 0,
    stillbirthRate: totalBorn > 0 ? (stillborn / totalBorn) * 100 : 0,
    weanedLitters,
    deaths,
    currentLitters,
    litters,
  };
}

export function getFeedCoverage(state) {
  const summary = herdSummary(state);
  const active = summary.active;
  const concentrateByCategory = {
    reproductrice: 0.15,
    reproducteur: 0.13,
    jeune: 0.08,
    engraissement: 0.1,
    compagnie: 0.06,
  };
  const rows = [];
  const categories = ['reproductrice', 'reproducteur', 'jeune', 'engraissement', 'compagnie'];
  let dailyConcentrateKg = 0;

  for (const category of categories) {
    const animals = active.filter((animal) => animal.category === category);
    let perAnimal = concentrateByCategory[category] || 0.08;
    if (category === 'reproductrice') {
      // Une femelle allaitante consomme davantage qu'une femelle vide.
      const countLactating = animals.filter((animal) => summary.lactatingDoeIds.has(animal.id)).length;
      const countGestating = animals.filter((animal) =>
        summary.gestating.some((mating) => mating.doeId === animal.id),
      ).length;
      const countEmpty = Math.max(0, animals.length - countLactating - countGestating);
      const daily = countLactating * 0.3 + countGestating * 0.22 + countEmpty * 0.15;
      dailyConcentrateKg += daily;
      rows.push({
        category,
        label: CATEGORY_LABELS[category],
        count: animals.length,
        detail: `${countLactating} allaitante${countLactating > 1 ? 's' : ''}, ${countGestating} gestante${countGestating > 1 ? 's' : ''}`,
        dailyKg: daily,
      });
      continue;
    }
    const count = animals.length;
    const daily = count * perAnimal;
    dailyConcentrateKg += daily;
    rows.push({
      category,
      label: CATEGORY_LABELS[category],
      count,
      detail: `${count} ${count === 1 ? 'animal' : 'animaux'}`,
      dailyKg: daily,
    });
  }

  const concentrateItems = state.feedItems.filter(
    (item) => item.category === 'concentre' && item.unit === 'kg',
  );
  const concentrateStockKg = concentrateItems.reduce((total, item) => total + toNumber(item.stockQty), 0);
  const stockValue = concentrateItems.reduce(
    (total, item) => total + toNumber(item.stockQty) * toNumber(item.unitPrice),
    0,
  );
  const avgPrice = concentrateStockKg > 0 ? stockValue / concentrateStockKg : 0;
  const coverageDays = dailyConcentrateKg > 0 ? concentrateStockKg / dailyConcentrateKg : null;

  return {
    rows: rows.filter((row) => row.count > 0),
    dailyConcentrateKg,
    concentrateStockKg,
    coverageDays,
    estimatedDailyCost: dailyConcentrateKg * avgPrice,
    averageConcentratePrice: avgPrice,
  };
}

export function stockValue(state) {
  return state.feedItems.reduce(
    (total, item) => total + toNumber(item.stockQty) * toNumber(item.unitPrice),
    0,
  );
}

export function alerts(state, nowIso = todayISO()) {
  const list = [];

  for (const mating of getUpcomingKindlings(state, nowIso)) {
    const doeName = mating.doe ? animalLabel(mating.doe) : 'Femelle';
    if (mating.daysUntil < 0) {
      list.push({
        id: `kindling-late-${mating.id}`,
        kind: 'kindling-late',
        level: 'danger',
        icon: 'calendar',
        title: `Mise bas en retard : ${doeName}`,
        text: `Prévue le ${formatDateShort(mating.expectedKindlingDate)} (${Math.abs(mating.daysUntil)} j de retard). Vérifiez la femelle et enregistrez la mise bas.`,
        href: '#/reproduction',
      });
    } else if (mating.daysUntil <= 7) {
      list.push({
        id: `kindling-soon-${mating.id}`,
        kind: 'kindling-soon',
        level: mating.daysUntil <= 2 ? 'warning' : 'info',
        icon: 'calendar',
        title:
          mating.daysUntil === 0
            ? `Mise bas prévue aujourd’hui : ${doeName}`
            : `Mise bas prévue dans ${mating.daysUntil} j : ${doeName}`,
        text:
          mating.status === 'attente'
            ? 'La gestation n’est pas encore confirmée. Préparez un nid propre et calme, et évitez de déranger la femelle.'
            : 'Préparez un nid propre et calme. Surveillez la femelle sans la déranger.',
        href: '#/reproduction',
      });
    }
    if (mating.status === 'attente' && mating.daysUntil >= 0) {
      const since = daysBetween(mating.date, nowIso);
      if (since >= 12) {
        list.push({
          id: `pregnancy-check-${mating.id}`,
          kind: 'pregnancy-check',
          level: 'info',
          icon: 'reproduction',
          title: `Grossesse à confirmer : ${doeName}`,
          text: `La saillie date de ${since} jours. Confirmez la gestation ou déclarez la femelle non gestante.`,
          href: '#/reproduction',
        });
      }
    }
  }

  for (const litter of getLittersToWean(state, nowIso)) {
    list.push({
      id: `weaning-${litter.id}`,
      kind: 'weaning',
      level: 'warning',
      icon: 'rabbit',
      title: `Sevrage à programmer : ${litter.code}`,
      text: `La portée de ${litter.doe ? animalLabel(litter.doe) : 'la mère'} a ${litter.ageDays} jours. ${litter.aliveKits} lapereau${litter.aliveKits > 1 ? 'x' : ''} encore actif${litter.aliveKits > 1 ? 's' : ''}.`,
      href: '#/reproduction',
    });
  }

  for (const item of lowStockItems(state)) {
    const stock = toNumber(item.stockQty);
    list.push({
      id: `stock-${item.id}`,
      kind: 'stock',
      level: stock <= 0 ? 'danger' : 'warning',
      icon: 'package',
      title: `Stock ${stock <= 0 ? 'épuisé' : 'bas'} : ${item.name}`,
      text: stock <= 0
        ? 'Il ne reste plus de stock. Pensez à réapprovisionner.'
        : `Il reste ${formatStockQuantity(stock, item.unit)} (seuil d’alerte : ${formatStockQuantity(item.minStock, item.unit)}).`,
      href: '#/feed',
    });
  }

  for (const event of activeTreatments(state)) {
    list.push({
      id: `treatment-${event.id}`,
      kind: 'treatment',
      level: 'warning',
      icon: 'health',
      title: `Traitement en cours : ${event.animal ? animalLabel(event.animal) : 'animal'}`,
      text: `${event.title || HEALTH_TYPE_LABELS[event.type] || event.type}${event.product ? ` — ${event.product}` : ''}. Suivez l’évolution et terminez le traitement dès qu’il est achevé.`,
      href: '#/health',
    });
  }

  for (const event of activeWithdrawals(state, nowIso)) {
    list.push({
      id: `withdrawal-${event.id}`,
      kind: 'withdrawal',
      level: 'info',
      icon: 'clock',
      title: `Délai d’attente en cours : ${event.animal ? animalLabel(event.animal) : 'animal'}`,
      text: `Viande consommable ou vendable à partir du ${formatDateShort(event.withdrawalEnd)}${event.daysLeft > 0 ? ` (dans ${event.daysLeft} j)` : ' (aujourd’hui)'}.`,
      href: '#/health',
    });
  }

  for (const cage of cagesWithOccupancy(state)) {
    if (cage.overCapacity) {
      list.push({
        id: `cage-${cage.id}`,
        kind: 'cage',
        level: 'warning',
        icon: 'cage',
        title: `Clapier en surcapacité : ${cage.name}`,
        text: `${cage.activeCount} animaux pour ${cage.capacity} places. Prévoir un autre clapier pour éviter le stress et les bagarres.`,
        href: '#/cages',
      });
    }
  }

  const priority = { danger: 0, warning: 1, info: 2 };
  return list.sort((a, b) => priority[a.level] - priority[b.level]);
}

function formatStockQuantity(quantity, unit) {
  const n = toNumber(quantity);
  return `${Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n)} ${unit || 'unité'}`;
}

function formatDateShort(iso) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(d).replace('.', '');
}

export function recentActivity(state, limit = 8) {
  const events = [];
  for (const transaction of state.transactions) {
    events.push({
      id: `tx-${transaction.id}`,
      date: transaction.date,
      kind: transaction.type === 'revenu' ? 'income' : 'expense',
      icon: 'wallet',
      title: transaction.type === 'revenu' ? 'Recette' : 'Dépense',
      label: transaction.label || transaction.category,
      amount: toNumber(transaction.amount),
      href: '#/economy',
    });
  }
  for (const event of state.health) {
    events.push({
      id: `health-${event.id}`,
      date: event.date,
      kind: 'health',
      icon: 'health',
      title: HEALTH_TYPE_LABELS[event.type] || 'Suivi santé',
      label: `${getAnimal(state, event.animalId) ? animalLabel(getAnimal(state, event.animalId)) : 'Animal'}${event.title ? ` — ${event.title}` : ''}`,
      href: '#/health',
    });
  }
  for (const mating of state.matings) {
    const date = mating.kindlingDate || mating.date;
    const doe = getAnimal(state, mating.doeId);
    const buck = getAnimal(state, mating.buckId);
    events.push({
      id: `mating-${mating.id}`,
      date,
      kind: 'reproduction',
      icon: 'reproduction',
      title: mating.status === 'mise_bas' ? 'Mise bas' : 'Saillie',
      label: `${doe ? animalLabel(doe) : 'Femelle'}${buck ? ` × ${animalLabel(buck)}` : ''}`,
      href: '#/reproduction',
    });
  }
  return events
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, limit);
}

export function getAnimalLitters(state, animalId) {
  return state.litters
    .filter((litter) => litter.doeId === animalId)
    .sort((a, b) => String(b.birthDate).localeCompare(String(a.birthDate)));
}

export function getAnimalMatings(state, animalId) {
  return state.matings
    .filter((mating) => mating.doeId === animalId || mating.buckId === animalId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function getAnimalHealth(state, animalId) {
  return state.health
    .filter((event) => event.animalId === animalId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function getAnimalWeights(state, animalId) {
  return state.weights
    .filter((weight) => weight.animalId === animalId)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

export function getAnimalTransactions(state, animalId) {
  return state.transactions
    .filter((transaction) => transaction.animalId === animalId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function displayPeriodLabel(from, to, today = todayISO()) {
  if (from === to) {
    if (from === today) return 'Aujourd’hui';
    return formatDateShort(from);
  }
  return `${formatDateShort(from)} → ${formatDateShort(to)}`;
}

export function getMatingStatusLabel(status) {
  return MATING_STATUS_LABELS[status] || status;
}

export function getAgeLabel(animal, nowIso = todayISO()) {
  return ageLabel(animal.birthDate, nowIso);
}

export function totalAnimalsSold(state, from, to) {
  const rows = state.transactions.filter(
    (transaction) =>
      transaction.type === 'revenu' &&
      transaction.category === 'vente_animaux' &&
      isDateInRange(transaction.date, from, to),
  );
  const count = rows.reduce((total, transaction) => total + (transaction.animalId ? 1 : toNumber(transaction.quantity, 1)), 0);
  const amount = rows.reduce((total, transaction) => total + toNumber(transaction.amount), 0);
  return { count, amount, transactions: rows };
}

export function formatMoneyFor(state, amount) {
  return formatMoney(amount, state.farm.currency || 'FCFA');
}

export function lastNMonthsForChart(count = 6, endIso = todayISO()) {
  return lastMonthKeys(count, endIso);
}

export function formatAnimalAge(animal) {
  return ageLabel(animal.birthDate);
}

export function getStatusBreakdown(state) {
  const statuses = ['actif', 'vendu', 'mort', 'abattu', 'reforme'];
  return statuses.map((status) => ({
    status,
    count: state.animals.filter((animal) => animal.status === status).length,
  }));
}

export { addDays };
