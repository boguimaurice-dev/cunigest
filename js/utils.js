/* CuniGest — utilitaires partagés (dates, formats, libellés) */

export const SEX_LABELS = { F: 'Femelle', M: 'Mâle', '?': 'À déterminer' };
export const SEX_ICONS = { F: '♀', M: '♂', '?': '?' };

export const CATEGORIES = [
  { value: 'reproducteur', label: 'Reproducteur' },
  { value: 'reproductrice', label: 'Reproductrice' },
  { value: 'jeune', label: 'Jeune' },
  { value: 'engraissement', label: 'Engraissement' },
  { value: 'compagnie', label: 'Animal de compagnie' },
];
export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));

export const ANIMAL_STATUSES = [
  { value: 'actif', label: 'Actif' },
  { value: 'vendu', label: 'Vendu' },
  { value: 'mort', label: 'Mort' },
  { value: 'abattu', label: 'Abattu' },
  { value: 'reforme', label: 'Réformé' },
];
export const STATUS_LABELS = Object.fromEntries(ANIMAL_STATUSES.map((s) => [s.value, s.label]));

export const ORIGINS = [
  { value: 'naissance', label: 'Naissance dans l’élevage' },
  { value: 'achat', label: 'Achat' },
  { value: 'don', label: 'Don' },
];
export const ORIGIN_LABELS = Object.fromEntries(ORIGINS.map((o) => [o.value, o.label]));

export const MATING_STATUSES = [
  { value: 'attente', label: 'À confirmer' },
  { value: 'gestante', label: 'Gestante' },
  { value: 'non_gestante', label: 'Non gestante' },
  { value: 'mise_bas', label: 'Mise bas' },
];
export const MATING_STATUS_LABELS = Object.fromEntries(MATING_STATUSES.map((m) => [m.value, m.label]));

export const CAGE_TYPES = [
  { value: 'maternite', label: 'Maternité' },
  { value: 'reproduction', label: 'Reproduction' },
  { value: 'engraissement', label: 'Engraissement' },
  { value: 'quarantaine', label: 'Quarantaine' },
  { value: 'mixte', label: 'Mixte' },
];
export const CAGE_TYPE_LABELS = Object.fromEntries(CAGE_TYPES.map((c) => [c.value, c.label]));

export const HEALTH_TYPES = [
  { value: 'maladie', label: 'Maladie' },
  { value: 'traitement', label: 'Traitement' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'deparasitage', label: 'Déparasitage' },
  { value: 'controle', label: 'Contrôle' },
  { value: 'mortalite', label: 'Mortalité' },
];
export const HEALTH_TYPE_LABELS = Object.fromEntries(HEALTH_TYPES.map((h) => [h.value, h.label]));

export const HEALTH_STATUSES = [
  { value: 'en_cours', label: 'En cours' },
  { value: 'termine', label: 'Terminé' },
];
export const HEALTH_STATUS_LABELS = Object.fromEntries(HEALTH_STATUSES.map((h) => [h.value, h.label]));

export const FEED_CATEGORIES = [
  { value: 'concentre', label: 'Concentré' },
  { value: 'fourrage', label: 'Fourrage vert' },
  { value: 'foin', label: 'Foin' },
  { value: 'mineraux', label: 'Minéraux' },
  { value: 'autre', label: 'Autre' },
];
export const FEED_CATEGORY_LABELS = Object.fromEntries(FEED_CATEGORIES.map((f) => [f.value, f.label]));

export const FEED_UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'sac', label: 'sac' },
  { value: 'botte', label: 'botte' },
  { value: 'litre', label: 'litre' },
  { value: 'dose', label: 'dose' },
];

export const INCOME_CATEGORIES = [
  { value: 'vente_animaux', label: 'Vente d’animaux' },
  { value: 'vente_viande', label: 'Vente de viande' },
  { value: 'vente_fumier', label: 'Vente de fumier' },
  { value: 'subvention', label: 'Subvention' },
  { value: 'autre', label: 'Autre recette' },
];
export const INCOME_LABELS = Object.fromEntries(INCOME_CATEGORIES.map((c) => [c.value, c.label]));

export const EXPENSE_CATEGORIES = [
  { value: 'alimentation', label: 'Alimentation' },
  { value: 'sante', label: 'Santé' },
  { value: 'achat_animaux', label: 'Achat d’animaux' },
  { value: 'equipement', label: 'Équipement' },
  { value: 'main_oeuvre', label: 'Main-d’œuvre' },
  { value: 'reproduction', label: 'Reproduction' },
  { value: 'transport', label: 'Transport' },
  { value: 'eau_electricite', label: 'Eau & électricité' },
  { value: 'autre', label: 'Autre dépense' },
];
export const EXPENSE_LABELS = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.value, c.label]));

export const PAYMENT_METHODS = [
  { value: 'especes', label: 'Espèces' },
  { value: 'mobile_money', label: 'Mobile Money' },
  { value: 'virement', label: 'Virement' },
  { value: 'credit', label: 'À crédit' },
  { value: 'autre', label: 'Autre' },
];
export const PAYMENT_LABELS = Object.fromEntries(PAYMENT_METHODS.map((p) => [p.value, p.label]));

export const COUNTRIES = [
  'Côte d’Ivoire',
  'Bénin',
  'Burkina Faso',
  'Mali',
  'Niger',
  'Sénégal',
  'Togo',
  'Guinée',
  'Autre',
];

export const DEFAULT_CURRENCY = 'FCFA';

const DAY_MS = 86400000;

export function uid(prefix = 'id') {
  let raw;
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    raw = globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 14);
  } else {
    raw = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  }
  return `${prefix}_${raw}`;
}

export function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function sum(values) {
  return values.reduce((total, value) => total + (Number(value) || 0), 0);
}

export function first(value, fallback = '') {
  return value === undefined || value === null || Number.isNaN(value) ? fallback : value;
}

export function parseISO(iso) {
  if (!iso) return null;
  if (iso instanceof Date) return new Date(iso.getFullYear(), iso.getMonth(), iso.getDate());
  const parts = String(iso).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function toISO(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : parseISO(date);
  if (!d || Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(now = new Date()) {
  return toISO(now);
}

export function addDays(iso, days) {
  const d = parseISO(iso);
  if (!d) return '';
  d.setDate(d.getDate() + Number(days || 0));
  return toISO(d);
}

export function addMonths(iso, months) {
  const d = parseISO(iso);
  if (!d) return '';
  d.setMonth(d.getMonth() + Number(months || 0));
  return toISO(d);
}

export function daysBetween(fromIso, toIsoValue) {
  const a = parseISO(fromIso);
  const b = parseISO(toIsoValue);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

export function daysUntil(iso, nowIso = todayISO()) {
  return daysBetween(nowIso, iso);
}

export function startOfMonth(date = new Date()) {
  return toISO(new Date(date.getFullYear(), date.getMonth(), 1));
}

export function endOfMonth(date = new Date()) {
  return toISO(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

export function startOfYear(date = new Date()) {
  return `${date.getFullYear()}-01-01`;
}

export function monthKey(isoOrDate) {
  if (isoOrDate instanceof Date) return toISO(isoOrDate).slice(0, 7);
  return String(isoOrDate || '').slice(0, 7);
}

export function monthLabel(key, style = 'short') {
  const [y, m] = String(key).split('-').map(Number);
  if (!y || !m) return key;
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('fr-FR', { month: style === 'long' ? 'long' : 'short', year: style === 'long' ? 'numeric' : undefined }).format(d).replace('.', '');
}

export function lastMonthKeys(count, endIso = todayISO()) {
  const end = parseISO(endIso);
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    keys.push(monthKey(d));
  }
  return keys;
}

/**
 * Bornes de période inclusives. Les clés sont celles utilisées par l'interface.
 */
export function periodRange(key = 'ce-mois', options = {}, now = new Date()) {
  const today = todayISO(now);
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (key) {
    case 'aujourd-hui':
      return { from: today, to: today };
    case 'semaine': {
      const day = now.getDay(); // 0 dimanche
      const diff = day === 0 ? -6 : 1 - day;
      const start = new Date(y, m, now.getDate() + diff);
      return { from: toISO(start), to: today };
    }
    case 'ce-mois':
      return { from: startOfMonth(now), to: today };
    case 'mois-dernier': {
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      return { from: toISO(start), to: toISO(end) };
    }
    case '30j':
      return { from: addDays(today, -29), to: today };
    case '90j':
      return { from: addDays(today, -89), to: today };
    case 'annee':
      return { from: startOfYear(now), to: today };
    case 'tout':
      return { from: '2000-01-01', to: today };
    case 'personnalise':
      return { from: options.from || today, to: options.to || today };
    default:
      return { from: startOfMonth(now), to: today };
  }
}

export function formatDate(iso, style = 'short') {
  const d = parseISO(iso);
  if (!d) return '—';
  const opts =
    style === 'long'
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      : style === 'medium'
        ? { day: 'numeric', month: 'short', year: 'numeric' }
        : { day: 'numeric', month: 'short' };
  return new Intl.DateTimeFormat('fr-FR', opts)
    .format(d)
    .replace('.', style === 'short' ? '' : '.');
}

export function formatDateLong(iso) {
  return formatDate(iso, 'long');
}

export function formatNumber(value, decimals = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatMoney(amount, currency = DEFAULT_CURRENCY) {
  const n = Number(amount) || 0;
  const sign = n < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(n))} ${currency}`;
}

export function formatQty(value, unit = '') {
  const n = Number(value) || 0;
  return `${formatNumber(n, Number.isInteger(n) ? 0 : 1)}${unit ? ` ${unit}` : ''}`;
}

export function formatPercent(value, decimals = 0) {
  const n = Number(value) || 0;
  return `${formatNumber(n, decimals)} %`;
}

export function compactMoney(amount) {
  const n = Number(amount) || 0;
  const abs = Math.abs(n);
  if (abs >= 1000000) return `${formatNumber(n / 1000000, 1)} M`;
  if (abs >= 1000) return `${formatNumber(n / 1000, abs >= 10000 ? 0 : 1)} k`;
  return formatNumber(n);
}

export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function stripAccents(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function slugify(value) {
  return normalizeText(value).replace(/\s+/g, '-') || 'autre';
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function capitalize(value) {
  const s = String(value ?? '');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function animalLabel(animal) {
  if (!animal) return 'Animal';
  return animal.name ? `${animal.name} (${animal.code})` : animal.code;
}

export function ageLabel(birthDate, nowIso = todayISO()) {
  if (!birthDate) return 'Âge inconnu';
  const days = daysBetween(birthDate, nowIso);
  if (days < 0) return 'À naître';
  if (days === 0) return 'Aujourd’hui';
  if (days < 31) return `${days} j`;
  if (days < 365) {
    const months = Math.floor(days / 30.4375);
    return months <= 1 ? '1 mois' : `${months} mois`;
  }
  const years = Math.floor(days / 365.25);
  const remainingMonths = Math.floor((days - years * 365.25) / 30.4375);
  if (remainingMonths <= 0) return years === 1 ? '1 an' : `${years} ans`;
  return `${years} an${years > 1 ? 's' : ''} ${remainingMonths} mois`;
}

export function labelFrom(list, value) {
  return list.find((item) => item.value === value)?.label || value || '—';
}

export function toNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback;
  const n = Number(String(value).replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
}

export function isDateInRange(date, from, to) {
  return Boolean(date) && date >= from && date <= to;
}

export function sortByDateDesc(items, field = 'date') {
  return [...items].sort((a, b) => String(b[field] || '').localeCompare(String(a[field] || '')));
}

export function clampPercentage(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}
