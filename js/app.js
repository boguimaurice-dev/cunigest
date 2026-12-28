/* CuniGest — application principale (interface, navigation, formulaires, assistant) */

import {
  loadState,
  saveState,
  exportBackupJSON,
  parseBackupJSON,
  toCSV,
  loadDemoState,
} from './store.js';
import { createBlankState } from './model.js';
import * as actions from './actions.js';
import {
  alerts,
  herdSummary,
  financeSummary,
  financeByMonth,
  getFeedCoverage,
  stockValue,
  cagesWithOccupancy,
  getUpcomingKindlings,
  getLittersToWean,
  reproductionStats,
  activeTreatments,
  activeWithdrawals,
  lowStockItems,
  getAnimal,
  activeAnimals,
  availableDoes,
  availableBucks,
  getAnimalLitters,
  getAnimalHealth,
  getAnimalWeights,
  getAnimalTransactions,
  getLitterKits,
  getAliveKits,
  recentActivity,
  cashBalance,
  getAnimalMatings,
  getLitter,
  getActiveMatingForDoe as findActiveMating,
} from './logic.js';
import {
  answerExpert,
  SUGGESTED_QUESTIONS,
  AI_SYSTEM_PROMPT,
  buildFarmContext,
} from './knowledge.js';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  startListening,
  stopListening,
  stopSpeaking,
  speak,
  recognitionErrorMessage,
  askAI,
  testAIConnection,
} from './voice.js';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  ANIMAL_STATUSES,
  STATUS_LABELS,
  SEX_LABELS,
  SEX_ICONS,
  ORIGINS,
  ORIGIN_LABELS,
  CAGE_TYPES,
  CAGE_TYPE_LABELS,
  HEALTH_TYPES,
  HEALTH_TYPE_LABELS,
  HEALTH_STATUSES,
  FEED_CATEGORIES,
  FEED_CATEGORY_LABELS,
  FEED_UNITS,
  INCOME_CATEGORIES,
  INCOME_LABELS,
  EXPENSE_CATEGORIES,
  EXPENSE_LABELS,
  PAYMENT_METHODS,
  PAYMENT_LABELS,
  COUNTRIES,
  MATING_STATUS_LABELS,
  todayISO,
  daysBetween,
  formatDate,
  formatMoney,
  formatNumber,
  formatPercent,
  ageLabel,
  animalLabel,
  escapeHtml,
  normalizeText,
  periodRange,
  compactMoney,
} from './utils.js';

/* -------------------------------------------------------------------------- */
/*                                  ICÔNES                                    */
/* -------------------------------------------------------------------------- */

const ICON_PATHS = {
  rabbit:
    '<path d="M9.1 8.7C8.2 7.1 7.6 5.3 7.6 4.2c0-.8.4-1.3 1-1.3 1 0 1.9 1.7 2.4 3.6"/><path d="M14.9 8.7c.9-1.6 1.5-3.4 1.5-4.5 0-.8-.4-1.3-1-1.3-1 0-1.9 1.7-2.4 3.6"/><path d="M7.7 13.4c0-3.2 1.9-5.4 4.3-5.4s4.3 2.2 4.3 5.4c0 2.7-1.8 4.6-4.3 4.6s-4.3-1.9-4.3-4.6Z"/><path d="M10.2 13h.01M13.8 13h.01"/><path d="M11.1 15.1c.5.4 1.3.4 1.8 0"/>',
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  reproduction:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z"/>',
  cage: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>',
  health:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z"/><path d="M7.5 12h2l1.2-2.6 2.3 5.2 1.2-2.6h2.3"/>',
  feed: '<path d="M12 21V9"/><path d="M12 9c0-3-2.2-5.2-5.2-5.2C6.8 6.8 9 9 12 9Z"/><path d="M12 13c0-3 2.2-5.2 5.2-5.2C17.2 10.8 15 13 12 13Z"/><path d="M5 21h14"/>',
  wallet:
    '<path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7"/><path d="M16 12h5v4h-5a2 2 0 0 1 0-4Z"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 4-6"/>',
  settings:
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 21h16"/>',
  upload: '<path d="M12 21V9m0 0-4 4m4-4 4 4"/><path d="M4 3h16"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  package:
    '<path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  sparkles:
    '<path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z"/><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z"/><path d="m5 14 .8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14Z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  micOff: '<path d="M9 9v2a3 3 0 0 0 5 2M15 10V5a3 3 0 0 0-5.7-1.3"/><path d="M5 11a7 7 0 0 0 11.5 5.3M19 11a7 7 0 0 1-1.2 4"/><path d="M12 18v3M8 21h8M3 3l18 18"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  volumeOff: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6M21 9l-5 6"/>',
  install: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 6v8m0 0 3-3m-3 3-3-3"/><path d="M17 19h.01"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  arrowLeft: '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>',
  scale: '<path d="M12 3v18M7 6h10M4 10l-2.5 6a3 3 0 0 0 5 0L4 10ZM20 10l-2.5 6a3 3 0 0 0 5 0L20 10Z"/><path d="M8 21h8"/>',
  leaf: '<path d="M20 4C11 4 5 8 5 15c0 2 .7 3.8 2 5 2-6 6-9 11-11-4 3-7 6-5.5 10.5C18 19 20 14 20 4Z"/>',
  phone:
    '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.4 2.1L8 9.7a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  external: '<path d="M14 3h7v7M21 3 10 14"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
};

function icon(name, size = 20, className = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg${className ? ` class="${className}"` : ''} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

function brandMark(extraClass = '') {
  return `<span class="brand-mark ${extraClass}">${icon('rabbit', 24)}</span>`;
}

/* -------------------------------------------------------------------------- */
/*                            ÉTAT ET OUTILS GÉNÉRAUX                         */
/* -------------------------------------------------------------------------- */

let state = loadState();

const ui = {
  animalSearch: '',
  animalCategory: '',
  animalStatus: '',
  animalCage: '',
  economyPeriod: 'ce-mois',
  economyFilter: 'all',
  healthFilter: 'all',
  reportPeriod: 'ce-mois',
  reportFrom: '',
  reportTo: '',
  assistantMode: 'expert',
  assistantMessages: [],
  assistantDraft: '',
  assistantPending: false,
  listening: false,
  assistantVoice: true,
};

let onboardingStep = 'choice';
let onboardingDraft = null;
let onboardingCanCancel = false;
let deferredInstallPrompt = null;
let confirmResolver = null;

const APP_VERSION = '1.0.0';

const VIEW_TITLES = {
  dashboard: 'Tableau de bord',
  animals: 'Animaux',
  animal: 'Fiche animal',
  reproduction: 'Reproduction',
  cages: 'Clapiers',
  health: 'Santé',
  feed: 'Alimentation',
  economy: 'Économie',
  reports: 'Rapports',
  settings: 'Paramètres',
};

const STATUS_PILL_CLASS = {
  actif: 'pill-green',
  vendu: 'pill-blue',
  mort: 'pill-red',
  abattu: 'pill-amber',
  reforme: 'pill-gray',
};

const CATEGORY_PILL_CLASS = {
  reproducteur: 'pill-blue',
  reproductrice: 'pill-green',
  jeune: 'pill-gold',
  engraissement: 'pill-amber',
  compagnie: 'pill-violet',
};

const MATING_PILL_CLASS = {
  attente: 'pill-gold',
  gestante: 'pill-green',
  non_gestante: 'pill-gray',
  mise_bas: 'pill-blue',
};

const HEALTH_TYPE_PILL_CLASS = {
  maladie: 'pill-red',
  traitement: 'pill-amber',
  vaccination: 'pill-green',
  deparasitage: 'pill-blue',
  controle: 'pill-gray',
  mortalite: 'pill-red',
};

const FEED_PILL_CLASS = {
  concentre: 'pill-gold',
  fourrage: 'pill-green',
  foin: 'pill-amber',
  mineraux: 'pill-blue',
  autre: 'pill-gray',
};

const AI_PROVIDER_DEFAULTS = {
  deepseek: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat', label: 'DeepSeek' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', label: 'OpenAI' },
  custom: { baseUrl: '', model: '', label: 'Compatible OpenAI' },
};

function byId(id) {
  return document.getElementById(id);
}

function qs(selector, scope = document) {
  return scope.querySelector(selector);
}

function qsa(selector, scope = document) {
  return [...scope.querySelectorAll(selector)];
}

function esc(value) {
  return escapeHtml(value);
}

function attr(value) {
  return escapeHtml(value);
}

function today() {
  return todayISO();
}

function money(value, signed = false) {
  const n = Number(value) || 0;
  const base = formatMoney(n, state.farm.currency || 'FCFA');
  if (signed && n > 0) return `+${base}`;
  return base;
}

function plainNumber(value, decimals = 0) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: decimals }).format(Number(value) || 0);
}

function shortDate(iso) {
  return formatDate(iso, 'short');
}

function mediumDate(iso) {
  return formatDate(iso, 'medium');
}

function longDate(iso) {
  return formatDate(iso, 'long');
}

function dateOrDash(iso) {
  return iso ? mediumDate(iso) : '—';
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function relativeDays(iso, reference = today()) {
  const days = daysBetween(reference, iso);
  if (days === 0) return 'aujourd’hui';
  if (days === 1) return 'demain';
  if (days === -1) return 'hier';
  if (days > 0) return `dans ${days} jour${days > 1 ? 's' : ''}`;
  return `il y a ${Math.abs(days)} jour${Math.abs(days) > 1 ? 's' : ''}`;
}

function statusPill(status) {
  return `<span class="pill ${STATUS_PILL_CLASS[status] || 'pill-gray'}">${esc(STATUS_LABELS[status] || status)}</span>`;
}

function categoryPill(category) {
  return `<span class="pill ${CATEGORY_PILL_CLASS[category] || 'pill-gray'}">${esc(CATEGORY_LABELS[category] || category)}</span>`;
}

function matingPill(status) {
  return `<span class="pill ${MATING_PILL_CLASS[status] || 'pill-gray'}">${esc(MATING_STATUS_LABELS[status] || status)}</span>`;
}

function healthTypePill(type) {
  return `<span class="pill ${HEALTH_TYPE_PILL_CLASS[type] || 'pill-gray'}">${esc(HEALTH_TYPE_LABELS[type] || type)}</span>`;
}

function feedCategoryPill(category) {
  return `<span class="pill ${FEED_PILL_CLASS[category] || 'pill-gray'}">${esc(FEED_CATEGORY_LABELS[category] || category)}</span>`;
}

function sexSymbol(sex) {
  return SEX_ICONS[sex] || '?';
}

function animalAvatar(animal, sizeClass = '') {
  const sexClass = animal.sex === 'F' ? '' : animal.sex === 'M' ? ' is-male' : ' is-unknown';
  const content = animal.sex === '?' ? icon('rabbit', sizeClass ? 30 : 21) : sexSymbol(animal.sex);
  return `<span class="animal-avatar${sexClass}${sizeClass ? ` ${sizeClass}` : ''}">${content}</span>`;
}

function optionTags(items, selected, placeholder = null) {
  const list = (items || []).map((item) =>
    typeof item === 'string' ? { value: item, label: item } : item,
  );
  const selectedValue = selected === null || selected === undefined ? '' : String(selected);
  const placeholderHtml = placeholder !== null && placeholder !== undefined
    ? `<option value="" ${selectedValue === '' ? 'selected' : ''}>${esc(placeholder)}</option>`
    : '';
  return (
    placeholderHtml +
    list
      .map((item) => {
        const isSelected = String(item.value) === selectedValue;
        return `<option value="${attr(item.value)}" ${isSelected ? 'selected' : ''}>${esc(item.label)}</option>`;
      })
      .join('')
  );
}

function pageHead({ kicker, title, subtitle = '', actions = '' }) {
  return `<header class="page-head">
    <div class="page-head-copy">
      <p class="eyebrow">${esc(kicker)}</p>
      <h1>${esc(title)}</h1>
      ${subtitle ? `<p class="page-sub">${subtitle}</p>` : ''}
    </div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </header>`;
}

function emptyState({ iconName = 'rabbit', title, text = '', action = '', compact = false }) {
  return `<div class="empty-state${compact ? ' compact' : ''}">
    <span class="empty-icon">${icon(iconName, compact ? 22 : 28)}</span>
    <h3>${esc(title)}</h3>
    ${text ? `<p>${esc(text)}</p>` : ''}
    ${action}
  </div>`;
}

function inlineLink(animal) {
  if (!animal) return '—';
  return `<a class="inline-link" href="#/animal/${encodeURIComponent(animal.id)}">${esc(animalLabel(animal))}</a>`;
}

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
}

function aiEnabled() {
  return Boolean(state.settings?.ai?.enabled);
}

function getReportRange() {
  if (ui.reportPeriod === 'personnalise') {
    const from = ui.reportFrom || periodRange('ce-mois').from;
    const to = ui.reportTo || today();
    if (from > to) return { from: to, to: from };
    return { from, to };
  }
  return periodRange(ui.reportPeriod);
}

function parseRoute() {
  const raw = (location.hash || '#/dashboard').replace(/^#\/?/, '');
  const [pagePart, idPart] = raw.split('/');
  const page = decodeURIComponent(pagePart || 'dashboard') || 'dashboard';
  return { page, id: idPart ? decodeURIComponent(idPart) : null };
}

function isActivePage(itemPage, currentPage) {
  if (itemPage === 'animals' && currentPage === 'animal') return true;
  return itemPage === currentPage;
}

/* -------------------------------------------------------------------------- */
/*                          COQUE, NAVIGATION, ROUTAGE                       */
/* -------------------------------------------------------------------------- */

const NAV_GROUPS = [
  {
    label: 'Pilotage',
    items: [
      { page: 'dashboard', label: 'Tableau de bord', icon: 'dashboard' },
      { page: 'reports', label: 'Rapports', icon: 'chart' },
    ],
  },
  {
    label: 'Élevage',
    items: [
      { page: 'animals', label: 'Élevage', icon: 'rabbit' },
      { page: 'reproduction', label: 'Reproduction', icon: 'reproduction' },
      { page: 'cages', label: 'Clapiers', icon: 'cage' },
      { page: 'health', label: 'Santé', icon: 'health' },
      { page: 'feed', label: 'Alimentation', icon: 'feed' },
    ],
  },
  {
    label: 'Gestion',
    items: [{ page: 'economy', label: 'Économie', icon: 'wallet' }],
  },
  {
    label: 'Système',
    items: [{ page: 'settings', label: 'Paramètres', icon: 'settings' }],
  },
];

function renderSidebar() {
  const sidebar = byId('sidebar');
  if (!sidebar) return;
  const route = parseRoute();
  const alertCount = alerts(state).length;
  const navHtml = NAV_GROUPS.map((group) => {
    const links = group.items
      .map((item) => {
        const active = isActivePage(item.page, route.page);
        const badge = item.page === 'dashboard' && alertCount > 0 ? `<span class="side-badge">${alertCount}</span>` : '';
        return `<a class="side-link${active ? ' active' : ''}" href="#/${item.page}" ${active ? 'aria-current="page"' : ''}>
          <span class="side-icon">${icon(item.icon, 19)}</span>
          <span>${esc(item.label)}</span>
          ${badge}
        </a>`;
      })
      .join('');
    return `<div class="side-group"><p class="side-group-label">${esc(group.label)}</p>${links}</div>`;
  }).join('');

  sidebar.innerHTML = `
    <a class="brand" href="#/dashboard" aria-label="CuniGest — Accueil">
      ${brandMark()}
      <span class="brand-text"><strong>CuniGest</strong><small>Élevage de lapins</small></span>
    </a>
    <nav class="side-nav" aria-label="Navigation principale">${navHtml}</nav>
    <div class="sidebar-card">
      <span class="sidebar-card-icon">${icon('sparkles', 18)}</span>
      <strong>Une question ?</strong>
      <p>Votre expert cunicole connaît votre ferme et vous répond à la voix.</p>
      <button type="button" class="btn btn-cream btn-sm" data-action="open-assistant">${icon('mic', 16)} Parler à l’expert</button>
    </div>
    <div class="sidebar-foot">
      ${state.meta.demo ? '<span class="demo-note">Mode démonstration</span>' : ''}
      <span>CuniGest v${APP_VERSION} · Données locales</span>
    </div>
  `;
}

function renderMobileHeader() {
  const header = byId('mobileHeader');
  if (!header) return;
  header.innerHTML = `
    <a class="brand mobile-brand" href="#/dashboard" aria-label="CuniGest — Accueil">
      ${brandMark()}
      <span class="brand-text"><strong>CuniGest</strong></span>
    </a>
    <div class="mobile-header-actions">
      ${isStandalone() ? '' : `<button type="button" class="icon-btn" data-action="install-app" aria-label="Installer l’application" title="Installer l’application">${icon('install', 18)}</button>`}
      <a class="icon-btn" href="#/settings" aria-label="Paramètres" title="Paramètres">${icon('settings', 18)}</a>
    </div>
  `;
}

function renderBottomNav() {
  const nav = byId('bottomNav');
  if (!nav) return;
  const route = parseRoute();
  const page = route.page;
  const isMore = ['reproduction', 'cages', 'health', 'feed', 'reports', 'settings'].includes(page);
  nav.innerHTML = `
    <a class="bottom-item${isActivePage('dashboard', page) ? ' active' : ''}" href="#/dashboard" ${page === 'dashboard' ? 'aria-current="page"' : ''}>
      ${icon('dashboard', 21)}<span>Accueil</span>
    </a>
    <a class="bottom-item${isActivePage('animals', page) ? ' active' : ''}" href="#/animals" ${isActivePage('animals', page) ? 'aria-current="page"' : ''}>
      ${icon('rabbit', 21)}<span>Élevage</span>
    </a>
    <button type="button" class="bottom-assistant" data-action="open-assistant" aria-label="Ouvrir l’assistant vocal">
      <span class="bottom-assistant-circle">${icon('mic', 23)}</span>
      <span class="bottom-assistant-label">Assistant</span>
    </button>
    <a class="bottom-item${isActivePage('economy', page) ? ' active' : ''}" href="#/economy" ${page === 'economy' ? 'aria-current="page"' : ''}>
      ${icon('wallet', 21)}<span>Économie</span>
    </a>
    <button type="button" class="bottom-item${isMore ? ' active' : ''}" data-action="open-more" aria-label="Ouvrir le menu Plus">
      ${icon('more', 21)}<span>Plus</span>
    </button>
  `;
}

function renderCurrentView() {
  const view = byId('view');
  if (!view) return;
  if (!state.meta.onboarded) {
    view.innerHTML = `<div class="loading-state"><span class="loading-mark"></span><p>Bienvenue dans CuniGest…</p></div>`;
    return;
  }
  const route = parseRoute();
  const renderer = VIEW_RENDERERS[route.page];
  let html;
  if (!renderer) {
    html = notFoundView();
  } else {
    try {
      html = renderer(route);
    } catch (error) {
      console.error(error);
      html = errorView(error);
    }
  }
  view.innerHTML = html;
  document.title = `${VIEW_TITLES[route.page] || 'CuniGest'} · CuniGest`;
}

function notFoundView() {
  return `<div class="card" style="margin-top:2rem;">
    ${emptyState({
      iconName: 'search',
      title: 'Page introuvable',
      text: 'Cette section n’existe pas ou a été déplacée.',
      action: '<a class="btn btn-primary" href="#/dashboard">Retour au tableau de bord</a>',
    })}
  </div>`;
}

function errorView(error) {
  return `<div class="card" style="margin-top:2rem;">
    ${emptyState({
      iconName: 'alert',
      title: 'Un imprévu est survenu',
      text: error?.message || 'Rechargez la page pour réessayer.',
      action: '<button type="button" class="btn btn-primary" onclick="location.reload()">Recharger</button>',
    })}
  </div>`;
}

function renderAll({ scroll = false } = {}) {
  renderSidebar();
  renderMobileHeader();
  renderBottomNav();
  renderCurrentView();
  if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
}

function rerenderPreservingFocus() {
  const active = document.activeElement;
  const id = active?.id;
  let selection = null;
  if (id && typeof active.selectionStart === 'number') {
    selection = [active.selectionStart, active.selectionEnd];
  }
  renderCurrentView();
  if (id) {
    const next = byId(id);
    if (next) {
      next.focus({ preventScroll: true });
      if (selection && typeof next.setSelectionRange === 'function') {
        try {
          next.setSelectionRange(selection[0], selection[1]);
        } catch {
          /* ignore */
        }
      }
    }
  }
}

function navigateTo(hash) {
  if (location.hash === hash) {
    closeModal();
    closeSheet();
    closeAssistantDialog();
    renderAll();
    window.scrollTo({ top: 0 });
  } else {
    location.hash = hash;
  }
}

function onRouteChange() {
  closeModal();
  closeSheet();
  closeAssistantDialog();
  renderAll({ scroll: true });
}

function updateOnlineStatus() {
  const banner = byId('offlineBanner');
  if (!banner) return;
  banner.hidden = navigator.onLine !== false;
}

/* -------------------------------------------------------------------------- */
/*                          TOAST, CONFIRMATION, MODALES                     */
/* -------------------------------------------------------------------------- */

function toast(message, type = 'success') {
  const region = byId('toasts');
  if (!region) return;
  while (region.children.length >= 4) {
    region.firstElementChild?.remove();
  }
  const node = document.createElement('div');
  node.className = `toast is-${type}`;
  const iconName = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
  node.innerHTML = `${icon(iconName, 18)}<span>${esc(message)}</span>`;
  region.appendChild(node);
  window.setTimeout(() => {
    node.classList.add('is-leaving');
    window.setTimeout(() => node.remove(), 250);
  }, type === 'error' ? 6500 : 4000);
}

function askConfirm({
  title,
  message = '',
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  tone = 'danger',
  iconName = 'alert',
}) {
  const dialog = byId('confirmDialog');
  if (!dialog) return Promise.resolve(false);
  if (confirmResolver) {
    const previous = confirmResolver;
    confirmResolver = null;
    previous(false);
    if (dialog.open) dialog.close();
  }
  return new Promise((resolve) => {
    confirmResolver = resolve;
    const isDanger = tone === 'danger';
    dialog.innerHTML = `<div class="confirm-card">
      <span class="confirm-icon${isDanger ? ' is-danger' : ''}">${icon(iconName, 24)}</span>
      <h2 id="confirmTitle">${esc(title)}</h2>
      ${message ? `<p>${esc(message)}</p>` : ''}
      <div class="confirm-actions">
        <button type="button" class="btn btn-secondary" data-confirm-cancel>${esc(cancelLabel)}</button>
        <button type="button" class="btn ${isDanger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok>${esc(confirmLabel)}</button>
      </div>
    </div>`;
    const finish = (value) => {
      if (!confirmResolver) return;
      const done = confirmResolver;
      confirmResolver = null;
      if (dialog.open) dialog.close();
      done(value);
    };
    dialog.querySelector('[data-confirm-cancel]')?.addEventListener('click', () => finish(false));
    dialog.querySelector('[data-confirm-ok]')?.addEventListener('click', () => finish(true));
    dialog.oncancel = (event) => {
      event.preventDefault();
      finish(false);
    };
    dialog.onclose = () => {
      if (confirmResolver) {
        const done = confirmResolver;
        confirmResolver = null;
        done(false);
      }
    };
    if (!dialog.open) dialog.showModal();
  });
}

function closeConfirm() {
  const dialog = byId('confirmDialog');
  if (dialog?.open) dialog.close();
}

function openModal({
  kicker = '',
  title,
  subtitle = '',
  body,
  formName = null,
  submitLabel = 'Enregistrer',
  footerNote = '',
  wide = false,
  small = false,
  closeLabel = 'Fermer',
}) {
  const dialog = byId('modal');
  if (!dialog) return;
  if (dialog.open) dialog.close();
  dialog.className = `modal-dialog${wide ? ' modal-wide' : ''}${small ? ' modal-small' : ''}`;
  const head = `<div class="modal-head">
    <div>
      ${kicker ? `<p class="modal-kicker">${esc(kicker)}</p>` : ''}
      <h2 class="modal-title" id="modalTitle">${esc(title)}</h2>
      ${subtitle ? `<p class="modal-sub">${esc(subtitle)}</p>` : ''}
    </div>
    <button type="button" class="icon-btn subtle" data-action="close-modal" aria-label="Fermer">${icon('x', 19)}</button>
  </div>`;
  const bodyHtml = `<div class="modal-body">${body}</div>`;
  const footer = formName
    ? `<div class="modal-footer">
        ${footerNote ? `<div class="footer-note">${esc(footerNote)}</div>` : ''}
        <button type="button" class="btn btn-secondary" data-action="close-modal">Annuler</button>
        <button type="submit" class="btn btn-primary">${esc(submitLabel)}</button>
      </div>`
    : `<div class="modal-footer"><button type="button" class="btn btn-primary" data-action="close-modal">${esc(closeLabel)}</button></div>`;
  dialog.innerHTML = formName
    ? `<form class="modal-card" data-form="${attr(formName)}" novalidate>${head}${bodyHtml}${footer}</form>`
    : `<div class="modal-card">${head}${bodyHtml}${footer}</div>`;
  dialog.showModal();
}

function closeModal() {
  const dialog = byId('modal');
  if (dialog?.open) dialog.close();
}

function openInfoModal({ title, kicker = 'Information', body, subtitle = '', small = false, closeLabel = 'Fermer' }) {
  openModal({ kicker, title, subtitle, body, small, closeLabel });
}

function openSheet() {
  const dialog = byId('sheetDialog');
  if (!dialog) return;
  dialog.innerHTML = `<div class="sheet-card">
    <div class="sheet-handle"></div>
    <div class="row-between">
      <h2 class="sheet-title" id="sheetTitle">Plus</h2>
      <button type="button" class="icon-btn subtle" data-action="close-sheet" aria-label="Fermer">${icon('x', 19)}</button>
    </div>
    <div class="sheet-grid">
      <a class="sheet-link" href="#/reproduction" data-action="close-sheet"><span class="sheet-link-icon">${icon('reproduction', 18)}</span>Reproduction</a>
      <a class="sheet-link" href="#/cages" data-action="close-sheet"><span class="sheet-link-icon">${icon('cage', 18)}</span>Clapiers</a>
      <a class="sheet-link" href="#/health" data-action="close-sheet"><span class="sheet-link-icon">${icon('health', 18)}</span>Santé</a>
      <a class="sheet-link" href="#/feed" data-action="close-sheet"><span class="sheet-link-icon">${icon('feed', 18)}</span>Alimentation</a>
      <a class="sheet-link" href="#/reports" data-action="close-sheet"><span class="sheet-link-icon">${icon('chart', 18)}</span>Rapports</a>
      <a class="sheet-link" href="#/settings" data-action="close-sheet"><span class="sheet-link-icon">${icon('settings', 18)}</span>Paramètres</a>
      <button type="button" class="sheet-link is-full" data-action="install-app">
        <span class="sheet-link-icon">${icon('install', 18)}</span>Installer l’application sur mon appareil
      </button>
    </div>
  </div>`;
  dialog.showModal();
}

function closeSheet() {
  const dialog = byId('sheetDialog');
  if (dialog?.open) dialog.close();
}

function formErrorBox(form) {
  return form.querySelector('.form-error');
}

function showFormError(form, message) {
  let box = formErrorBox(form);
  if (!box) {
    box = document.createElement('div');
    box.className = 'form-error';
    box.setAttribute('role', 'alert');
    const target = form.querySelector('.modal-body') || form;
    target.prepend(box);
  }
  box.innerHTML = `${icon('alert', 16)}<span>${esc(message)}</span>`;
}

function clearFormError(form) {
  formErrorBox(form)?.remove();
}

function setFormBusy(form, busy) {
  if (!form) return;
  form.setAttribute('aria-busy', busy ? 'true' : 'false');
  qsa('button[type="submit"]', form).forEach((button) => {
    button.disabled = busy;
  });
}

function modalFormData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

/* -------------------------------------------------------------------------- */
/*                                ONBOARDING                                  */
/* -------------------------------------------------------------------------- */

function onboardingVisual() {
  return `<section class="onboarding-visual">
    <div>
      <div class="brand onboarding-brand" aria-label="CuniGest">
        ${brandMark()}
        <span class="brand-text"><strong>CuniGest</strong></span>
      </div>
      <h2>Votre élevage,<br />enfin bien suivi.</h2>
      <p>Animaux, naissances, soins, aliments et finances : tout au même endroit, même sans connexion.</p>
      <div class="onboarding-features">
        <div class="onboarding-feature">${icon('rabbit', 17)}<span>Fiches animales, reproduction et sevrages</span></div>
        <div class="onboarding-feature">${icon('health', 17)}<span>Santé, traitements et délais d’attente</span></div>
        <div class="onboarding-feature">${icon('wallet', 17)}<span>Stocks, dépenses, ventes et trésorerie</span></div>
        <div class="onboarding-feature">${icon('mic', 17)}<span>Un assistant vocal expert, même hors ligne</span></div>
      </div>
    </div>
    <p class="onboarding-visual-foot">Vos données sont enregistrées sur cet appareil. Aucun compte n’est nécessaire.</p>
  </section>`;
}

function renderOnboarding() {
  const dialog = byId('onboardingDialog');
  if (!dialog) return;
  if (!onboardingDraft) onboardingDraft = createBlankState();
  if (onboardingStep === 'create') {
    const draft = onboardingDraft;
    dialog.innerHTML = `<div class="onboarding-shell">
      ${onboardingVisual()}
      <section class="onboarding-body">
        ${onboardingCanCancel ? `<button type="button" class="onboarding-back" data-action="onboarding-close">${icon('arrowLeft', 15)} Fermer</button>` : ''}
        <p class="onboarding-eyebrow">Nouveau départ</p>
        <h2 id="onboardingTitle">Créons votre élevage</h2>
        <p class="lead">Quelques informations suffisent. Vous pourrez tout modifier plus tard dans les paramètres.</p>
        <form id="onboardingForm" class="form-grid" novalidate>
          <div class="field full">
            <label for="onboardingName">Nom de l’élevage</label>
            <input id="onboardingName" name="name" class="input" type="text" value="${attr(draft.farm.name === 'Mon élevage' ? '' : draft.farm.name)}" placeholder="Ex. Ferme Les Petits Bondisseurs" autocomplete="organization" />
          </div>
          <div class="field">
            <label for="onboardingCountry">Pays</label>
            <select id="onboardingCountry" name="country">${optionTags(COUNTRIES, draft.farm.country)}</select>
          </div>
          <div class="field">
            <label for="onboardingLocation">Ville / localité <span class="optional">(facultatif)</span></label>
            <input id="onboardingLocation" name="location" class="input" type="text" placeholder="Ex. Abidjan — Bingerville" />
          </div>
          <div class="field full">
            <label for="onboardingManager">Responsable <span class="optional">(facultatif)</span></label>
            <input id="onboardingManager" name="manager" class="input" type="text" placeholder="Votre nom" autocomplete="name" />
          </div>
          <div class="field full">
            <p class="onboarding-privacy">La devise est le FCFA par défaut. Vous pourrez ajouter des clapiers, vos premiers animaux et vos aliments dès votre arrivée.</p>
          </div>
          <div class="onboarding-form-actions field full">
            <button type="button" class="btn btn-secondary" data-action="onboarding-back">${icon('arrowLeft', 16)} Retour</button>
            <button type="submit" class="btn btn-primary">Créer mon élevage ${icon('arrowUpRight', 16)}</button>
          </div>
        </form>
      </section>
    </div>`;
  } else {
    dialog.innerHTML = `<div class="onboarding-shell">
      ${onboardingVisual()}
      <section class="onboarding-body">
        <p class="onboarding-eyebrow">Bienvenue</p>
        <h2 id="onboardingTitle">Comment souhaitez-vous commencer ?</h2>
        <p class="lead">Vous pouvez découvrir l’application avec une ferme fictive déjà remplie, ou créer directement votre élevage réel.</p>
        <div class="onboarding-options">
          <button type="button" class="choice-card is-primary" data-action="onboarding-create">
            <span class="choice-icon">${icon('rabbit', 20)}</span>
            <span class="choice-copy"><strong>Créer mon élevage</strong><span>Je pars de zéro et je saisis mes propres animaux, clapiers et aliments.</span></span>
          </button>
          <button type="button" class="choice-card" data-action="onboarding-demo">
            <span class="choice-icon">${icon('sparkles', 20)}</span>
            <span class="choice-copy"><strong>Découvrir avec la démonstration</strong><span>Une ferme fictive avec 26 animaux, des portées, des stocks et des transactions pour explorer l’application.</span></span>
          </button>
        </div>
        <p class="onboarding-privacy">Vous pourrez sauvegarder ou effacer ces données à tout moment depuis les paramètres. Votre clé API, si vous en ajoutez une plus tard, reste sur cet appareil.</p>
        ${onboardingCanCancel ? `<button type="button" class="onboarding-back" style="margin-top:16px;margin-bottom:0;" data-action="onboarding-close">Fermer sans changer</button>` : ''}
      </section>
    </div>`;
  }
  if (!dialog.open) dialog.showModal();
}

function openOnboarding({ step = 'choice', canCancel = false } = {}) {
  onboardingStep = step;
  onboardingCanCancel = canCancel;
  if (!onboardingDraft) onboardingDraft = createBlankState();
  renderOnboarding();
}

function showOnboarding(step = 'choice', { canCancel = false } = {}) {
  onboardingDraft = createBlankState();
  openOnboarding({ step, canCancel });
}

function completeOnboardingDemo() {
  state = loadDemoState();
  onboardingDraft = null;
  onboardingCanCancel = false;
  resetAssistantConversation();
  const dialog = byId('onboardingDialog');
  if (dialog?.open) dialog.close();
  if (location.hash !== '#/dashboard') {
    location.hash = '#/dashboard';
  } else {
    renderAll();
  }
  toast('Bienvenue ! Vous explorez une ferme de démonstration.', 'success');
}

function completeOnboardingFarm(form) {
  clearFormError(form);
  const data = modalFormData(form);
  const name = String(data.name || '').trim();
  if (!name) {
    showFormError(form, 'Donnez un nom à votre élevage.');
    form.querySelector('#onboardingName')?.focus();
    return;
  }
  const newState = createBlankState();
  newState.meta.onboarded = true;
  newState.meta.demo = false;
  newState.farm = {
    ...newState.farm,
    name,
    country: data.country || 'Côte d’Ivoire',
    location: String(data.location || '').trim(),
    manager: String(data.manager || '').trim(),
    startDate: today(),
  };
  // Conserver les préférences d'assistant déjà configurées sur cet appareil.
  if (state?.settings) {
    newState.settings = JSON.parse(JSON.stringify(state.settings));
  }
  state = newState;
  saveState(state);
  onboardingDraft = null;
  onboardingCanCancel = false;
  resetAssistantConversation();
  const dialog = byId('onboardingDialog');
  if (dialog?.open) dialog.close();
  if (location.hash !== '#/dashboard') location.hash = '#/dashboard';
  else renderAll();
  toast('Votre élevage est prêt. Ajoutez votre premier animal quand vous voulez.', 'success');
}

async function leaveDemoToCreateFarm() {
  const confirmed = await askConfirm({
    title: 'Créer votre propre élevage ?',
    message: 'Les données de démonstration seront remplacées lorsque vous validerez le formulaire. Vous pouvez revenir en arrière sans rien perdre.',
    confirmLabel: 'Continuer',
    cancelLabel: 'Rester en démo',
    tone: 'primary',
    iconName: 'rabbit',
  });
  if (!confirmed) return;
  onboardingDraft = createBlankState();
  openOnboarding({ step: 'create', canCancel: true });
}

/* -------------------------------------------------------------------------- */
/*                          INSTALLATION ET HORS LIGNE                       */
/* -------------------------------------------------------------------------- */

function installHelpBody() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  let steps;
  if (isIOS) {
    steps = `<ol><li>Ouvrez CuniGest dans <strong>Safari</strong>.</li><li>Touchez le bouton <strong>Partager</strong> (la flèche vers le haut).</li><li>Choisissez <strong>Sur l’écran d’accueil</strong>, puis <strong>Ajouter</strong>.</li></ol>`;
  } else if (isAndroid) {
    steps = `<ol><li>Ouvrez le menu <strong>⋮</strong> du navigateur.</li><li>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li><li>Confirmez l’installation.</li></ol>`;
  } else {
    steps = `<ol><li>Dans Chrome ou Edge, cliquez sur l’icône d’installation dans la barre d’adresse.</li><li>Ou ouvrez le menu <strong>⋮</strong> puis <strong>Installer CuniGest</strong>.</li></ol>`;
  }
  return `<div class="form-note">${icon('install', 18)}<span>CuniGest s’installe comme une application et continue de fonctionner sans connexion pour la consultation.</span></div>
    ${steps}
    <p class="detail-note">L’installation nécessite d’ouvrir l’application via <strong>http://127.0.0.1</strong>, <strong>http://localhost</strong> ou une adresse <strong>HTTPS</strong>. Une fois installée, la dictée vocale peut nécessiter Internet selon votre navigateur ; l’expert local et la synthèse vocale fonctionnent sur l’appareil.</p>`;
}

async function installApp() {
  if (isStandalone()) {
    toast('CuniGest est déjà installée sur cet appareil.', 'info');
    return;
  }
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice?.outcome === 'accepted') {
        toast('Installation lancée. Retrouvez CuniGest sur votre écran d’accueil.', 'success');
      } else {
        toast('Installation reportée. Vous pourrez la refaire depuis le menu du navigateur.', 'info');
      }
    } catch {
      deferredInstallPrompt = null;
      openInfoModal({ title: 'Installer CuniGest', kicker: 'Application', body: installHelpBody(), subtitle: 'Voici comment ajouter CuniGest à votre appareil.' });
    }
    return;
  }
  openInfoModal({
    title: 'Installer CuniGest',
    kicker: 'Application',
    subtitle: 'Profitez de CuniGest comme une application, avec ou sans connexion.',
    body: installHelpBody(),
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      if (registration.waiting) {
        toast('Une nouvelle version de CuniGest est disponible. Rechargez la page pour en profiter.', 'info');
      }
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            toast('Une nouvelle version de CuniGest est disponible. Rechargez la page pour en profiter.', 'info');
          }
        });
      });
    } catch (error) {
      console.warn('Service worker non enregistré :', error);
    }
  });
}

/* -------------------------------------------------------------------------- */
/*                                 ASSISTANT                                  */
/* -------------------------------------------------------------------------- */

function resetAssistantConversation() {
  ui.assistantMessages = [];
  ui.assistantDraft = '';
  ui.assistantPending = false;
  ui.listening = false;
  stopSpeaking();
  stopListening();
}

function ensureAssistantWelcome() {
  if (ui.assistantMessages.length > 0) return;
  const firstName = String(state.farm.manager || '').trim().split(' ')[0];
  const greeting = firstName ? `Bonjour ${firstName} !` : 'Bonjour !';
  ui.assistantMessages.push({
    role: 'assistant',
    text: `${greeting} Je suis votre expert cunicole. Posez-moi une question sur votre élevage, demandez-moi un point sur vos animaux, vos stocks ou vos finances, ou interrogez-moi sur une pratique d’élevage.`,
    source: 'expert',
    welcome: true,
    at: Date.now(),
  });
}

function assistantSourceLabel(message) {
  if (message.kind === 'error') return '';
  if (message.source === 'ia') {
    const provider = AI_PROVIDER_DEFAULTS[state.settings.ai.provider]?.label || 'IA';
    return `${provider} · IA`;
  }
  return 'Expert local';
}

function scrollAssistantToBottom() {
  const chat = byId('assistantChat');
  if (chat) chat.scrollTop = chat.scrollHeight;
}

function renderAssistant() {
  const dialog = byId('assistantDialog');
  if (!dialog) return;
  const userMessages = ui.assistantMessages.filter((message) => message.role === 'user').length;
  const showSuggestions = userMessages === 0 && !ui.assistantPending;
  const pending = ui.assistantPending;
  const listening = ui.listening;
  const aiReady = aiEnabled();
  const mode = ui.assistantMode === 'ia' && aiReady ? 'ia' : 'expert';
  const providerLabel = AI_PROVIDER_DEFAULTS[state.settings.ai.provider]?.label || 'IA';
  const subtitle = mode === 'ia'
    ? `IA connectée · ${providerLabel}${state.settings.ai.model ? ` · ${state.settings.ai.model}` : ''}`
    : 'Expert cunicole · fonctionne hors ligne';

  const messagesHtml = ui.assistantMessages.map((message) => {
    const isUser = message.role === 'user';
    const isError = message.kind === 'error';
    const avatar = isUser
      ? `<span class="chat-avatar">${esc((String(state.farm.manager || 'Vous').trim().charAt(0) || 'V').toUpperCase())}</span>`
      : `<span class="chat-avatar">${icon(isError ? 'info' : message.source === 'ia' ? 'sparkles' : 'rabbit', 15)}</span>`;
    const source = !isUser ? assistantSourceLabel(message) : '';
    const sourceHtml = source
      ? `<div class="msg-source${message.source === 'ia' ? ' is-ia' : ''}">${esc(source)}</div>`
      : '';
    return `<div class="chat-msg${isUser ? ' user' : ''}${isError ? ' is-error' : ''}">
      ${avatar}
      <div class="chat-bubble${isError ? ' is-error' : ''}">${esc(message.text)}${sourceHtml}</div>
    </div>`;
  }).join('');

  const typingHtml = pending
    ? `<div class="chat-msg" aria-live="polite">
        <span class="chat-avatar">${icon('rabbit', 15)}</span>
        <div class="chat-bubble typing-bubble"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
      </div>`
    : '';

  const suggestionsHtml = showSuggestions
    ? `<div class="assistant-suggestions">
        <span class="suggestion-title">Questions pour démarrer</span>
        <div class="suggestion-chips">
          ${SUGGESTED_QUESTIONS.map((question) => `<button type="button" class="suggestion" data-action="assistant-suggest" data-question="${attr(question)}">${esc(question)}</button>`).join('')}
        </div>
      </div>`
    : '';

  const listeningHtml = listening
    ? `<div class="assistant-listening-note"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span> Je vous écoute…</div>`
    : '';

  dialog.innerHTML = `<div class="assistant-shell">
    <header class="assistant-head">
      <div class="assistant-head-top">
        <div class="assistant-identity">
          <span class="assistant-avatar">${icon('sparkles', 19)}</span>
          <div class="assistant-title-wrap">
            <h2 class="assistant-title" id="assistantTitle">Assistant CuniGest</h2>
            <p class="assistant-subtitle">${esc(subtitle)}</p>
          </div>
        </div>
        <div class="assistant-head-actions">
          <button type="button" class="icon-btn" data-action="assistant-toggle-voice" aria-label="${ui.assistantVoice ? 'Couper la lecture vocale' : 'Activer la lecture vocale'}" title="${ui.assistantVoice ? 'Couper la lecture vocale' : 'Lire les réponses à voix haute'}">${icon(ui.assistantVoice ? 'volume' : 'volumeOff', 17)}</button>
          <button type="button" class="icon-btn" data-action="close-assistant" aria-label="Fermer l’assistant">${icon('x', 18)}</button>
        </div>
      </div>
      <div class="assistant-modes" role="group" aria-label="Mode de réponse">
        <button type="button" class="assistant-mode${mode === 'expert' ? ' active' : ''}" data-action="assistant-mode" data-mode="expert" aria-pressed="${mode === 'expert'}">${icon('rabbit', 13)} Expert local</button>
        <button type="button" class="assistant-mode${mode === 'ia' ? ' active' : ''}" data-action="assistant-mode" data-mode="ia" aria-pressed="${mode === 'ia'}" ${aiReady ? '' : 'disabled title="Activez l’IA dans Paramètres pour l’utiliser"'}>${icon('sparkles', 13)} IA${pending ? '…' : ''}</button>
      </div>
    </header>
    <div class="assistant-chat" id="assistantChat" aria-live="polite">
      ${messagesHtml}
      ${typingHtml}
      ${suggestionsHtml}
    </div>
    <footer class="assistant-footer">
      <form class="assistant-form" id="assistantForm" autocomplete="off">
        <label class="sr-only" for="assistantInput">Votre question</label>
        <input id="assistantInput" class="assistant-input" name="question" type="text" placeholder="${listening ? 'Parlez maintenant…' : 'Écrivez ou dictez votre question…'}" value="${attr(ui.assistantDraft)}" ${pending ? 'disabled' : ''} autocomplete="off" />
        <button type="button" class="assistant-mic${listening ? ' is-listening' : ''}" data-action="assistant-mic" aria-label="${listening ? 'Arrêter la dictée' : 'Dicter votre question'}" title="${listening ? 'Arrêter la dictée' : 'Dicter'}" ${pending || !isSpeechRecognitionSupported() ? 'disabled' : ''}>${icon(listening ? 'micOff' : 'mic', 20)}</button>
        <button type="submit" class="assistant-send" aria-label="Envoyer la question" title="Envoyer" ${pending ? 'disabled' : ''}>${icon('send', 18)}</button>
      </form>
      ${listeningHtml}
      <p class="assistant-footnote">Réponses indicatives — en cas de doute ou d’urgence, consultez un vétérinaire.</p>
    </footer>
  </div>`;
}

function openAssistant() {
  if (!state.meta.onboarded) return;
  if (ui.assistantMode === 'ia' && !aiEnabled()) ui.assistantMode = 'expert';
  ui.assistantVoice = state.settings.voiceEnabled !== false;
  ensureAssistantWelcome();
  if (!isSpeechRecognitionSupported()) {
    ui.listening = false;
  }
  renderAssistant();
  const dialog = byId('assistantDialog');
  if (dialog && !dialog.open) dialog.showModal();
  window.setTimeout(scrollAssistantToBottom, 40);
}

function closeAssistantDialog() {
  const dialog = byId('assistantDialog');
  stopSpeaking();
  stopListening();
  ui.listening = false;
  if (dialog?.open) dialog.close();
}

function speakAssistantAnswer(text) {
  if (!ui.assistantVoice || !isSpeechSynthesisSupported()) return;
  if (!byId('assistantDialog')?.open) return;
  speak(text, {
    rate: Number(state.settings.voiceRate) || 1,
  });
}

function assistantHistory() {
  return ui.assistantMessages
    .filter((message) => !message.welcome && message.kind !== 'error' && (message.role === 'user' || message.role === 'assistant'))
    .slice(-8)
    .map((message) => ({ role: message.role, content: message.text }));
}

async function sendAssistantMessage(rawText) {
  const question = String(rawText ?? '').trim();
  if (!question || ui.assistantPending) return;
  ui.listening = false;
  ui.assistantDraft = '';
  const history = assistantHistory();
  ui.assistantMessages.push({ role: 'user', text: question, at: Date.now() });
  const aiMode = ui.assistantMode === 'ia' && aiEnabled();

  if (aiMode) {
    ui.assistantPending = true;
    renderAssistant();
    window.setTimeout(scrollAssistantToBottom, 20);
    try {
      const result = await askAI({
        question,
        systemPrompt: `${AI_SYSTEM_PROMPT}\n${buildFarmContext(state)}`,
        history,
        settings: state.settings,
      });
      ui.assistantPending = false;
      ui.assistantMessages.push({
        role: 'assistant',
        text: result.answer,
        source: 'ia',
        at: Date.now(),
      });
      renderAssistant();
      window.setTimeout(scrollAssistantToBottom, 20);
      speakAssistantAnswer(result.answer);
    } catch (error) {
      ui.assistantPending = false;
      const errorMessage = String(error?.message || 'L’IA n’a pas pu répondre.');
      const fallbackAnswer = answerExpert(question, state);
      ui.assistantMessages.push({
        role: 'assistant',
        text: `L’IA est indisponible : ${errorMessage}`,
        source: 'system',
        kind: 'error',
        at: Date.now(),
      });
      ui.assistantMessages.push({
        role: 'assistant',
        text: fallbackAnswer,
        source: 'expert',
        at: Date.now(),
        fallback: true,
      });
      renderAssistant();
      window.setTimeout(scrollAssistantToBottom, 20);
      speakAssistantAnswer(fallbackAnswer);
    }
  } else {
    const answer = answerExpert(question, state);
    ui.assistantMessages.push({
      role: 'assistant',
      text: answer,
      source: 'expert',
      at: Date.now(),
    });
    renderAssistant();
    window.setTimeout(scrollAssistantToBottom, 20);
    speakAssistantAnswer(answer);
  }
}

function handleAssistantMic() {
  if (!isSpeechRecognitionSupported()) {
    toast('La dictée vocale n’est pas disponible dans ce navigateur. Utilisez Chrome ou Edge, ou écrivez votre question.', 'info');
    return;
  }
  if (ui.listening) {
    stopListening();
    ui.listening = false;
    renderAssistant();
    window.setTimeout(scrollAssistantToBottom, 20);
    return;
  }
  if (ui.assistantPending) return;
  stopSpeaking();
  ui.assistantDraft = '';
  ui.listening = true;
  renderAssistant();
  window.setTimeout(scrollAssistantToBottom, 20);
  startListening({
    onStart: () => {
      if (!ui.listening) return;
    },
    onInterim: (text) => {
      ui.assistantDraft = text;
      const input = byId('assistantInput');
      if (input) input.value = text;
    },
    onFinal: (text) => {
      ui.listening = false;
      ui.assistantDraft = text;
      renderAssistant();
      window.setTimeout(scrollAssistantToBottom, 20);
      sendAssistantMessage(text);
    },
    onError: (code) => {
      ui.listening = false;
      const message = recognitionErrorMessage(code);
      if (message) toast(message, 'error');
      renderAssistant();
      window.setTimeout(scrollAssistantToBottom, 20);
    },
    onEnd: () => {
      if (ui.listening) {
        ui.listening = false;
        renderAssistant();
        window.setTimeout(scrollAssistantToBottom, 20);
      }
    },
  });
}

function toggleAssistantVoice() {
  ui.assistantVoice = !ui.assistantVoice;
  if (!ui.assistantVoice) stopSpeaking();
  renderAssistant();
  window.setTimeout(scrollAssistantToBottom, 20);
}

/* -------------------------------------------------------------------------- */
/*                                  FIN DU SOCLE                              */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*                          COMPOSANTS D'AFFICHAGE                            */
/* -------------------------------------------------------------------------- */

function lastWeightOf(animalId) {
  const weights = getAnimalWeights(state, animalId);
  return weights.length ? weights[weights.length - 1] : null;
}

function activeHealthForAnimal(animalId) {
  const now = today();
  return getAnimalHealth(state, animalId).filter(
    (event) => event.status === 'en_cours' || (event.withdrawalEnd && event.withdrawalEnd >= now),
  );
}

function unweanedLitterForDoe(doeId) {
  return getAnimalLitters(state, doeId).find((litter) => !litter.weaningDate) || null;
}

function cageName(cageId) {
  return state.cages.find((cage) => cage.id === cageId)?.name || 'Non attribué';
}

function animalFlags(animal) {
  if (animal.status !== 'actif') return [];
  const flags = [];
  const health = activeHealthForAnimal(animal.id);
  if (health.length > 0) {
    const event = health[0];
    if (event.status === 'en_cours') {
      flags.push({ className: 'is-danger', icon: 'health', text: 'Traitement en cours' });
    } else if (event.withdrawalEnd && event.withdrawalEnd >= today()) {
      flags.push({ className: 'is-danger', icon: 'clock', text: 'Délai d’attente en cours' });
    }
  }
  if (animal.sex === 'F') {
    const mating = findActiveMating(state, animal.id);
    if (mating) {
      const days = daysBetween(today(), mating.expectedKindlingDate);
      if (mating.status === 'gestante') {
        const label = days < 0 ? 'Mise bas en retard' : `Gestante · ${shortDate(mating.expectedKindlingDate)}`;
        flags.push({ className: days < 0 ? 'is-danger' : 'is-warning', icon: 'calendar', text: label });
      } else {
        flags.push({ className: 'is-warning', icon: 'reproduction', text: 'Saillie à confirmer' });
      }
    } else {
      const litter = unweanedLitterForDoe(animal.id);
      if (litter) {
        flags.push({ className: 'is-warning', icon: 'rabbit', text: `Portée ${litter.code} non sevrée` });
      }
    }
  }
  return flags.slice(0, 2);
}

function sortAnimalsForList(animals) {
  const order = { actif: 0, vendu: 1, mort: 2, abattu: 3, reforme: 4 };
  return [...animals].sort((a, b) => {
    const statusOrder = (order[a.status] ?? 9) - (order[b.status] ?? 9);
    if (statusOrder !== 0) return statusOrder;
    return String(a.code).localeCompare(String(b.code), 'fr', { numeric: true });
  });
}

function renderAnimalCard(animal) {
  const weight = lastWeightOf(animal.id);
  const flags = animalFlags(animal);
  const title = animal.name || animal.code;
  const subtitle = animal.name ? animal.code : 'Sans nom';
  const breed = animal.breed || 'Race non renseignée';
  const flagsHtml = flags
    .map((flag) => `<div class="animal-flag ${flag.className}">${icon(flag.icon, 14)}<span>${esc(flag.text)}</span></div>`)
    .join('');
  return `<a class="animal-card${animal.status === 'actif' ? '' : ' is-inactive'}" href="#/animal/${encodeURIComponent(animal.id)}">
    <div class="animal-top">
      ${animalAvatar(animal)}
      <div class="animal-identity">
        <h3 class="animal-name">${esc(title)}</h3>
        <div class="animal-code">${esc(subtitle)}</div>
      </div>
    </div>
    <div class="animal-pills">
      ${categoryPill(animal.category)}
      ${statusPill(animal.status)}
    </div>
    <div class="animal-meta">
      <div class="animal-meta-item"><span>Sexe</span><strong>${esc(SEX_LABELS[animal.sex] || 'À déterminer')}</strong></div>
      <div class="animal-meta-item"><span>Âge</span><strong>${esc(ageLabel(animal.birthDate))}</strong></div>
      <div class="animal-meta-item"><span>Clapier</span><strong>${esc(cageName(animal.cageId))}</strong></div>
      <div class="animal-meta-item"><span>Race</span><strong>${esc(breed)}</strong></div>
    </div>
    ${flagsHtml ? `<div class="animal-pills">${flagsHtml}</div>` : ''}
    <div class="animal-card-foot">
      <span class="animal-weight">${weight ? `Dernier poids : ${formatNumber(weight.weightKg, 2)} kg` : 'Poids non renseigné'}</span>
      <span>Voir la fiche ${icon('chevronRight', 14)}</span>
    </div>
  </a>`;
}

function niceCeiling(value) {
  if (!(value > 0)) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  let nice;
  if (normalized <= 1) nice = 1;
  else if (normalized <= 2) nice = 2;
  else if (normalized <= 5) nice = 5;
  else nice = 10;
  return nice * magnitude;
}

function renderFinanceChart(months) {
  const maxRaw = Math.max(0, ...months.flatMap((month) => [month.revenue, month.expense]));
  if (maxRaw <= 0) {
    return `<div class="chart-empty">
      <span class="empty-icon">${icon('chart', 24)}</span>
      <strong>Aucune donnée financière</strong>
      <span>Enregistrez vos revenus et dépenses pour voir évoluer votre résultat.</span>
    </div>`;
  }
  const max = niceCeiling(maxRaw);
  const width = 640;
  const height = 236;
  const left = 46;
  const right = 12;
  const top = 18;
  const bottom = 36;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const band = plotW / months.length;
  const barW = Math.min(18, Math.max(8, band * 0.22));
  const gridCount = 4;
  let grid = '';
  for (let i = 0; i <= gridCount; i += 1) {
    const value = max - (max / gridCount) * i;
    const y = top + (plotH * i) / gridCount;
    grid += `<line class="axis-line" x1="${left}" y1="${y.toFixed(1)}" x2="${width - right}" y2="${y.toFixed(1)}"/>`;
    grid += `<text x="${left - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end">${esc(compactMoney(value))}</text>`;
  }

  const bars = months.map((month, index) => {
    const center = left + band * index + band / 2;
    const revenueHeight = month.revenue > 0 ? Math.max(2, (month.revenue / max) * plotH) : 0;
    const expenseHeight = month.expense > 0 ? Math.max(2, (month.expense / max) * plotH) : 0;
    const revenueY = top + plotH - revenueHeight;
    const expenseY = top + plotH - expenseHeight;
    const revenueBar = month.revenue > 0
      ? `<rect class="bar-revenue" x="${(center - barW - 2).toFixed(1)}" y="${revenueY.toFixed(1)}" width="${barW.toFixed(1)}" height="${revenueHeight.toFixed(1)}" rx="4"><title>${esc(month.label)} — revenus : ${esc(money(month.revenue))}</title></rect>`
      : '';
    const expenseBar = month.expense > 0
      ? `<rect class="bar-expense" x="${(center + 2).toFixed(1)}" y="${expenseY.toFixed(1)}" width="${barW.toFixed(1)}" height="${expenseHeight.toFixed(1)}" rx="4"><title>${esc(month.label)} — dépenses : ${esc(money(month.expense))}</title></rect>`
      : '';
    return `<g>${revenueBar}${expenseBar}<text x="${center.toFixed(1)}" y="${height - 12}" text-anchor="middle">${esc(month.label)}</text></g>`;
  }).join('');

  return `<svg class="finance-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Revenus et dépenses des derniers mois">
    ${grid}
    <line class="axis-line" x1="${left}" y1="${top + plotH}" x2="${width - right}" y2="${top + plotH}"/>
    ${bars}
  </svg>`;
}

function compositionRows() {
  const h = herdSummary(state);
  const definitions = [
    { key: 'reproductrice', label: 'Reproductrices', color: '#1f6b4f' },
    { key: 'reproducteur', label: 'Reproducteurs', color: '#3e6f88' },
    { key: 'jeune', label: 'Jeunes', color: '#d9a441' },
    { key: 'engraissement', label: 'Engraissement', color: '#d17b46' },
    { key: 'compagnie', label: 'Compagnie', color: '#755b8e' },
  ];
  return definitions
    .map((definition) => {
      const count = h.byCategory[definition.key] || 0;
      return {
        ...definition,
        count,
        pct: h.total > 0 ? (count / h.total) * 100 : 0,
      };
    })
    .filter((row) => row.count > 0);
}

function renderComposition() {
  const h = herdSummary(state);
  const rows = compositionRows();
  if (rows.length === 0) {
    return `<div class="chart-empty">
      <span class="empty-icon">${icon('rabbit', 24)}</span>
      <strong>Aucun animal actif</strong>
      <span>Ajoutez vos premiers lapins pour voir la composition de votre cheptel.</span>
    </div>`;
  }
  let cursor = 0;
  const stops = rows.map((row) => {
    const start = cursor;
    cursor += row.pct;
    return `${row.color} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
  });
  const legend = rows
    .map((row) => `<div class="donut-row">
      <span class="legend-dot" style="background:${row.color}"></span>
      <span class="donut-row-label">${esc(row.label)}</span>
      <span class="donut-row-value"><strong>${row.count}</strong> · ${Math.round(row.pct)} %</span>
    </div>`)
    .join('');
  return `<div class="donut-layout">
    <div class="donut" style="background: conic-gradient(from -90deg, ${stops.join(', ')})" role="img" aria-label="Répartition du cheptel par catégorie">
      <div class="donut-center"><strong>${h.total}</strong><span>animaux</span></div>
    </div>
    <div class="donut-legend">${legend}</div>
  </div>`;
}

function renderCategoryBars(groups, labels, tone = '') {
  if (!groups || groups.length === 0) {
    return '<p class="detail-note">Aucune donnée sur cette période.</p>';
  }
  const max = Math.max(...groups.map((group) => group.amount), 1);
  return `<div class="mini-bar-list">${groups
    .map((group) => {
      const label = labels[group.category] || group.category;
      const width = Math.max(2, Math.round((group.amount / max) * 100));
      return `<div class="bar-row">
        <div class="bar-row-top"><span class="bar-row-label">${esc(label)}</span><span class="bar-row-value">${esc(money(group.amount))}</span></div>
        <div class="bar-track"><div class="bar-fill${tone ? ` ${tone}` : ''}" style="width:${width}%"></div></div>
      </div>`;
    })
    .join('')}</div>`;
}

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bonjour';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

/* -------------------------------------------------------------------------- */
/*                              TABLEAU DE BORD                               */
/* -------------------------------------------------------------------------- */

function renderDashboard() {
  const h = herdSummary(state);
  const monthRange = periodRange('ce-mois');
  const fin = financeSummary(state, monthRange.from, monthRange.to);
  const cash = cashBalance(state);
  const alertList = alerts(state);
  const months = financeByMonth(state, 6);
  const activity = recentActivity(state, 6);
  const firstName = String(state.farm.manager || '').trim().split(' ')[0];
  const greeting = greetingForNow();
  const title = `${greeting}${firstName ? `, ${firstName}` : ''}`;
  const location = state.farm.location ? `, ${state.farm.location}` : '';
  const subtitle = `Voici l’essentiel de ${esc(state.farm.name || 'votre élevage')}${esc(location)}, le ${esc(mediumDate(today()))}.`;
  const installButton = isStandalone()
    ? ''
    : `<button type="button" class="btn btn-secondary" data-action="install-app">${icon('install', 16)} Installer l’app</button>`;
  const actions = `${installButton}<button type="button" class="btn btn-primary" data-action="open-assistant">${icon('mic', 16)} Parler à l’expert</button>`;

  const dueText = h.dueWeek.length > 0
    ? `${esc((h.dueWeek[0].doe?.name || h.dueWeek[0].doe?.code || 'Une femelle'))} · ${esc(relativeDays(h.dueWeek[0].expectedKindlingDate))}`
    : h.pending.length > 0
      ? `${plural(h.pending.length, 'saillie à confirmer', 'saillies à confirmer')}`
      : 'Aucune mise bas imminente';

  const demoBanner = state.meta.demo
    ? `<div class="demo-banner">
        <span class="demo-banner-icon">${icon('sparkles', 17)}</span>
        <div class="demo-banner-copy">
          <strong>Vous explorez une ferme de démonstration</strong>
          <span>Les animaux, les stocks et les finances sont fictifs. Essayez librement, puis créez votre propre élevage.</span>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="start-new-farm">Démarrer mon élevage</button>
      </div>`
    : '';

  const emptyBanner = h.total === 0
    ? `<div class="banner-note">${icon('rabbit', 18)}<span><strong>Votre élevage est encore vide.</strong> Commencez par ajouter un animal, un clapier et un aliment pour profiter du suivi complet et de l’assistant.</span></div>`
    : '';

  const kpis = `<div class="kpi-grid">
    <article class="kpi-card is-green">
      <div class="kpi-top"><p class="kpi-label">Animaux actifs</p><span class="kpi-icon">${icon('rabbit', 19)}</span></div>
      <div class="kpi-value">${h.total}</div>
      <p class="kpi-note"><strong>${h.byCategory.reproductrice || 0} reproductrices</strong> · ${h.byCategory.reproducteur || 0} reproducteurs · ${h.bySex['?']} sexes à déterminer</p>
    </article>
    <article class="kpi-card is-gold">
      <div class="kpi-top"><p class="kpi-label">Gestations en cours</p><span class="kpi-icon">${icon('reproduction', 19)}</span></div>
      <div class="kpi-value">${h.gestating.length}</div>
      <p class="kpi-note"><strong>${esc(dueText)}</strong></p>
    </article>
    <article class="kpi-card is-blue">
      <div class="kpi-top"><p class="kpi-label">Revenus du mois</p><span class="kpi-icon">${icon('wallet', 19)}</span></div>
      <div class="kpi-value is-money">${esc(money(fin.revenue))}</div>
      <p class="kpi-note">Dépenses : <strong>${esc(money(fin.expense))}</strong></p>
    </article>
    <article class="kpi-card is-accent">
      <div class="kpi-top"><p class="kpi-label">Résultat du mois</p><span class="kpi-icon">${icon('chart', 19)}</span></div>
      <div class="kpi-value is-money ${fin.net >= 0 ? 'is-positive' : 'is-negative'}">${esc(money(fin.net, true))}</div>
      <p class="kpi-note">Marge <strong>${esc(formatPercent(fin.margin, 1))}</strong> · Trésorerie ${esc(money(cash))}</p>
    </article>
  </div>`;

  const alertHtml = alertList.length > 0
    ? `<div class="alert-list">${alertList
        .slice(0, 6)
        .map((alert) => `<a class="alert-item is-${attr(alert.level)}" href="${attr(alert.href)}">
          <span class="alert-icon">${icon(alert.icon || 'info', 17)}</span>
          <div class="alert-copy"><div class="alert-title">${esc(alert.title)}</div><div class="alert-text">${esc(alert.text)}</div></div>
          <span class="alert-arrow">${icon('chevronRight', 16)}</span>
        </a>`)
        .join('')}</div>
       ${alertList.length > 6 ? `<p class="detail-note">Et ${plural(alertList.length - 6, 'autre point d’attention', 'autres points d’attention')} dans l’application.</p>` : ''}`
    : `<div class="empty-state compact">
        <span class="empty-icon">${icon('check', 22)}</span>
        <h3>Tout est à jour</h3>
        <p>Aucune alerte en cours. Les mises bas, les sevrages et les stocks sont sous contrôle.</p>
      </div>`;

  const activityHtml = activity.length > 0
    ? `<div class="activity-list">${activity
        .map((event) => {
          const isTx = event.kind === 'income' || event.kind === 'expense';
          const signedAmount = event.kind === 'expense' ? -event.amount : event.amount;
          return `<div class="activity-row">
            <span class="activity-icon ${event.kind}">${icon(event.icon || 'info', 16)}</span>
            <div class="activity-copy"><div class="activity-title">${esc(event.title)}</div><div class="activity-label">${esc(event.label)}</div></div>
            <div class="activity-side">
              ${isTx ? `<div class="activity-amount ${event.kind === 'income' ? 'positive' : 'negative'}">${esc(money(signedAmount, true))}</div>` : ''}
              <div class="activity-date">${esc(shortDate(event.date))}</div>
            </div>
          </div>`;
        })
        .join('')}</div>`
    : `<p class="detail-note">Aucune activité enregistrée pour le moment.</p>`;

  return `${pageHead({
    kicker: `Tableau de bord · ${mediumDate(today())}`,
    title,
    subtitle,
    actions,
  })}
  ${demoBanner}
  ${emptyBanner}
  ${kpis}
  <div class="grid-2">
    <section class="card chart-card">
      <div class="card-header">
        <div class="card-header-copy">
          <p class="card-eyebrow">Finances</p>
          <h2 class="card-title">Évolution financière</h2>
          <p class="card-sub">Revenus et dépenses des 6 derniers mois.</p>
        </div>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot"></span>Revenus</span>
          <span class="legend-item"><span class="legend-dot expense"></span>Dépenses</span>
        </div>
      </div>
      ${renderFinanceChart(months)}
    </section>
    <section class="card">
      <div class="card-header">
        <div class="card-header-copy">
          <p class="card-eyebrow">Troupeau</p>
          <h2 class="card-title">Composition du cheptel</h2>
          <p class="card-sub">${plural(h.total, 'animal actif', 'animaux actifs')} aujourd’hui.</p>
        </div>
      </div>
      ${renderComposition()}
    </section>
  </div>
  <div class="grid-2 section-gap">
    <section class="card">
      <div class="card-header">
        <div class="card-header-copy">
          <p class="card-eyebrow">Priorités</p>
          <h2 class="card-title">À faire aujourd’hui</h2>
          <p class="card-sub">Les points qui méritent votre attention.</p>
        </div>
        <span class="pill ${alertList.length > 0 ? 'pill-amber' : 'pill-green'}">${alertList.length > 0 ? `${alertList.length} alerte${alertList.length > 1 ? 's' : ''}` : 'À jour'}</span>
      </div>
      ${alertHtml}
    </section>
    <div class="stack">
      <section class="card">
        <div class="card-header">
          <div class="card-header-copy">
            <p class="card-eyebrow">Saisie rapide</p>
            <h2 class="card-title">Actions rapides</h2>
          </div>
        </div>
        <div class="quick-grid">
          <button type="button" class="quick-action is-green" data-action="add-animal"><span class="quick-icon">${icon('rabbit', 17)}</span>Ajouter un animal</button>
          <button type="button" class="quick-action is-info" data-action="add-mating"><span class="quick-icon">${icon('reproduction', 17)}</span>Enregistrer une saillie</button>
          <button type="button" class="quick-action is-accent" data-action="add-health"><span class="quick-icon">${icon('health', 17)}</span>Signaler un soin</button>
          <a class="quick-action is-gold" href="#/reproduction"><span class="quick-icon">${icon('calendar', 17)}</span>Préparer une mise bas</a>
          <button type="button" class="quick-action is-green" data-action="add-revenue"><span class="quick-icon">${icon('wallet', 17)}</span>Ajouter un revenu</button>
          <button type="button" class="quick-action is-accent" data-action="add-expense"><span class="quick-icon">${icon('wallet', 17)}</span>Ajouter une dépense</button>
        </div>
      </section>
      <section class="card">
        <div class="card-header">
          <div class="card-header-copy">
            <p class="card-eyebrow">Journal</p>
            <h2 class="card-title">Dernières activités</h2>
          </div>
        </div>
        ${activityHtml}
      </section>
    </div>
  </div>`;
}

/* -------------------------------------------------------------------------- */
/*                                  ANIMAUX                                   */
/* -------------------------------------------------------------------------- */

function renderAnimals() {
  const search = normalizeText(ui.animalSearch);
  const filtered = sortAnimalsForList(
    state.animals.filter((animal) => {
      if (ui.animalCategory && animal.category !== ui.animalCategory) return false;
      if (ui.animalStatus && animal.status !== ui.animalStatus) return false;
      if (ui.animalCage && animal.cageId !== ui.animalCage) return false;
      if (search) {
        const haystack = normalizeText(
          [animal.code, animal.name, animal.breed, cageName(animal.cageId)].filter(Boolean).join(' '),
        );
        if (!haystack.includes(search)) return false;
      }
      return true;
    }),
  );
  const hasFilters = Boolean(ui.animalSearch || ui.animalCategory || ui.animalStatus || ui.animalCage);
  const actions = `
    <a class="btn btn-secondary" href="#/cages">${icon('cage', 16)} Gérer les clapiers</a>
    <button type="button" class="btn btn-primary" data-action="add-animal">${icon('plus', 16)} Ajouter un animal</button>
  `;
  const toolbar = `<div class="toolbar">
    <div class="search-field">
      ${icon('search', 17)}
      <input id="animalSearch" class="input" type="search" placeholder="Rechercher un nom, un matricule, une race…" value="${attr(ui.animalSearch)}" aria-label="Rechercher un animal" />
    </div>
    <select id="animalCategoryFilter" aria-label="Filtrer par catégorie">
      ${optionTags(CATEGORIES, ui.animalCategory, 'Toutes les catégories')}
    </select>
    <select id="animalStatusFilter" aria-label="Filtrer par statut">
      ${optionTags(ANIMAL_STATUSES, ui.animalStatus, 'Tous les statuts')}
    </select>
    <select id="animalCageFilter" aria-label="Filtrer par clapier">
      ${optionTags(state.cages.map((cage) => ({ value: cage.id, label: cage.name })), ui.animalCage, 'Tous les clapiers')}
    </select>
    <span class="filter-count">${filtered.length} sur ${state.animals.length} ${state.animals.length === 1 ? 'animal' : 'animaux'}</span>
  </div>`;

  let content;
  if (state.animals.length === 0) {
    content = `<div class="card">${emptyState({
      iconName: 'rabbit',
      title: 'Ajoutez votre premier animal',
      text: 'Enregistrez vos reproducteurs, vos femelles et les jeunes pour suivre leur croissance, leur santé et leur reproduction.',
      action: `<button type="button" class="btn btn-primary" data-action="add-animal">${icon('plus', 16)} Ajouter un animal</button>`,
    })}</div>`;
  } else if (filtered.length === 0) {
    content = `<div class="card">${emptyState({
      iconName: 'search',
      title: 'Aucun animal ne correspond',
      text: 'Modifiez la recherche ou effacez les filtres pour retrouver votre troupeau.',
      action: `<button type="button" class="btn btn-secondary" data-action="clear-animal-filters">Effacer les filtres</button>`,
    })}</div>`;
  } else {
    content = `<div class="animal-grid">${filtered.map(renderAnimalCard).join('')}</div>`;
  }

  return `${pageHead({
    kicker: 'Élevage',
    title: 'Animaux',
    subtitle: 'Suivez chaque lapin, de sa naissance à sa vente, avec sa généalogie, son poids et son état de santé.',
    actions,
  })}
  ${toolbar}
  ${content}`;
}

/* -------------------------------------------------------------------------- */
/*                           FICHE DÉTAILLÉE ANIMAL                           */
/* -------------------------------------------------------------------------- */

function renderWeightChart(weights) {
  if (weights.length < 2) return '';
  const width = 360;
  const height = 116;
  const left = 34;
  const right = 12;
  const top = 12;
  const bottom = 26;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const values = weights.map((weight) => Number(weight.weightKg) || 0);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const padding = Math.max(0.1, (rawMax - rawMin) * 0.2);
  const min = Math.max(0, rawMin - padding);
  const max = rawMax + padding;
  const range = max - min || 1;
  const points = weights.map((weight, index) => ({
    x: left + (plotW * index) / (weights.length - 1),
    y: top + (1 - ((Number(weight.weightKg) || 0) - min) / range) * plotH,
    weight,
  }));
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1].x.toFixed(1)} ${(top + plotH).toFixed(1)} L${points[0].x.toFixed(1)} ${(top + plotH).toFixed(1)} Z`;
  const dots = points.map((point) => `<circle class="weight-dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="3"><title>${esc(shortDate(point.weight.date))} : ${formatNumber(point.weight.weightKg, 2)} kg</title></circle>`).join('');
  const firstDate = shortDate(weights[0].date);
  const lastDate = shortDate(weights[weights.length - 1].date);
  return `<svg class="weight-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Évolution du poids">
    <path class="weight-area" d="${area}"/>
    <path class="weight-line" d="${line}"/>
    ${dots}
    <text x="${left}" y="${height - 8}" text-anchor="start">${esc(firstDate)}</text>
    <text x="${width - right}" y="${height - 8}" text-anchor="end">${esc(lastDate)}</text>
    <text x="${left - 5}" y="${top + 4}" text-anchor="end">${formatNumber(rawMax, 2)}</text>
    <text x="${left - 5}" y="${top + plotH + 3}" text-anchor="end">${formatNumber(rawMin, 2)}</text>
  </svg>`;
}

function renderAnimalDetail(route) {
  const animal = route.id ? getAnimal(state, route.id) : null;
  if (!animal) {
    return `${pageHead({ kicker: 'Élevage', title: 'Fiche animal' })}
      <div class="card">${emptyState({
        iconName: 'search',
        title: 'Animal introuvable',
        text: 'Cette fiche a peut-être été supprimée ou le lien est incomplet.',
        action: '<a class="btn btn-primary" href="#/animals">Retour aux animaux</a>',
      })}</div>`;
  }

  const weights = getAnimalWeights(state, animal.id);
  const latestWeight = weights.length ? weights[weights.length - 1] : null;
  const health = getAnimalHealth(state, animal.id);
  const litters = getAnimalLitters(state, animal.id);
  const matings = getAnimalMatings(state, animal.id);
  const activeMating = findActiveMating(state, animal.id);
  const transactions = getAnimalTransactions(state, animal.id);
  const mother = animal.motherId ? getAnimal(state, animal.motherId) : null;
  const father = animal.fatherId ? getAnimal(state, animal.fatherId) : null;
  const sourceLitter = animal.litterId ? getLitter(state, animal.litterId) : null;
  const title = animal.name || animal.code;
  const identitySub = [
    animal.name ? animal.code : null,
    SEX_LABELS[animal.sex] || 'Sexe à déterminer',
    ageLabel(animal.birthDate),
    animal.breed || null,
  ].filter(Boolean).join(' · ');

  const actions = [];
  if (animal.status === 'actif') {
    actions.push(`<button type="button" class="btn btn-primary" data-action="sell-animal" data-id="${attr(animal.id)}">${icon('wallet', 16)} Vendre</button>`);
    actions.push(`<button type="button" class="btn btn-secondary" data-action="add-weight" data-id="${attr(animal.id)}">${icon('scale', 16)} Peser</button>`);
    actions.push(`<button type="button" class="btn btn-secondary" data-action="add-health" data-id="${attr(animal.id)}">${icon('health', 16)} Soin</button>`);
  }
  actions.push(`<button type="button" class="btn btn-secondary" data-action="edit-animal" data-id="${attr(animal.id)}">${icon('edit', 16)} Modifier</button>`);
  actions.push(`<button type="button" class="icon-btn danger" data-action="delete-animal" data-id="${attr(animal.id)}" aria-label="Supprimer la fiche" title="Supprimer la fiche">${icon('trash', 17)}</button>`);

  const inactiveBanner = animal.status !== 'actif'
    ? `<div class="banner-note${animal.status === 'mort' ? ' is-danger' : ' is-warning'}">${icon('info', 18)}<span>Cet animal n’est plus actif dans l’élevage${animal.exitDate ? ` depuis le ${esc(mediumDate(animal.exitDate))}` : ''}. Les informations restent consultables pour l’historique${animal.status === 'vendu' && animal.salePrice ? `, dont une vente de ${esc(money(animal.salePrice))}` : ''}.</span></div>`
    : '';

  const infoRowsLeft = [
    ['Matricule', esc(animal.code)],
    ['Sexe', esc(SEX_LABELS[animal.sex] || 'À déterminer')],
    ['Catégorie', categoryPill(animal.category)],
    ['Race', esc(animal.breed || 'Non renseignée')],
    ['Date de naissance', esc(mediumDate(animal.birthDate))],
    ['Âge', esc(ageLabel(animal.birthDate))],
    ['Origine', esc(ORIGIN_LABELS[animal.origin] || animal.origin)],
  ];
  const infoRowsRight = [
    ['Date d’entrée', esc(animal.entryDate ? mediumDate(animal.entryDate) : '—')],
    ['Clapier', esc(cageName(animal.cageId))],
    ['Mère', mother ? inlineLink(mother) : '—'],
    ['Père', father ? inlineLink(father) : '—'],
    ['Portée', sourceLitter ? esc(sourceLitter.code) : '—'],
    ['Prix d’achat', animal.purchasePrice ? esc(money(animal.purchasePrice)) : '—'],
    ['Prix de vente', animal.salePrice ? esc(money(animal.salePrice)) : '—'],
  ];
  const infoList = (rows) => `<dl class="info-list">${rows.map(([label, value]) => `<div class="info-row"><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const infoCard = `<section class="card">
    <div class="section-title-row">
      <div><p class="card-eyebrow">Identité</p><h2 class="card-title">Informations</h2></div>
    </div>
    <div class="info-grid">${infoList(infoRowsLeft)}${infoList(infoRowsRight)}</div>
    ${animal.notes ? `<p class="detail-note"><strong>Notes :</strong> ${esc(animal.notes)}</p>` : ''}
  </section>`;

  const weightCard = `<section class="card">
    <div class="section-title-row">
      <div><p class="card-eyebrow">Suivi</p><h2 class="card-title">Poids et croissance</h2></div>
      <button type="button" class="btn btn-secondary btn-sm" data-action="add-weight" data-id="${attr(animal.id)}">${icon('plus', 14)} Pesée</button>
    </div>
    ${latestWeight
      ? `<div class="weight-summary"><strong>${formatNumber(latestWeight.weightKg, 2)} kg</strong><span>le ${esc(mediumDate(latestWeight.date))}${weights.length > 1 ? ` · ${weights[weights.length - 1].weightKg - weights[0].weightKg >= 0 ? '+' : ''}${formatNumber(weights[weights.length - 1].weightKg - weights[0].weightKg, 2)} kg depuis le ${esc(shortDate(weights[0].date))}` : ''}</span></div>
        ${renderWeightChart(weights.slice(-8))}
        <div class="weight-list">${weights
          .slice()
          .reverse()
          .slice(0, 5)
          .map((weight) => `<div class="weight-row"><span>${esc(mediumDate(weight.date))}</span><strong>${formatNumber(weight.weightKg, 2)} kg</strong></div>`)
          .join('')}</div>`
      : `<p class="detail-note">Aucune pesée enregistrée. Notez régulièrement le poids pour suivre la croissance et repérer les animaux qui stagnent.</p>`}
  </section>`;

  const healthCard = `<section class="card">
    <div class="section-title-row">
      <div><p class="card-eyebrow">Prophylaxie</p><h2 class="card-title">Santé</h2></div>
      ${animal.status === 'actif' ? `<button type="button" class="btn btn-secondary btn-sm" data-action="add-health" data-id="${attr(animal.id)}">${icon('plus', 14)} Soin</button>` : ''}
    </div>
    ${health.length > 0
      ? `<div class="record-list">${health
          .slice(0, 5)
          .map((event) => healthRecordHtml(event, { showAnimal: false, showActions: true }))
          .join('')}</div>`
      : `<p class="detail-note">Aucun suivi santé enregistré pour cet animal.</p>`}
  </section>`;

  const financeCard = `<section class="card">
    <div class="section-title-row">
      <div><p class="card-eyebrow">Valorisation</p><h2 class="card-title">Mouvements financiers</h2></div>
    </div>
    ${transactions.length > 0
      ? `<div class="activity-list">${transactions
          .slice(0, 5)
          .map((transaction) => {
            const isIncome = transaction.type === 'revenu';
            return `<div class="activity-row">
              <span class="activity-icon ${isIncome ? 'income' : 'expense'}">${icon('wallet', 16)}</span>
              <div class="activity-copy"><div class="activity-title">${esc(transaction.label || (isIncome ? 'Recette' : 'Dépense'))}</div><div class="activity-label">${esc(mediumDate(transaction.date))}</div></div>
              <div class="activity-side"><div class="activity-amount ${isIncome ? 'positive' : 'negative'}">${esc(money(isIncome ? transaction.amount : -transaction.amount, true))}</div></div>
            </div>`;
          })
          .join('')}</div>`
      : `<p class="detail-note">Aucune transaction financière n’est liée à cet animal.</p>`}
  </section>`;

  let reproductionContent = '';
  if (animal.sex === 'F') {
    reproductionContent = `
      ${activeMating ? `<div class="record-list">${matingCardHtml(activeMating, { showActions: true })}</div>` : ''}
      ${litters.length > 0
        ? `<div class="record-list" style="margin-top:${activeMating ? '14px' : '0'};">${litters.map((litter) => litterCardHtml(litter, { showDoe: false, showActions: true })).join('')}</div>`
        : `<p class="detail-note">Aucune portée enregistrée pour cette femelle.</p>`}
      ${animal.status === 'actif' && !activeMating && litters.length === 0 ? `<div class="row-gap" style="margin-top:12px;"><button type="button" class="btn btn-secondary btn-sm" data-action="add-mating">${icon('plus', 14)} Nouvelle saillie</button></div>` : ''}
    `;
  } else if (animal.sex === 'M') {
    reproductionContent = matings.length > 0
      ? `<div class="record-list">${matings
          .slice(0, 6)
          .map((mating) => {
            const doe = getAnimal(state, mating.doeId);
            const date = mating.kindlingDate || mating.date;
            return `<div class="record-card${mating.status === 'mise_bas' ? '' : ' is-active'}">
              <div class="record-main">
                <div class="record-title">${mating.status === 'mise_bas' ? 'Portée avec' : 'Saillie avec'} ${doe ? inlineLink(doe) : 'une femelle'}</div>
                <div class="record-meta">${mating.status === 'mise_bas' ? `Mise bas le ${esc(mediumDate(mating.kindlingDate))}` : `Saillie le ${esc(mediumDate(mating.date))}`}${mating.litterId && getLitter(state, mating.litterId) ? ` · portée ${esc(getLitter(state, mating.litterId).code)}` : ''}</div>
              </div>
              <div class="record-side"><div class="record-date">${esc(shortDate(date))}</div><div style="margin-top:5px;">${matingPill(mating.status)}</div></div>
            </div>`;
          })
          .join('')}</div>`
      : `<p class="detail-note">Aucune saillie enregistrée pour ce mâle.</p>`;
  } else {
    reproductionContent = `<p class="detail-note">Le sexe n’est pas encore déterminé. La reproduction sera suivie dès que le sexe sera renseigné.</p>`;
  }

  const reproductionCard = `<section class="card">
    <div class="section-title-row">
      <div><p class="card-eyebrow">Reproduction</p><h2 class="card-title">${animal.sex === 'M' ? 'Saillies' : 'Gestations et portées'}</h2></div>
    </div>
    ${reproductionContent}
  </section>`;

  return `<a class="back-link" href="#/animals">${icon('arrowLeft', 16)} Tous les animaux</a>
    <header class="detail-hero">
      <div class="detail-identity">
        ${animalAvatar(animal, 'is-lg')}
        <div>
          <h1>${esc(title)}</h1>
          <div class="detail-subline">${esc(identitySub)}</div>
          <div class="detail-pills">${categoryPill(animal.category)}${statusPill(animal.status)}</div>
        </div>
      </div>
      <div class="detail-actions">${actions.join('')}</div>
    </header>
    ${inactiveBanner}
    <div class="detail-grid">
      <div class="detail-column">
        ${infoCard}
        ${reproductionCard}
      </div>
      <div class="detail-column">
        ${weightCard}
        ${healthCard}
        ${financeCard}
      </div>
    </div>`;
}

/* -------------------------------------------------------------------------- */
/*                             COMPOSANTS REPRODUCTION                         */
/* -------------------------------------------------------------------------- */

function matingCardHtml(mating, { showActions = true } = {}) {
  const doe = getAnimal(state, mating.doeId);
  const buck = getAnimal(state, mating.buckId);
  const days = daysBetween(today(), mating.expectedKindlingDate);
  const late = days < 0;
  const dueText = late
    ? `En retard de ${Math.abs(days)} jour${Math.abs(days) > 1 ? 's' : ''}`
    : days === 0
      ? 'Mise bas aujourd’hui'
      : `Mise bas dans ${days} jour${days > 1 ? 's' : ''}`;
  const duePillClass = late ? 'pill-red' : days <= 2 ? 'pill-amber' : 'pill-blue';
  const actions = [];
  if (showActions) {
    if (mating.status === 'attente') {
      actions.push(`<button type="button" class="btn btn-secondary btn-xs" data-action="confirm-pregnancy" data-id="${attr(mating.id)}">${icon('check', 13)} Confirmer</button>`);
    }
    actions.push(`<button type="button" class="btn btn-primary btn-xs" data-action="record-kindling" data-id="${attr(mating.id)}">${icon('rabbit', 13)} Mise bas</button>`);
    actions.push(`<button type="button" class="btn btn-ghost btn-xs" data-action="mark-not-pregnant" data-id="${attr(mating.id)}">Non gestante</button>`);
  }
  return `<div class="record-card${late ? ' is-late' : ' is-active'}">
    <div class="record-main">
      <div class="record-title">${doe ? inlineLink(doe) : 'Femelle'} <span class="mating-cross">×</span> ${buck ? inlineLink(buck) : 'Mâle'}</div>
      <div class="record-meta">Saillie le <strong>${esc(mediumDate(mating.date))}</strong> · Mise bas prévue le <strong>${esc(mediumDate(mating.expectedKindlingDate))}</strong>${mating.status === 'attente' ? ' · gestation à confirmer' : ''}</div>
      <div class="litter-status">${matingPill(mating.status)}<span class="pill ${duePillClass}">${icon('calendar', 12)} ${esc(dueText)}</span></div>
    </div>
    ${showActions ? `<div class="record-actions">${actions.join('')}</div>` : ''}
  </div>`;
}

function litterCardHtml(litter, { showDoe = true, showActions = true } = {}) {
  const doe = getAnimal(state, litter.doeId);
  const kits = getLitterKits(state, litter.id);
  const alive = kits.filter((kit) => kit.status === 'actif');
  const ageDays = daysBetween(litter.birthDate, today());
  const readyToWean = !litter.weaningDate && ageDays >= 35;
  const ageText = ageDays < 0
    ? 'À naître'
    : ageDays < 60
      ? `${ageDays} jour${ageDays > 1 ? 's' : ''}`
      : ageLabel(litter.birthDate);
  const chips = kits.length > 0
    ? `<div class="kit-chips">${kits.map((kit) => `<a class="kit-chip${kit.status !== 'actif' ? ' is-inactive' : ''}" href="#/animal/${encodeURIComponent(kit.id)}" title="${attr(STATUS_LABELS[kit.status] || kit.status)} — ${attr(animalLabel(kit))}">${esc(kit.code)}</a>`).join('')}</div>`
    : '';
  return `<div class="record-card${litter.weaningDate ? '' : ' is-active'}">
    <div class="record-main">
      <div class="record-title">Portée ${esc(litter.code)}${showDoe && doe ? ` · ${inlineLink(doe)}` : ''}</div>
      <div class="record-meta">Née le <strong>${esc(mediumDate(litter.birthDate))}</strong> · ${esc(ageText)} · ${litter.bornAlive} né${litter.bornAlive > 1 ? 's' : ''} vivant${litter.bornAlive > 1 ? 's' : ''} · ${litter.stillborn} mort-né${litter.stillborn > 1 ? 's' : ''} · ${alive.length} actif${alive.length > 1 ? 's' : ''} sur ${kits.length}</div>
      <div class="litter-status">
        ${litter.weaningDate ? `<span class="pill pill-green">${icon('check', 12)} Sevrée le ${esc(shortDate(litter.weaningDate))}</span>` : `<span class="pill pill-gold">Non sevrée</span>`}
        ${readyToWean ? '<span class="pill pill-amber">Sevrage à programmer</span>' : ''}
      </div>
      ${chips}
      ${litter.notes ? `<div class="record-meta" style="margin-top:7px;">${esc(litter.notes)}</div>` : ''}
    </div>
    ${showActions && !litter.weaningDate ? `<div class="record-actions"><button type="button" class="btn btn-secondary btn-xs" data-action="record-weaning" data-id="${attr(litter.id)}">${icon('check', 13)} Sevrage</button></div>` : ''}
  </div>`;
}

/* -------------------------------------------------------------------------- */
/*                                 CLAPIERS                                   */
/* -------------------------------------------------------------------------- */

function cageTypePill(type) {
  const classes = {
    maternite: 'pill-green',
    reproduction: 'pill-blue',
    engraissement: 'pill-amber',
    quarantaine: 'pill-red',
    mixte: 'pill-gray',
  };
  return `<span class="pill ${classes[type] || 'pill-gray'}">${esc(CAGE_TYPE_LABELS[type] || type)}</span>`;
}

function renderCages() {
  const cages = cagesWithOccupancy(state);
  const totalCapacity = cages.reduce((total, cage) => total + Number(cage.capacity || 0), 0);
  const totalOccupied = cages.reduce((total, cage) => total + cage.activeCount, 0);
  const overCount = cages.filter((cage) => cage.overCapacity).length;
  const actions = `<button type="button" class="btn btn-primary" data-action="add-cage">${icon('plus', 16)} Ajouter un clapier</button>`;

  const stats = `<div class="mini-stats">
    <div class="mini-stat"><p class="mini-stat-label">Clapiers</p><strong>${cages.length}</strong><small>Espaces de logement enregistrés</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Capacité totale</p><strong>${totalCapacity}</strong><small>places disponibles</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Places occupées</p><strong>${totalOccupied}</strong><small>${totalCapacity > 0 ? `${Math.round((totalOccupied / totalCapacity) * 100)} % d’occupation` : 'Capacité non renseignée'}</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Surcapacité</p><strong>${overCount}</strong><small>${overCount === 1 ? 'clapier' : 'clapiers'} à réorganiser</small></div>
  </div>`;

  const content = cages.length === 0
    ? `<div class="card">${emptyState({
        iconName: 'cage',
        title: 'Organisez vos clapiers',
        text: 'Créez vos cages et maternités pour suivre leur capacité, leur occupation et les animaux qui y vivent.',
        action: `<button type="button" class="btn btn-primary" data-action="add-cage">${icon('plus', 16)} Ajouter un clapier</button>`,
      })}</div>`
    : `<div class="cage-grid">${cages
        .map((cage) => {
          const pct = Math.min(100, Math.max(0, cage.occupancyPct));
          const barClass = cage.overCapacity ? ' is-over' : cage.occupancyPct >= 80 ? ' is-warning' : '';
          return `<article class="cage-card${cage.overCapacity ? ' is-over' : ''}">
            <div class="cage-head">
              <div>
                <h3 class="cage-name">${esc(cage.name)}</h3>
                <div class="cage-location">${esc(cage.location || 'Localisation non renseignée')}</div>
              </div>
              <span class="cage-icon">${icon('cage', 18)}</span>
            </div>
            <div>${cageTypePill(cage.type)} ${cage.overCapacity ? '<span class="pill pill-red">Surcapacité</span>' : ''}</div>
            <div class="cage-occupancy"><strong>${cage.activeCount}/${cage.capacity}</strong><span>animaux</span></div>
            <div class="occupancy-track" role="img" aria-label="${cage.occupancyPct} % d’occupation"><div class="occupancy-fill${barClass}" style="width:${pct}%"></div></div>
            <div class="cage-foot">
              <button type="button" class="btn btn-secondary btn-xs" data-action="view-cage-animals" data-id="${attr(cage.id)}">${icon('rabbit', 13)} Voir les animaux</button>
              <div class="cage-actions">
                <button type="button" class="icon-btn subtle" data-action="edit-cage" data-id="${attr(cage.id)}" aria-label="Modifier le clapier" title="Modifier">${icon('edit', 15)}</button>
                <button type="button" class="icon-btn subtle danger" data-action="delete-cage" data-id="${attr(cage.id)}" aria-label="Supprimer le clapier" title="Supprimer">${icon('trash', 15)}</button>
              </div>
            </div>
          </article>`;
        })
        .join('')}</div>`;

  return `${pageHead({
    kicker: 'Élevage',
    title: 'Clapiers',
    subtitle: 'Suivez l’occupation de vos cages, anticipez les places libres et gardez vos animaux dans de bonnes conditions.',
    actions,
  })}
  ${stats}
  ${content}`;
}

/* -------------------------------------------------------------------------- */
/*                                REPRODUCTION                                */
/* -------------------------------------------------------------------------- */

function renderReproduction() {
  const h = herdSummary(state);
  const coming = getUpcomingKindlings(state);
  const litters = [...state.litters].sort((a, b) => String(b.birthDate).localeCompare(String(a.birthDate)));
  const history = [...state.matings]
    .filter((mating) => !['attente', 'gestante'].includes(mating.status))
    .sort((a, b) => String(b.kindlingDate || b.date).localeCompare(String(a.kindlingDate || a.date)));
  const actions = `
    <button type="button" class="btn btn-secondary" data-action="record-kindling">${icon('calendar', 16)} Mise bas</button>
    <button type="button" class="btn btn-primary" data-action="add-mating">${icon('plus', 16)} Nouvelle saillie</button>
  `;
  const stats = `<div class="mini-stats">
    <div class="mini-stat"><p class="mini-stat-label">Gestations confirmées</p><strong>${h.gestating.length}</strong><small>${h.gestating.length === 1 ? 'femelle' : 'femelles'} en gestation</small></div>
    <div class="mini-stat"><p class="mini-stat-label">À confirmer</p><strong>${h.pending.length}</strong><small>${h.pending.length === 1 ? 'saillie récente' : 'saillies récentes'}</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Mises bas à venir</p><strong>${h.dueWeek.length}</strong><small>dans les 7 prochains jours</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Portées à sevrer</p><strong>${h.unweanedLitters.length}</strong><small>${h.unweanedLitters.length === 1 ? 'portée non sevrée' : 'portées non sevrées'}</small></div>
  </div>`;

  const activeCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Suivi</p><h2 class="card-title">Gestations en cours</h2><p class="card-sub">Saillies en attente de confirmation et femelles gestantes.</p></div>
      <span class="pill pill-gold">${coming.length}</span>
    </div>
    ${coming.length > 0
      ? `<div class="record-list">${coming.map((mating) => matingCardHtml(mating, { showActions: true })).join('')}</div>`
      : `<div class="empty-state compact"><span class="empty-icon">${icon('reproduction', 22)}</span><h3>Aucune gestation en cours</h3><p>Enregistrez une saillie pour commencer le suivi des femelles reproductrices.</p><button type="button" class="btn btn-secondary btn-sm" data-action="add-mating">${icon('plus', 14)} Nouvelle saillie</button></div>`}
  </section>`;

  const littersCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Naissances</p><h2 class="card-title">Portées</h2><p class="card-sub">Les lapereaux sont créés automatiquement à la mise bas.</p></div>
      <span class="pill pill-blue">${litters.length}</span>
    </div>
    ${litters.length > 0
      ? `<div class="record-list">${litters.map((litter) => litterCardHtml(litter, { showDoe: true, showActions: true })).join('')}</div>`
      : `<div class="empty-state compact"><span class="empty-icon">${icon('rabbit', 22)}</span><h3>Aucune portée enregistrée</h3><p>Dès qu’une femelle met bas, enregistrez la mise bas : CuniGest crée les fiches des lapereaux et suit leur sevrage.</p></div>`}
  </section>`;

  const historyCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Mémoire</p><h2 class="card-title">Historique des saillies</h2><p class="card-sub">Les saillies clôturées et les mises bas passées.</p></div>
    </div>
    ${history.length > 0
      ? `<div class="record-list">${history
          .slice(0, 10)
          .map((mating) => {
            const doe = getAnimal(state, mating.doeId);
            const buck = getAnimal(state, mating.buckId);
            const metaDate = mating.status === 'mise_bas' ? `Mise bas le ${mediumDate(mating.kindlingDate)}` : `Saillie le ${mediumDate(mating.date)}`;
            return `<div class="record-card">
              <div class="record-main">
                <div class="record-title">${doe ? inlineLink(doe) : 'Femelle'} <span class="mating-cross">×</span> ${buck ? inlineLink(buck) : 'Mâle'}</div>
                <div class="record-meta">${esc(metaDate)}${mating.status === 'mise_bas' && mating.litterId && getLitter(state, mating.litterId) ? ` · portée ${esc(getLitter(state, mating.litterId).code)}` : ''}</div>
                <div class="litter-status">${matingPill(mating.status)}</div>
              </div>
              <div class="record-actions">${mating.status !== 'mise_bas' ? `<button type="button" class="icon-btn subtle danger" data-action="delete-mating" data-id="${attr(mating.id)}" aria-label="Supprimer la saillie" title="Supprimer">${icon('trash', 15)}</button>` : ''}</div>
            </div>`;
          })
          .join('')}</div>`
      : `<p class="detail-note">Aucun historique de saillie pour le moment.</p>`}
  </section>`;

  return `${pageHead({
    kicker: 'Élevage',
    title: 'Reproduction',
    subtitle: 'Planifiez les saillies, suivez les gestations et enregistrez les mises bas et les sevrages en toute sérénité.',
    actions,
  })}
  ${stats}
  <div class="repro-sections">${activeCard}${littersCard}</div>
  <div class="section-gap">${historyCard}</div>`;
}

/* -------------------------------------------------------------------------- */
/*                                   SANTÉ                                    */
/* -------------------------------------------------------------------------- */

function healthRecordHtml(event, { showAnimal = true, showActions = true } = {}) {
  const animal = getAnimal(state, event.animalId);
  const isActive = event.status === 'en_cours' || (event.withdrawalEnd && event.withdrawalEnd >= today());
  const metaParts = [];
  if (event.date) metaParts.push(`Le ${esc(mediumDate(event.date))}`);
  if (event.product) metaParts.push(`Produit : ${esc(event.product)}`);
  if (event.dosage) metaParts.push(`Posologie : ${esc(event.dosage)}`);
  if (event.vet) metaParts.push(`Vétérinaire : ${esc(event.vet)}`);
  if (Number(event.cost) > 0) metaParts.push(`Coût : ${esc(money(event.cost))}`);
  if (event.withdrawalEnd) {
    const daysLeft = daysBetween(today(), event.withdrawalEnd);
    metaParts.push(`Délai d’attente jusqu’au ${esc(mediumDate(event.withdrawalEnd))}${daysLeft >= 0 ? ` (${daysLeft === 0 ? 'aujourd’hui' : `encore ${daysLeft} j`})` : ''}`);
  }
  const detailParts = [];
  if (event.symptoms) detailParts.push(`Signes : ${esc(event.symptoms)}`);
  if (event.diagnosis) detailParts.push(`Diagnostic : ${esc(event.diagnosis)}`);
  const actions = [];
  if (showActions) {
    if (event.status === 'en_cours' && event.type !== 'mortalite') {
      actions.push(`<button type="button" class="btn btn-secondary btn-xs" data-action="finish-health" data-id="${attr(event.id)}">${icon('check', 13)} Terminer</button>`);
    }
    actions.push(`<button type="button" class="icon-btn subtle" data-action="edit-health" data-id="${attr(event.id)}" aria-label="Modifier le suivi" title="Modifier">${icon('edit', 15)}</button>`);
    actions.push(`<button type="button" class="icon-btn subtle danger" data-action="delete-health" data-id="${attr(event.id)}" aria-label="Supprimer le suivi" title="Supprimer">${icon('trash', 15)}</button>`);
  }
  return `<div class="record-card${isActive ? ' is-active' : ''}">
    <div class="record-main">
      <div class="record-title">${healthTypePill(event.type)} <span>${esc(event.title || HEALTH_TYPE_LABELS[event.type] || 'Suivi santé')}</span>${showAnimal && animal ? `<span class="mating-cross">·</span> ${inlineLink(animal)}` : ''}</div>
      <div class="record-meta">${metaParts.join(' · ')}</div>
      ${detailParts.length > 0 ? `<div class="record-meta">${detailParts.join(' · ')}</div>` : ''}
      <div class="litter-status">${event.status === 'en_cours' ? '<span class="pill pill-amber">En cours</span>' : '<span class="pill pill-green">Terminé</span>'}</div>
    </div>
    ${showActions ? `<div class="record-actions">${actions.join('')}</div>` : ''}
  </div>`;
}

function renderHealth() {
  const active = activeTreatments(state);
  const withdrawals = activeWithdrawals(state);
  const month = periodRange('ce-mois');
  const reproMonth = reproductionStats(state, month.from, month.to);
  const healthCostMonth = state.health
    .filter((event) => event.date >= month.from && event.date <= month.to)
    .reduce((total, event) => total + (Number(event.cost) || 0), 0);
  const allEvents = [...state.health].sort((a, b) => {
    const activeA = a.status === 'en_cours' ? 0 : 1;
    const activeB = b.status === 'en_cours' ? 0 : 1;
    if (activeA !== activeB) return activeA - activeB;
    return String(b.date).localeCompare(String(a.date));
  });
  const filteredEvents = allEvents.filter((event) => {
    if (ui.healthFilter === 'all') return true;
    return event.status === ui.healthFilter;
  });

  const actions = `<button type="button" class="btn btn-primary" data-action="add-health">${icon('plus', 16)} Ajouter un soin</button>`;
  const stats = `<div class="mini-stats">
    <div class="mini-stat"><p class="mini-stat-label">Traitements en cours</p><strong>${active.length}</strong><small>${active.length === 1 ? 'animal' : 'animaux'} à surveiller</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Délais d’attente</p><strong>${withdrawals.length}</strong><small>vente ou consommation à reporter</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Décès ce mois</p><strong>${reproMonth.deaths}</strong><small>${reproMonth.deaths === 1 ? 'enregistré' : 'enregistrés'}</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Coût santé ce mois</p><strong>${esc(money(healthCostMonth))}</strong><small>soins et produits</small></div>
  </div>`;

  const banner = active.length > 0 || withdrawals.length > 0
    ? `<div class="health-banner">
        <span class="health-banner-icon">${icon('health', 19)}</span>
        <div class="health-banner-copy">
          <strong>${active.length > 0 ? plural(active.length, 'traitement en cours', 'traitements en cours') : 'Aucun traitement en cours'}</strong>
          <span>${withdrawals.length > 0 ? `${plural(withdrawals.length, 'délai d’attente actif', 'délais d’attente actifs')}. Ne vendez pas la viande avant la fin du délai.` : 'Surveillez l’évolution et terminez le traitement quand il est achevé.'}</span>
        </div>
      </div>`
    : `<div class="health-banner is-ok">
        <span class="health-banner-icon">${icon('check', 19)}</span>
        <div class="health-banner-copy"><strong>Aucun traitement en cours</strong><span>Poursuivez l’observation quotidienne et la prévention.</span></div>
      </div>`;

  const vet = state.farm.vetName
    ? `<div class="banner-note">${icon('phone', 18)}<span><strong>Vétérinaire référent :</strong> ${esc(state.farm.vetName)}${state.farm.vetPhone ? ` · <a href="tel:${attr(state.farm.vetPhone)}">${esc(state.farm.vetPhone)}</a>` : ''}</span></div>`
    : '';

  const filterButtons = [
    { value: 'all', label: 'Tous' },
    { value: 'en_cours', label: 'En cours' },
    { value: 'termine', label: 'Terminés' },
  ];
  const filterHtml = `<div class="segmented" role="group" aria-label="Filtrer les soins">
    ${filterButtons.map((filter) => `<button type="button" class="${ui.healthFilter === filter.value ? 'active' : ''}" data-action="health-filter" data-filter="${filter.value}" aria-pressed="${ui.healthFilter === filter.value}">${filter.label}</button>`).join('')}
  </div>`;

  const eventsHtml = filteredEvents.length > 0
    ? `<div class="record-list">${filteredEvents.map((event) => healthRecordHtml(event, { showAnimal: true, showActions: true })).join('')}</div>`
    : `<div class="empty-state compact"><span class="empty-icon">${icon('health', 22)}</span><h3>${allEvents.length === 0 ? 'Aucun suivi santé' : 'Aucun soin dans ce filtre'}</h3><p>${allEvents.length === 0 ? 'Enregistrez les traitements, vaccins, contrôles et événements sanitaires pour garder un historique complet.' : 'Essayez un autre filtre pour retrouver vos soins.'}</p>${allEvents.length === 0 ? `<button type="button" class="btn btn-secondary btn-sm" data-action="add-health">${icon('plus', 14)} Ajouter un soin</button>` : ''}</div>`;

  if (state.animals.length === 0) {
    return `${pageHead({
      kicker: 'Élevage',
      title: 'Santé',
      subtitle: 'Suivez les soins, les traitements et les délais d’attente pour protéger votre troupeau et votre production.',
      actions,
    })}
    <div class="card">${emptyState({
      iconName: 'health',
      title: 'Ajoutez d’abord un animal',
      text: 'Le suivi santé se rattache à chaque animal : créez votre première fiche pour commencer.',
      action: '<a class="btn btn-primary" href="#/animals">Aller aux animaux</a>',
    })}</div>`;
  }

  return `${pageHead({
    kicker: 'Élevage',
    title: 'Santé',
    subtitle: 'Suivez les soins, les traitements et les délais d’attente pour protéger votre troupeau et votre production.',
    actions,
  })}
  ${stats}
  ${banner}
  ${vet}
  <section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Registre sanitaire</p><h2 class="card-title">Suivi des soins</h2><p class="card-sub">Historique complet des événements de santé.</p></div>
      <div class="transaction-toolbar" style="margin:0;">${filterHtml}</div>
    </div>
    ${eventsHtml}
  </section>`;
}

/* -------------------------------------------------------------------------- */
/*                               ALIMENTATION                                 */
/* -------------------------------------------------------------------------- */

function renderFeed() {
  const items = [...state.feedItems].sort((a, b) => {
    const lowA = Number(a.stockQty) <= Number(a.minStock) ? 0 : 1;
    const lowB = Number(b.stockQty) <= Number(b.minStock) ? 0 : 1;
    if (lowA !== lowB) return lowA - lowB;
    return String(a.name).localeCompare(String(b.name), 'fr');
  });
  const coverage = getFeedCoverage(state);
  const low = lowStockItems(state);
  const value = stockValue(state);
  const actions = `
    <button type="button" class="btn btn-secondary" data-action="add-feed">${icon('plus', 16)} Ajouter un aliment</button>
    <button type="button" class="btn btn-primary" data-action="restock-feed">${icon('download', 16)} Entrée de stock</button>
  `;
  const stats = `<div class="mini-stats">
    <div class="mini-stat"><p class="mini-stat-label">Valeur du stock</p><strong>${esc(money(value))}</strong><small>${items.length} ${items.length === 1 ? 'aliment suivi' : 'aliments suivis'}</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Stocks bas</p><strong>${low.length}</strong><small>seuil d’alerte atteint</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Besoin quotidien</p><strong>${formatNumber(coverage.dailyConcentrateKg, 1)} kg</strong><small>concentré estimé par jour</small></div>
    <div class="mini-stat"><p class="mini-stat-label">Couverture</p><strong>${coverage.coverageDays === null ? '—' : `${formatNumber(coverage.coverageDays, 0)} j`}</strong><small>de stock de concentré</small></div>
  </div>`;

  if (items.length === 0) {
    return `${pageHead({
      kicker: 'Élevage',
      title: 'Alimentation',
      subtitle: 'Gérez vos stocks, enregistrez les entrées et sorties et estimez les besoins de votre troupeau.',
      actions,
    })}
    <div class="card">${emptyState({
      iconName: 'feed',
      title: 'Ajoutez vos aliments',
      text: 'Provende, son de blé, foin, fourrage, minéraux : enregistrez vos stocks pour recevoir des alertes et suivre la consommation.',
      action: `<button type="button" class="btn btn-primary" data-action="add-feed">${icon('plus', 16)} Ajouter un aliment</button>`,
    })}</div>`;
  }

  const feedCards = items
    .map((item) => {
      const stock = Number(item.stockQty) || 0;
      const minStock = Number(item.minStock) || 0;
      const isOut = stock <= 0;
      const isLow = stock <= minStock;
      return `<article class="feed-card${isOut ? ' is-out' : isLow ? ' is-low' : ''}">
        <div class="feed-head">
          <div><h3 class="feed-name">${esc(item.name)}</h3><div class="feed-category">${esc(item.supplier || 'Fournisseur non renseigné')}</div></div>
          <button type="button" class="icon-btn subtle" data-action="edit-feed" data-id="${attr(item.id)}" aria-label="Modifier ${attr(item.name)}" title="Modifier">${icon('edit', 15)}</button>
        </div>
        <div class="feed-stock"><strong>${formatNumber(stock, Number.isInteger(stock) ? 0 : 1)}</strong><span>${esc(item.unit)}</span></div>
        <div class="animal-pills">${feedCategoryPill(item.category)}${isOut ? '<span class="pill pill-red">Épuisé</span>' : isLow ? '<span class="pill pill-amber">Stock bas</span>' : ''}</div>
        <div class="feed-meta">Seuil : ${formatNumber(minStock, Number.isInteger(minStock) ? 0 : 1)} ${esc(item.unit)} · Prix : ${esc(money(item.unitPrice))}/${esc(item.unit)}</div>
        <div class="feed-foot">
          <span class="feed-foot-value">Valeur : ${esc(money(stock * (Number(item.unitPrice) || 0)))}</span>
          <div class="feed-actions">
            <button type="button" class="btn btn-secondary btn-xs" data-action="restock-feed" data-id="${attr(item.id)}">${icon('download', 12)} Entrée</button>
            <button type="button" class="btn btn-ghost btn-xs" data-action="consume-feed" data-id="${attr(item.id)}">Sortie</button>
          </div>
        </div>
      </article>`;
    })
    .join('');

  const rationRows = coverage.rows.length > 0
    ? coverage.rows
        .map((row) => `<div class="ration-row"><div class="ration-row-label"><strong>${esc(row.label)}</strong><span>${esc(row.detail)}</span></div><div class="ration-row-value">${formatNumber(row.dailyKg, 2)} kg/j</div></div>`)
        .join('')
    : '<p class="detail-note">Ajoutez des animaux actifs pour estimer la ration quotidienne.</p>';

  const rationCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Repères</p><h2 class="card-title">Ration estimée</h2><p class="card-sub">Concentré indicatif à distribuer chaque jour selon le stade physiologique.</p></div>
    </div>
    <div class="ration-table">${rationRows}</div>
    ${coverage.rows.length > 0 ? `<div class="ration-total"><span>Total concentré / jour</span><strong>${formatNumber(coverage.dailyConcentrateKg, 2)} kg</strong></div>` : ''}
    <div class="stock-stat">
      <div><span>Stock concentré</span><strong>${formatNumber(coverage.concentrateStockKg, 0)} kg</strong></div>
      <div><span>Couverture</span><strong>${coverage.coverageDays === null ? '—' : `${formatNumber(coverage.coverageDays, 0)} jours`}</strong></div>
      <div><span>Coût estimé / jour</span><strong>${esc(money(coverage.estimatedDailyCost))}</strong></div>
      <div><span>Prix moyen / kg</span><strong>${esc(money(coverage.averageConcentratePrice))}</strong></div>
    </div>
    <p class="detail-note">Ces repères supposent un aliment concentré équilibré et un fourrage propre à volonté. Ajustez selon l’état des animaux et l’avis de votre technicien.</p>
  </section>`;

  const movements = [...state.feedMovements].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8);
  const movementRows = movements
    .map((movement) => {
      const item = state.feedItems.find((feed) => feed.id === movement.feedId);
      const isEntry = movement.type === 'entree';
      return `<tr>
        <td>${esc(mediumDate(movement.date))}</td>
        <td class="cell-strong">${esc(item?.name || 'Aliment supprimé')}</td>
        <td><span class="pill ${isEntry ? 'pill-green' : 'pill-amber'}">${isEntry ? 'Entrée' : 'Sortie'}</span></td>
        <td>${formatNumber(movement.qty, Number.isInteger(Number(movement.qty)) ? 0 : 2)} ${esc(item?.unit || '')}</td>
        <td class="cell-muted">${esc(movement.notes || '—')}</td>
      </tr>`;
    })
    .join('');

  const movementsCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Historique</p><h2 class="card-title">Derniers mouvements</h2><p class="card-sub">Entrées, sorties et ajustements de stock.</p></div>
    </div>
    ${movements.length > 0
      ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>Date</th><th>Aliment</th><th>Mouvement</th><th>Quantité</th><th>Note</th></tr></thead>
          <tbody>${movementRows}</tbody>
        </table></div>`
      : '<p class="detail-note">Aucun mouvement de stock enregistré pour le moment.</p>'}
  </section>`;

  return `${pageHead({
    kicker: 'Élevage',
    title: 'Alimentation',
    subtitle: 'Gardez vos stocks sous contrôle, anticipez les achats et ajustez la ration de votre troupeau.',
    actions,
  })}
  ${stats}
  <div class="feed-layout">
    <section class="card">
      <div class="card-header">
        <div class="card-header-copy"><p class="card-eyebrow">Stock</p><h2 class="card-title">Aliments</h2><p class="card-sub">${items.length} ${items.length === 1 ? 'référence' : 'références'} · mise à jour en temps réel.</p></div>
      </div>
      <div class="feed-grid">${feedCards}</div>
    </section>
    ${rationCard}
  </div>
  <div class="section-gap">${movementsCard}</div>`;
}

/* -------------------------------------------------------------------------- */
/*                                  ÉCONOMIE                                  */
/* -------------------------------------------------------------------------- */

function renderPeriodChips(activePeriod, actionName, periods) {
  return `<div class="chip-row">${periods
    .map((period) => `<button type="button" class="chip${activePeriod === period.key ? ' active' : ''}" data-action="${attr(actionName)}" data-period="${attr(period.key)}" aria-pressed="${activePeriod === period.key}">${esc(period.label)}</button>`)
    .join('')}</div>`;
}

const ECONOMY_PERIODS = [
  { key: 'ce-mois', label: 'Ce mois' },
  { key: 'mois-dernier', label: 'Mois dernier' },
  { key: '30j', label: '30 jours' },
  { key: 'annee', label: 'Cette année' },
  { key: 'tout', label: 'Tout' },
];

const REPORT_PERIODS = [
  { key: 'ce-mois', label: 'Ce mois' },
  { key: 'mois-dernier', label: 'Mois dernier' },
  { key: '30j', label: '30 jours' },
  { key: '90j', label: '90 jours' },
  { key: 'annee', label: 'Cette année' },
  { key: 'tout', label: 'Tout' },
  { key: 'personnalise', label: 'Personnalisé' },
];

function renderEconomy() {
  const range = periodRange(ui.economyPeriod);
  const fin = financeSummary(state, range.from, range.to);
  const months = financeByMonth(state, 6);
  const actions = `
    <button type="button" class="btn btn-secondary" data-action="add-expense">${icon('plus', 16)} Dépense</button>
    <button type="button" class="btn btn-primary" data-action="add-revenue">${icon('plus', 16)} Revenu</button>
  `;
  const periodRow = `<div class="period-row"><span class="period-label">Période</span>${renderPeriodChips(ui.economyPeriod, 'economy-period', ECONOMY_PERIODS)}</div>`;
  const kpis = `<div class="kpi-grid">
    <article class="kpi-card is-green">
      <div class="kpi-top"><p class="kpi-label">Revenus</p><span class="kpi-icon">${icon('wallet', 19)}</span></div>
      <div class="kpi-value is-money">${esc(money(fin.revenue))}</div>
      <p class="kpi-note">${plural(fin.revenueCount, 'encaissement')} sur la période</p>
    </article>
    <article class="kpi-card is-accent">
      <div class="kpi-top"><p class="kpi-label">Dépenses</p><span class="kpi-icon">${icon('wallet', 19)}</span></div>
      <div class="kpi-value is-money">${esc(money(fin.expense))}</div>
      <p class="kpi-note">${plural(fin.expenseCount, 'dépense', 'dépenses')} sur la période</p>
    </article>
    <article class="kpi-card is-gold">
      <div class="kpi-top"><p class="kpi-label">Résultat net</p><span class="kpi-icon">${icon('chart', 19)}</span></div>
      <div class="kpi-value is-money ${fin.net >= 0 ? 'is-positive' : 'is-negative'}">${esc(money(fin.net, true))}</div>
      <p class="kpi-note">Marge <strong>${esc(formatPercent(fin.margin, 1))}</strong></p>
    </article>
    <article class="kpi-card is-blue">
      <div class="kpi-top"><p class="kpi-label">Trésorerie</p><span class="kpi-icon">${icon('wallet', 19)}</span></div>
      <div class="kpi-value is-money">${esc(money(cashBalance(state)))}</div>
      <p class="kpi-note">Fonds de départ inclus</p>
    </article>
  </div>`;

  const filteredTransactions = [...fin.transactions]
    .filter((transaction) => ui.economyFilter === 'all' || transaction.type === ui.economyFilter)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const rows = filteredTransactions
    .map((transaction) => {
      const isIncome = transaction.type === 'revenu';
      const category = (isIncome ? INCOME_LABELS : EXPENSE_LABELS)[transaction.category] || transaction.category;
      const label = transaction.label || category;
      return `<tr>
        <td class="nowrap">${esc(mediumDate(transaction.date))}</td>
        <td>
          <div class="cell-strong">${esc(label)}</div>
          <div class="cell-muted"><span class="pill ${isIncome ? 'pill-green' : 'pill-amber'}">${esc(category)}</span>${transaction.paymentMethod ? ` ${esc(PAYMENT_LABELS[transaction.paymentMethod] || '')}` : ''}</div>
        </td>
        <td class="is-right"><span class="amount ${isIncome ? 'positive' : 'negative'}">${esc(money(isIncome ? transaction.amount : -transaction.amount, true))}</span></td>
        <td class="cell-actions">
          <button type="button" class="icon-btn subtle" data-action="edit-transaction" data-id="${attr(transaction.id)}" aria-label="Modifier la transaction" title="Modifier">${icon('edit', 15)}</button>
          <button type="button" class="icon-btn subtle danger" data-action="delete-transaction" data-id="${attr(transaction.id)}" aria-label="Supprimer la transaction" title="Supprimer">${icon('trash', 15)}</button>
        </td>
      </tr>`;
    })
    .join('');

  const transactionList = filteredTransactions.length > 0
    ? `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Date</th><th>Libellé</th><th class="is-right">Montant</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`
    : `<div class="empty-state compact"><span class="empty-icon">${icon('wallet', 22)}</span><h3>Aucune transaction</h3><p>Aucune écriture ne correspond à cette période et à ce filtre.</p></div>`;

  const transactionCard = `<section class="card">
    <div class="transaction-toolbar">
      <div><p class="card-eyebrow">Journal</p><h2 class="card-title">Transactions</h2></div>
      <div class="segmented" role="group" aria-label="Filtrer les transactions">
        <button type="button" class="${ui.economyFilter === 'all' ? 'active' : ''}" data-action="economy-filter" data-filter="all" aria-pressed="${ui.economyFilter === 'all'}">Tout</button>
        <button type="button" class="${ui.economyFilter === 'revenu' ? 'active' : ''}" data-action="economy-filter" data-filter="revenu" aria-pressed="${ui.economyFilter === 'revenu'}">Revenus</button>
        <button type="button" class="${ui.economyFilter === 'depense' ? 'active' : ''}" data-action="economy-filter" data-filter="depense" aria-pressed="${ui.economyFilter === 'depense'}">Dépenses</button>
      </div>
    </div>
    ${transactionList}
  </section>`;

  const breakdownCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Répartition</p><h2 class="card-title">D’où vient l’argent ?</h2><p class="card-sub">Recettes et dépenses par catégorie sur la période.</p></div>
    </div>
    <div class="breakdown-grid">
      <div><h3 class="breakdown-title">Revenus par catégorie</h3>${renderCategoryBars(fin.revenueByCategory, INCOME_LABELS)}</div>
      <div><h3 class="breakdown-title">Dépenses par catégorie</h3>${renderCategoryBars(fin.expenseByCategory, EXPENSE_LABELS, 'expense')}</div>
    </div>
  </section>`;

  return `${pageHead({
    kicker: 'Gestion',
    title: 'Économie',
    subtitle: 'Suivez vos recettes, vos dépenses et votre trésorerie pour piloter la rentabilité de l’élevage.',
    actions,
  })}
  ${periodRow}
  ${kpis}
  <div class="grid-2">
    <section class="card chart-card">
      <div class="card-header">
        <div class="card-header-copy"><p class="card-eyebrow">Tendance</p><h2 class="card-title">Évolution sur 6 mois</h2><p class="card-sub">Revenus et dépenses enregistrés mois par mois.</p></div>
        <div class="chart-legend"><span class="legend-item"><span class="legend-dot"></span>Revenus</span><span class="legend-item"><span class="legend-dot expense"></span>Dépenses</span></div>
      </div>
      ${renderFinanceChart(months)}
    </section>
    ${breakdownCard}
  </div>
  <div class="section-gap">${transactionCard}</div>`;
}

/* -------------------------------------------------------------------------- */
/*                                  RAPPORTS                                  */
/* -------------------------------------------------------------------------- */

function buildReportInsights(fin, repro, h) {
  const insights = [];
  if (fin.revenueCount === 0 && fin.expenseCount === 0) {
    insights.push({ icon: 'info', text: 'Aucune transaction n’est enregistrée sur cette période. Le rapport financier sera plus utile dès que vous aurez saisi vos ventes et vos achats.' });
  } else if (fin.net >= 0) {
    insights.push({
      icon: 'check',
      text: `Résultat positif sur la période : ${money(fin.net)} pour ${money(fin.revenue)} de revenus, soit une marge de ${formatPercent(fin.margin, 1)}.`,
    });
  } else {
    insights.push({
      tone: 'danger',
      icon: 'alert',
      text: `Résultat négatif sur la période : ${money(fin.net)}. Les dépenses dépassent les revenus de ${money(Math.abs(fin.net))}.`,
    });
  }

  if (fin.expenseByCategory.length > 0) {
    const top = fin.expenseByCategory[0];
    const label = EXPENSE_LABELS[top.category] || top.category;
    const share = fin.expense > 0 ? (top.amount / fin.expense) * 100 : 0;
    const isFeed = top.category === 'alimentation';
    insights.push({
      tone: isFeed && share >= 55 ? 'warning' : '',
      icon: isFeed ? 'feed' : 'wallet',
      text: `Premier poste de dépense : ${label.toLowerCase()} (${money(top.amount)}, ${formatPercent(share, 0)} des dépenses de la période).${isFeed && share >= 55 ? ' Surveillez le coût de la ration et le gaspillage.' : ''}`,
    });
  }

  if (repro.kindlings > 0) {
    if (repro.stillbirthRate > 10) {
      insights.push({
        tone: 'warning',
        icon: 'rabbit',
        text: `${repro.stillborn} mort-né${repro.stillborn > 1 ? 's' : ''} sur ${repro.totalBorn} naissances, soit ${formatPercent(repro.stillbirthRate, 1)}. Vérifiez la préparation des nids, l’état des mères et les conditions de mise bas.`,
      });
    } else {
      insights.push({
        icon: 'rabbit',
        text: `${plural(repro.kindlings, 'mise bas')} sur la période, avec ${repro.bornAlive} né${repro.bornAlive > 1 ? 's' : ''} vivant${repro.bornAlive > 1 ? 's' : ''} et une moyenne de ${formatNumber(repro.avgBornAlive, 1)} lapereau${repro.avgBornAlive > 1 ? 'x' : ''} par portée.`,
      });
    }
  }

  if (repro.deaths > 0) {
    insights.push({
      tone: 'warning',
      icon: 'health',
      text: `${plural(repro.deaths, 'décès enregistré', 'décès enregistrés')} sur la période. Consultez le registre santé et vérifiez l’hygiène, l’alimentation et les délais de soins.`,
    });
  }

  if (h.overdue.length > 0) {
    insights.push({
      tone: 'danger',
      icon: 'calendar',
      text: `${plural(h.overdue.length, 'mise bas en retard', 'mises bas en retard')} : vérifiez les femelles concernées et enregistrez les mises bas.`,
    });
  }

  return insights.slice(0, 5);
}

function renderReports() {
  const range = getReportRange();
  const fin = financeSummary(state, range.from, range.to);
  const repro = reproductionStats(state, range.from, range.to);
  const h = herdSummary(state);
  const months = financeByMonth(state, 6);
  const insights = buildReportInsights(fin, repro, h);
  const fromLabel = mediumDate(range.from);
  const toLabel = mediumDate(range.to);

  const actions = `
    <button type="button" class="btn btn-secondary" data-action="print-report">${icon('download', 16)} Imprimer</button>
    <button type="button" class="btn btn-primary" data-action="export-report-csv">${icon('download', 16)} Exporter les transactions</button>
  `;
  const customForm = ui.reportPeriod === 'personnalise'
    ? `<form class="report-custom-form no-print" data-form="report-custom" novalidate>
        <div class="field">
          <label for="reportFrom">Du</label>
          <input type="date" id="reportFrom" name="from" class="input" value="${attr(ui.reportFrom || range.from)}" />
        </div>
        <div class="field">
          <label for="reportTo">Au</label>
          <input type="date" id="reportTo" name="to" class="input" value="${attr(ui.reportTo || range.to)}" />
        </div>
        <button type="submit" class="btn btn-secondary btn-sm">Appliquer</button>
      </form>`
    : '';

  const periodRow = `<div class="period-row no-print">
    <span class="period-label">Période</span>
    ${renderPeriodChips(ui.reportPeriod, 'report-period', REPORT_PERIODS)}
  </div>
  ${customForm}
  <p class="period-date-note">Période analysée : ${range.from === '2000-01-01' ? 'tout l’historique enregistré' : `${range.from === range.to ? `le ${fromLabel}` : `du ${fromLabel} au ${toLabel}`}`}.</p>`;

  const kpis = `<div class="kpi-grid">
    <article class="kpi-card is-green">
      <div class="kpi-top"><p class="kpi-label">Revenus</p><span class="kpi-icon">${icon('wallet', 19)}</span></div>
      <div class="kpi-value is-money">${esc(money(fin.revenue))}</div>
      <p class="kpi-note">${plural(fin.revenueCount, 'écriture', 'écritures')}</p>
    </article>
    <article class="kpi-card is-accent">
      <div class="kpi-top"><p class="kpi-label">Dépenses</p><span class="kpi-icon">${icon('wallet', 19)}</span></div>
      <div class="kpi-value is-money">${esc(money(fin.expense))}</div>
      <p class="kpi-note">${plural(fin.expenseCount, 'écriture', 'écritures')}</p>
    </article>
    <article class="kpi-card is-gold">
      <div class="kpi-top"><p class="kpi-label">Résultat net</p><span class="kpi-icon">${icon('chart', 19)}</span></div>
      <div class="kpi-value is-money ${fin.net >= 0 ? 'is-positive' : 'is-negative'}">${esc(money(fin.net, true))}</div>
      <p class="kpi-note">Trésorerie : <strong>${esc(money(cashBalance(state)))}</strong></p>
    </article>
    <article class="kpi-card is-blue">
      <div class="kpi-top"><p class="kpi-label">Marge</p><span class="kpi-icon">${icon('chart', 19)}</span></div>
      <div class="kpi-value">${esc(formatPercent(fin.margin, 1))}</div>
      <p class="kpi-note">${fin.revenue > 0 ? 'Résultat net / revenus' : 'Aucun revenu sur la période'}</p>
    </article>
  </div>`;

  const chartCard = `<section class="card chart-card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Finance</p><h2 class="card-title">Évolution sur 6 mois</h2><p class="card-sub">Contexte des six derniers mois, indépendamment de la période choisie.</p></div>
      <div class="chart-legend"><span class="legend-item"><span class="legend-dot"></span>Revenus</span><span class="legend-item"><span class="legend-dot expense"></span>Dépenses</span></div>
    </div>
    ${renderFinanceChart(months)}
  </section>`;

  const insightsCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Lecture</p><h2 class="card-title">Points clés</h2><p class="card-sub">Ce que disent vos chiffres sur la période.</p></div>
    </div>
    <div class="insight-list">${insights.length > 0
      ? insights.map((insight) => `<div class="insight${insight.tone ? ` is-${insight.tone}` : ''}">${icon(insight.icon || 'info', 17)}<span>${esc(insight.text)}</span></div>`).join('')
      : '<p class="detail-note">Aucun point clé à signaler pour cette période.</p>'}</div>
  </section>`;

  const productionCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Production</p><h2 class="card-title">Reproduction</h2><p class="card-sub">Indicateurs de la période analysée.</p></div>
    </div>
    <div class="production-grid">
      <div class="production-cell"><span>Mises bas</span><strong>${repro.kindlings}</strong></div>
      <div class="production-cell"><span>Nés vivants</span><strong>${repro.bornAlive}</strong></div>
      <div class="production-cell"><span>Moyenne / portée</span><strong>${formatNumber(repro.avgBornAlive, 1)}</strong></div>
      <div class="production-cell"><span>Mort-nés</span><strong>${repro.stillborn}</strong></div>
      <div class="production-cell"><span>Mortinatalité</span><strong>${formatPercent(repro.stillbirthRate, 1)}</strong></div>
      <div class="production-cell"><span>Portées sevrées</span><strong>${repro.weanedLitters}</strong></div>
      <div class="production-cell"><span>Décès</span><strong>${repro.deaths}</strong></div>
      <div class="production-cell"><span>Non sevrées (actuel)</span><strong>${h.unweanedLitters.length}</strong></div>
    </div>
  </section>`;

  const compositionCard = `<section class="card">
    <div class="card-header">
      <div class="card-header-copy"><p class="card-eyebrow">Troupeau</p><h2 class="card-title">Composition actuelle</h2><p class="card-sub">${plural(h.total, 'animal actif', 'animaux actifs')} à ce jour.</p></div>
    </div>
    ${renderComposition()}
  </section>`;

  const revenueCard = `<section class="card">
    <div class="card-header"><div class="card-header-copy"><p class="card-eyebrow">Revenus</p><h2 class="card-title">Sources de revenus</h2></div></div>
    ${renderCategoryBars(fin.revenueByCategory, INCOME_LABELS)}
  </section>`;

  const expenseCard = `<section class="card">
    <div class="card-header"><div class="card-header-copy"><p class="card-eyebrow">Dépenses</p><h2 class="card-title">Postes de dépenses</h2></div></div>
    ${renderCategoryBars(fin.expenseByCategory, EXPENSE_LABELS, 'expense')}
  </section>`;

  return `${pageHead({
    kicker: 'Pilotage',
    title: 'Rapports',
    subtitle: 'Prenez du recul sur votre élevage : rentabilité, reproduction, troupeau et points d’attention réunis dans un rapport clair.',
    actions,
  })}
  ${periodRow}
  ${kpis}
  <div class="grid-2 section-gap">${chartCard}${insightsCard}</div>
  <div class="grid-2-equal section-gap">${productionCard}${compositionCard}</div>
  <div class="grid-2-equal section-gap">${revenueCard}${expenseCard}</div>`;
}

/* -------------------------------------------------------------------------- */
/*                                 PARAMÈTRES                                 */
/* -------------------------------------------------------------------------- */

function aiStatusMessage() {
  const ai = state.settings.ai || {};
  if (!ai.enabled) {
    return '<div class="ai-status">' + icon('info', 17) + '<span>Le mode IA est désactivé. L’assistant répond avec l’expert local, sans connexion et sans coût.</span></div>';
  }
  if (ai.apiKey) {
    return '<div class="ai-status is-ready">' + icon('check', 17) + `<span>L’IA est activée avec ${esc(AI_PROVIDER_DEFAULTS[ai.provider]?.label || 'un fournisseur compatible OpenAI')}. La clé est stockée uniquement sur cet appareil.</span></div>`;
  }
  return '<div class="ai-status is-ready">' + icon('info', 17) + '<span>L’IA est activée sans clé locale. Le serveur local peut utiliser la variable d’environnement DEEPSEEK_API_KEY prévue à cet effet. Sinon, ajoutez une clé ci-dessous.</span></div>';
}

function renderSettings() {
  const farm = state.farm;
  const settings = state.settings;
  const ai = settings.ai || {};
  const provider = ai.provider || 'deepseek';
  const rate = Number(settings.voiceRate) || 1;
  const demoBanner = state.meta.demo
    ? `<div class="demo-banner"><span class="demo-banner-icon">${icon('sparkles', 17)}</span><div class="demo-banner-copy"><strong>Mode démonstration</strong><span>Les données actuelles sont fictives et peuvent être remplacées à tout moment.</span></div><button type="button" class="btn btn-secondary btn-sm" data-action="start-new-farm">Créer mon élevage</button></div>`
    : '';
  const installAction = isStandalone()
    ? ''
    : `<button type="button" class="data-action" data-action="install-app"><span class="data-action-icon">${icon('install', 18)}</span><span><strong>Installer CuniGest</strong><small>Ajouter l’application à votre appareil</small></span></button>`;

  return `${pageHead({
    kicker: 'Système',
    title: 'Paramètres',
    subtitle: 'Personnalisez votre ferme, votre assistant et la sauvegarde de vos données.',
  })}
  ${demoBanner}
  <div class="settings-layout">
    <section class="card">
      <div class="settings-section-head">
        <span class="settings-icon">${icon('rabbit', 19)}</span>
        <div><h2 class="card-title">Mon élevage</h2><p class="card-sub">Ces informations apparaissent dans l’application et servent au contexte de l’assistant.</p></div>
      </div>
      <form class="settings-form" data-form="farm-form" novalidate>
        <div class="form-grid">
          <div class="field">
            <label for="farmName">Nom de l’élevage</label>
            <input id="farmName" name="name" class="input" type="text" value="${attr(farm.name || '')}" />
          </div>
          <div class="field">
            <label for="farmManager">Responsable</label>
            <input id="farmManager" name="manager" class="input" type="text" value="${attr(farm.manager || '')}" autocomplete="name" />
          </div>
          <div class="field">
            <label for="farmCountry">Pays</label>
            <select id="farmCountry" name="country">${optionTags(COUNTRIES, farm.country)}</select>
          </div>
          <div class="field">
            <label for="farmLocation">Ville / localité</label>
            <input id="farmLocation" name="location" class="input" type="text" value="${attr(farm.location || '')}" placeholder="Ex. Abidjan — Bingerville" />
          </div>
          <div class="field">
            <label for="farmPhone">Téléphone <span class="optional">(facultatif)</span></label>
            <input id="farmPhone" name="phone" class="input" type="tel" value="${attr(farm.phone || '')}" placeholder="+225 …" />
          </div>
          <div class="field">
            <label for="farmCurrency">Devise</label>
            <input id="farmCurrency" name="currency" class="input" type="text" value="${attr(farm.currency || 'FCFA')}" maxlength="8" />
            <span class="field-hint">Utilisée pour tous les montants de l’application.</span>
          </div>
          <div class="field">
            <label for="farmStart">Date de début</label>
            <input id="farmStart" name="startDate" class="input" type="date" value="${attr(farm.startDate || today())}" />
          </div>
          <div class="field">
            <label for="openingCash">Trésorerie de départ</label>
            <input id="openingCash" name="openingCash" class="input" type="number" min="0" step="100" value="${attr(farm.openingCash ?? 0)}" />
            <span class="field-hint">Argent disponible avant les premières écritures.</span>
          </div>
          <div class="field">
            <label for="vetName">Vétérinaire référent <span class="optional">(facultatif)</span></label>
            <input id="vetName" name="vetName" class="input" type="text" value="${attr(farm.vetName || '')}" placeholder="Nom du vétérinaire" />
          </div>
          <div class="field">
            <label for="vetPhone">Téléphone du vétérinaire <span class="optional">(facultatif)</span></label>
            <input id="vetPhone" name="vetPhone" class="input" type="tel" value="${attr(farm.vetPhone || '')}" placeholder="+225 …" />
          </div>
        </div>
        <div class="settings-actions">
          <span class="left-note">Ces informations restent sur cet appareil.</span>
          <button type="submit" class="btn btn-primary">Enregistrer les informations</button>
        </div>
      </form>
    </section>

    <section class="card">
      <div class="settings-section-head">
        <span class="settings-icon">${icon('sparkles', 19)}</span>
        <div><h2 class="card-title">Assistant vocal et IA</h2><p class="card-sub">L’expert local fonctionne hors ligne. L’IA connectée est optionnelle et utilise votre propre clé.</p></div>
      </div>
      ${aiStatusMessage()}
      <form class="settings-form" data-form="ai-form" novalidate>
        <div class="form-grid">
          <div class="field full">
            <label class="checkbox-field">
              <input type="checkbox" name="voiceEnabled" ${settings.voiceEnabled !== false ? 'checked' : ''} />
              <span><strong>Lire les réponses de l’assistant à voix haute</strong><small>La synthèse vocale fonctionne dans le navigateur, sans clé API.</small></span>
            </label>
          </div>
          <div class="field full">
            <label for="voiceRate">Vitesse de lecture vocale</label>
            <div class="row-gap">
              <input id="voiceRate" name="voiceRate" type="range" min="0.7" max="1.4" step="0.1" value="${attr(rate)}" style="flex:1;" />
              <output id="voiceRateValue" for="voiceRate" style="min-width:34px;text-align:right;font-weight:700;">${formatNumber(rate, 1)}</output>
            </div>
            <span class="field-hint">0,7 = plus lent · 1,4 = plus rapide.</span>
          </div>
          <div class="field full">
            <label class="checkbox-field">
              <input type="checkbox" name="aiEnabled" ${ai.enabled ? 'checked' : ''} />
              <span><strong>Activer le mode IA connectée</strong><small>Nécessite Internet, un fournisseur compatible OpenAI et une clé API. L’assistant bascule en expert local si l’IA est indisponible.</small></span>
            </label>
          </div>
          <div class="field">
            <label for="aiProvider">Fournisseur IA</label>
            <select id="aiProvider" name="provider">
              ${optionTags([
                { value: 'deepseek', label: 'DeepSeek' },
                { value: 'openai', label: 'OpenAI' },
                { value: 'custom', label: 'Compatible OpenAI (personnalisé)' },
              ], provider)}
            </select>
          </div>
          <div class="field">
            <label for="aiModel">Modèle</label>
            <input id="aiModel" name="model" class="input" type="text" value="${attr(ai.model || '')}" placeholder="deepseek-chat" />
          </div>
          <div class="field full">
            <label for="aiBaseUrl">Adresse de l’API</label>
            <input id="aiBaseUrl" name="baseUrl" class="input" type="url" value="${attr(ai.baseUrl || '')}" placeholder="https://api.deepseek.com" />
            <span class="field-hint">Pour DeepSeek : https://api.deepseek.com · Pour OpenAI : https://api.openai.com/v1</span>
          </div>
          <div class="field full">
            <label for="aiApiKey">Clé API</label>
            <input id="aiApiKey" name="apiKey" class="input" type="password" value="${attr(ai.apiKey || '')}" placeholder="Coller votre clé ici" autocomplete="off" />
            <span class="field-hint">La clé reste dans le stockage local de ce navigateur. Pour éviter de la saisir ici, définissez DEEPSEEK_API_KEY ou OPENAI_API_KEY côté serveur et laissez ce champ vide.</span>
          </div>
        </div>
        <div class="settings-actions">
          <span class="left-note">Testez la connexion avant d’enregistrer si vous ajoutez une clé.</span>
          <button type="button" class="btn btn-secondary" data-action="test-ai">${icon('sparkles', 16)} Tester la connexion</button>
          <button type="submit" class="btn btn-primary">Enregistrer les préférences</button>
        </div>
      </form>
    </section>

    <section class="card">
      <div class="settings-section-head">
        <span class="settings-icon">${icon('download', 19)}</span>
        <div><h2 class="card-title">Données et sauvegardes</h2><p class="card-sub">Vos données sont locales. Pensez à faire une sauvegarde régulière, surtout avant de changer d’appareil.</p></div>
      </div>
      <div class="data-actions">
        ${installAction}
        <button type="button" class="data-action" data-action="export-backup"><span class="data-action-icon">${icon('download', 18)}</span><span><strong>Sauvegarder les données</strong><small>Fichier JSON complet à conserver</small></span></button>
        <button type="button" class="data-action" data-action="import-backup"><span class="data-action-icon">${icon('upload', 18)}</span><span><strong>Restaurer une sauvegarde</strong><small>Remplacer les données par un fichier JSON</small></span></button>
        <button type="button" class="data-action" data-action="export-animals-csv"><span class="data-action-icon">${icon('rabbit', 18)}</span><span><strong>Exporter les animaux</strong><small>Tableur CSV compatible Excel</small></span></button>
        <button type="button" class="data-action" data-action="export-transactions-csv"><span class="data-action-icon">${icon('wallet', 18)}</span><span><strong>Exporter les transactions</strong><small>Recettes, dépenses et modes de paiement</small></span></button>
        <button type="button" class="data-action" data-action="export-health-csv"><span class="data-action-icon">${icon('health', 18)}</span><span><strong>Exporter la santé</strong><small>Soins, traitements, coûts et délais</small></span></button>
      </div>
      <p class="detail-note">Les exports CSV utilisent le point-virgule comme séparateur, pratique pour Excel en français.</p>
    </section>

    <section class="card danger-zone">
      <div class="settings-section-head">
        <span class="settings-icon">${icon('alert', 19)}</span>
        <div><h2 class="card-title">Repartir de zéro</h2><p class="card-sub">Ces actions remplacent toutes les données de la ferme. Faites une sauvegarde avant de continuer.</p></div>
      </div>
      <div class="danger-actions">
        <button type="button" class="btn btn-secondary" data-action="reset-demo">${icon('sparkles', 16)} Charger la démonstration</button>
        <button type="button" class="btn btn-danger-soft" data-action="reset-blank">${icon('trash', 16)} Démarrer un élevage vide</button>
      </div>
      <p class="detail-note">CuniGest v${APP_VERSION} · Les données restent sur cet appareil, sauf les questions envoyées à l’IA lorsque vous activez ce mode.</p>
    </section>
  </div>`;
}

/* -------------------------------------------------------------------------- */
/*                             PERSISTANCE ET ERREURS                         */
/* -------------------------------------------------------------------------- */

function persist(message = '', { closeModal: shouldClose = true, rerender = true, navigateTo = null } = {}) {
  saveState(state);
  if (shouldClose) closeModal();
  if (message) toast(message, 'success');
  renderSidebar();
  renderBottomNav();
  if (navigateTo) {
    if (location.hash === navigateTo) {
      renderCurrentView();
    } else {
      location.hash = navigateTo;
    }
  } else if (rerender) {
    renderCurrentView();
  }
}

function resetUiAfterDataChange() {
  ui.animalSearch = '';
  ui.animalCategory = '';
  ui.animalStatus = '';
  ui.animalCage = '';
  ui.economyPeriod = 'ce-mois';
  ui.economyFilter = 'all';
  ui.healthFilter = 'all';
  ui.reportPeriod = 'ce-mois';
  ui.reportFrom = '';
  ui.reportTo = '';
  ui.assistantDraft = '';
}

function openInfoNoAnimals({ title = 'Aucun animal actif', text = 'Ajoutez d’abord un animal pour utiliser cette fonction.' } = {}) {
  openInfoModal({
    kicker: 'Élevage',
    title,
    body: `<div class="banner-note">${icon('rabbit', 18)}<span>${esc(text)}</span></div><div class="form-actions"><a class="btn btn-primary" href="#/animals" data-action="close-modal">Aller aux animaux</a></div>`,
  });
}

/* -------------------------------------------------------------------------- */
/*                             FORMULAIRES MODAUX                             */
/* -------------------------------------------------------------------------- */

function openAnimalModal(animalId = null) {
  const editing = Boolean(animalId);
  const animal = editing ? getAnimal(state, animalId) : null;
  if (editing && !animal) {
    toast('Animal introuvable.', 'error');
    return;
  }
  const model = animal || {
    id: '',
    code: actions.suggestAnimalCode(state, 'LAP'),
    name: '',
    sex: 'F',
    category: 'jeune',
    breed: '',
    birthDate: '',
    origin: 'naissance',
    entryDate: today(),
    purchasePrice: '',
    cageId: '',
    motherId: '',
    fatherId: '',
    status: 'actif',
    notes: '',
  };
  const mothers = state.animals
    .filter((item) => item.sex === 'F' && item.id !== animal?.id)
    .sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }))
    .map((item) => ({ value: item.id, label: `${animalLabel(item)}${item.status === 'actif' ? '' : ` — ${STATUS_LABELS[item.status] || item.status}`}` }));
  const fathers = state.animals
    .filter((item) => item.sex === 'M' && item.id !== animal?.id)
    .sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }))
    .map((item) => ({ value: item.id, label: `${animalLabel(item)}${item.status === 'actif' ? '' : ` — ${STATUS_LABELS[item.status] || item.status}`}` }));
  const cageOptions = state.cages.map((cage) => ({ value: cage.id, label: cage.name }));

  const body = `<input type="hidden" name="id" value="${attr(animal?.id || '')}" />
    <div class="form-grid">
      <div class="field">
        <label for="animalCode">Matricule</label>
        <input id="animalCode" name="code" class="input" type="text" value="${attr(model.code || '')}" placeholder="Ex. LAP-0001" />
        <span class="field-hint">Généré automatiquement, modifiable si besoin.</span>
      </div>
      <div class="field">
        <label for="animalName">Nom <span class="optional">(facultatif)</span></label>
        <input id="animalName" name="name" class="input" type="text" value="${attr(model.name || '')}" placeholder="Ex. Vanille" />
      </div>
      <div class="field">
        <label for="animalSex">Sexe</label>
        <select id="animalSex" name="sex">${optionTags([
          { value: 'F', label: 'Femelle' },
          { value: 'M', label: 'Mâle' },
          { value: '?', label: 'À déterminer' },
        ], model.sex)}</select>
      </div>
      <div class="field">
        <label for="animalCategory">Catégorie</label>
        <select id="animalCategory" name="category">${optionTags(CATEGORIES, model.category)}</select>
      </div>
      <div class="field">
        <label for="animalBreed">Race</label>
        <input id="animalBreed" name="breed" class="input" type="text" value="${attr(model.breed || '')}" placeholder="Ex. Néo-Zélandais" />
      </div>
      <div class="field">
        <label for="animalBirth">Date de naissance</label>
        <input id="animalBirth" name="birthDate" class="input" type="date" value="${attr(model.birthDate || '')}" />
      </div>
      <div class="field">
        <label for="animalOrigin">Origine</label>
        <select id="animalOrigin" name="origin">${optionTags(ORIGINS, model.origin)}</select>
      </div>
      <div class="field">
        <label for="animalEntry">Date d’entrée</label>
        <input id="animalEntry" name="entryDate" class="input" type="date" value="${attr(model.entryDate || today())}" />
      </div>
      <div class="field">
        <label for="animalPrice">Prix d’achat</label>
        <input id="animalPrice" name="purchasePrice" class="input" type="number" min="0" step="100" value="${attr(model.purchasePrice ?? '')}" placeholder="0" />
      </div>
      ${editing ? `<div class="field">
        <label for="animalStatus">Statut</label>
        <select id="animalStatus" name="status">${optionTags(ANIMAL_STATUSES, model.status)}</select>
        <span class="field-hint">Pour une vente avec recette, utilisez plutôt le bouton « Vendre » de la fiche.</span>
      </div>` : ''}
      <div class="field">
        <label for="animalCage">Clapier</label>
        <select id="animalCage" name="cageId">${optionTags(cageOptions, model.cageId || '', 'Aucun clapier')}</select>
      </div>
      <div class="field">
        <label for="animalMother">Mère</label>
        <select id="animalMother" name="motherId">${optionTags(mothers, model.motherId || '', 'Inconnue')}</select>
      </div>
      <div class="field">
        <label for="animalFather">Père</label>
        <select id="animalFather" name="fatherId">${optionTags(fathers, model.fatherId || '', 'Inconnu')}</select>
      </div>
      ${!editing ? `<div class="field">
        <label for="animalWeight">Poids initial (kg) <span class="optional">(facultatif)</span></label>
        <input id="animalWeight" name="initialWeight" class="input" type="number" min="0.01" step="0.01" placeholder="Ex. 2,4" />
      </div>
      <div class="field">
        <label for="animalWeightDate">Date de pesée</label>
        <input id="animalWeightDate" name="weightDate" class="input" type="date" value="${attr(today())}" />
      </div>` : ''}
      <div class="field full">
        <label for="animalNotes">Notes</label>
        <textarea id="animalNotes" name="notes" placeholder="Tempérament, historique, remarques…">${esc(model.notes || '')}</textarea>
      </div>
      ${!editing ? `<div class="field full">
        <label class="checkbox-field">
          <input type="checkbox" name="addExpense" checked />
          <span><strong>Créer une dépense d’achat</strong><small>Si l’origine est « Achat » et que le prix est renseigné, une dépense sera ajoutée dans l’économie.</small></span>
        </label>
      </div>` : ''}
    </div>
    ${!editing ? `<div class="form-note">${icon('info', 17)}<span>La mère et le père doivent être enregistrés dans l’élevage. Si vous ne les connaissez pas, laissez-les vides.</span></div>` : ''}`;

  openModal({
    kicker: 'Élevage',
    title: editing ? `Modifier ${animalLabel(animal)}` : 'Ajouter un animal',
    subtitle: editing ? 'Mettez à jour la fiche de cet animal.' : 'Enregistrez un nouveau lapin dans votre cheptel.',
    body,
    formName: 'animal-form',
    submitLabel: editing ? 'Enregistrer les modifications' : 'Ajouter l’animal',
    wide: true,
  });
}

function openWeightModal(animalId) {
  const animal = getAnimal(state, animalId);
  if (!animal) {
    toast('Animal introuvable.', 'error');
    return;
  }
  const last = lastWeightOf(animalId);
  const body = `<input type="hidden" name="animalId" value="${attr(animal.id)}" />
    <div class="form-grid">
      <div class="field">
        <label for="weightDate">Date de pesée</label>
        <input id="weightDate" name="date" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field">
        <label for="weightKg">Poids (kg)</label>
        <input id="weightKg" name="weightKg" class="input" type="number" min="0.01" max="20" step="0.01" placeholder="${last ? formatNumber(last.weightKg, 2) : 'Ex. 2,5'}" />
      </div>
      <div class="field full">
        <label for="weightNotes">Note <span class="optional">(facultatif)</span></label>
        <input id="weightNotes" name="notes" class="input" type="text" placeholder="Ex. avant vente, contrôle mensuel…" />
      </div>
    </div>`;
  openModal({
    kicker: 'Suivi du poids',
    title: 'Ajouter une pesée',
    subtitle: `${animalLabel(animal)}${last ? ` · dernier poids : ${formatNumber(last.weightKg, 2)} kg le ${mediumDate(last.date)}` : ''}`,
    body,
    formName: 'weight-form',
    submitLabel: 'Enregistrer la pesée',
    small: true,
  });
}

function openMatingModal() {
  const does = availableDoes(state);
  const bucks = availableBucks(state);
  if (does.length === 0 || bucks.length === 0) {
    const message = does.length === 0
      ? 'Aucune femelle active n’est disponible pour une nouvelle saillie. Toutes les femelles ont peut-être déjà une gestation en cours.'
      : 'Aucun mâle actif n’est enregistré. Ajoutez ou réactivez un mâle reproducteur avant d’enregistrer une saillie.';
    openInfoModal({
      kicker: 'Reproduction',
      title: 'Saillie impossible pour le moment',
      body: `<div class="banner-note">${icon('info', 18)}<span>${esc(message)}</span></div><div class="detail-note">Une femelle ne peut avoir qu’une seule saillie active à la fois. Vous pouvez vérifier les femelles déjà en gestation dans l’écran Reproduction.</div>`,
    });
    return;
  }
  const doeOptions = does.map((doe) => ({
    value: doe.id,
    label: `${animalLabel(doe)}${unweanedLitterForDoe(doe.id) ? ' — allaite encore' : ''}`,
  }));
  const buckOptions = bucks.map((buck) => ({ value: buck.id, label: animalLabel(buck) }));
  const body = `<div class="form-grid">
      <div class="field">
        <label for="matingDoe">Femelle</label>
        <select id="matingDoe" name="doeId">${optionTags(doeOptions, '')}</select>
      </div>
      <div class="field">
        <label for="matingBuck">Mâle</label>
        <select id="matingBuck" name="buckId">${optionTags(buckOptions, bucks[0]?.id || '')}</select>
      </div>
      <div class="field">
        <label for="matingDate">Date de saillie</label>
        <input id="matingDate" name="date" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field full">
        <label for="matingNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="matingNotes" name="notes" placeholder="Comportement, conditions…"></textarea>
      </div>
    </div>
    <div class="form-note">${icon('calendar', 17)}<span>La mise bas sera estimée <strong>31 jours</strong> après la saillie. Confirmez la gestation vers 12 à 14 jours, puis préparez un nid propre 5 à 7 jours avant la date prévue.</span></div>`;
  openModal({
    kicker: 'Reproduction',
    title: 'Nouvelle saillie',
    subtitle: 'Choisissez la femelle et le mâle, puis indiquez la date de saillie.',
    body,
    formName: 'mating-form',
    submitLabel: 'Enregistrer la saillie',
  });
}

function openKindlingModal(matingId = null) {
  const coming = getUpcomingKindlings(state);
  if (coming.length === 0) {
    openInfoModal({
      kicker: 'Reproduction',
      title: 'Aucune mise bas à enregistrer',
      body: `<div class="banner-note">${icon('info', 18)}<span>Aucune gestation ni saillie n’est en cours. Enregistrez d’abord une saillie pour suivre une mise bas.</span></div><div class="form-actions"><button type="button" class="btn btn-primary" data-action="close-modal">Fermer</button></div>`,
    });
    return;
  }
  let selected = null;
  if (matingId) {
    selected = coming.find((mating) => mating.id === matingId) || null;
    if (!selected) {
      toast('Cette saillie n’est plus en attente de mise bas.', 'error');
      return;
    }
  }
  const matingOptions = coming.map((mating) => {
    const doe = mating.doe;
    const days = mating.daysUntil;
    const dueText = days < 0 ? `en retard de ${Math.abs(days)} j` : days === 0 ? 'aujourd’hui' : `dans ${days} j`;
    return {
      value: mating.id,
      label: `${doe ? animalLabel(doe) : 'Femelle'} — prévue ${shortDate(mating.expectedKindlingDate)} (${dueText})`,
    };
  });
  const body = `<div class="form-grid">
      ${selected
        ? `<input type="hidden" name="matingId" value="${attr(selected.id)}" />
          <div class="field full"><span class="field-label">Femelle</span><div class="banner-note" style="margin-bottom:0;">${icon('rabbit', 18)}<span><strong>${esc(selected.doe ? animalLabel(selected.doe) : 'Femelle')}</strong> · mise bas prévue le ${esc(mediumDate(selected.expectedKindlingDate))}${selected.buck ? ` · père : ${esc(animalLabel(selected.buck))}` : ''}</span></div></div>`
        : `<div class="field full">
            <label for="kindlingMating">Saillie concernée</label>
            <select id="kindlingMating" name="matingId">${optionTags(matingOptions, '')}</select>
          </div>`}
      <div class="field">
        <label for="kindlingDate">Date de mise bas</label>
        <input id="kindlingDate" name="birthDate" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field">
        <label for="bornAlive">Nés vivants</label>
        <input id="bornAlive" name="bornAlive" class="input" type="number" min="0" max="30" step="1" placeholder="Ex. 7" />
      </div>
      <div class="field">
        <label for="stillborn">Mort-nés</label>
        <input id="stillborn" name="stillborn" class="input" type="number" min="0" max="30" step="1" value="0" />
      </div>
      <div class="field full">
        <label for="kindlingNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="kindlingNotes" name="notes" placeholder="Déroulement de la mise bas, observations…"></textarea>
      </div>
    </div>
    <div class="form-note">${icon('rabbit', 17)}<span><strong>${selected ? 'Les lapereaux' : 'Les lapereaux nés vivants'} seront créés automatiquement</strong> dans la catégorie « jeune ». Vous pourrez ensuite déterminer leur sexe, les peser et enregistrer le sevrage.</span></div>`;
  openModal({
    kicker: 'Reproduction',
    title: 'Enregistrer une mise bas',
    subtitle: selected ? 'Renseignez le nombre de lapereaux et la date de mise bas.' : 'Sélectionnez la saillie concernée et renseignez la mise bas.',
    body,
    formName: 'kindling-form',
    submitLabel: 'Enregistrer la mise bas',
  });
}

function openWeaningModal(litterId) {
  const litter = getLitter(state, litterId);
  if (!litter) {
    toast('Portée introuvable.', 'error');
    return;
  }
  if (litter.weaningDate) {
    toast('Cette portée est déjà sevrée.', 'info');
    return;
  }
  const doe = getAnimal(state, litter.doeId);
  const alive = getAliveKits(state, litter.id).length;
  const body = `<input type="hidden" name="id" value="${attr(litter.id)}" />
    <div class="form-grid">
      <div class="field">
        <label for="weaningDate">Date de sevrage</label>
        <input id="weaningDate" name="date" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field full">
        <label for="weaningNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="weaningNotes" name="notes" placeholder="Observations sur les lapereaux, alimentation, séparation…"></textarea>
      </div>
    </div>
    <div class="form-note">${icon('rabbit', 17)}<span>Portée <strong>${esc(litter.code)}</strong>${doe ? ` de ${esc(animalLabel(doe))}` : ''} · ${alive} lapereau${alive > 1 ? 'x' : ''} actif${alive > 1 ? 's' : ''}. Le sevrage se situe généralement entre 35 et 42 jours.</span></div>`;
  openModal({
    kicker: 'Reproduction',
    title: 'Enregistrer le sevrage',
    subtitle: 'La portée sera marquée comme sevrée. Les lapereaux restent dans le cheptel.',
    body,
    formName: 'weaning-form',
    submitLabel: 'Enregistrer le sevrage',
    small: true,
  });
}

function openHealthModal(eventId = null, animalId = null) {
  const editing = Boolean(eventId);
  const event = editing ? state.health.find((item) => item.id === eventId) : null;
  if (editing && !event) {
    toast('Événement santé introuvable.', 'error');
    return;
  }
  const active = activeAnimals(state);
  if (!editing && active.length === 0) {
    openInfoNoAnimals({ text: 'Ajoutez d’abord un animal actif pour enregistrer un soin ou un événement sanitaire.' });
    return;
  }
  const options = editing
    ? [...state.animals].sort((a, b) => {
        const order = { actif: 0, vendu: 1, mort: 2, abattu: 3, reforme: 4 };
        return (order[a.status] ?? 9) - (order[b.status] ?? 9) || String(a.code).localeCompare(String(b.code), 'fr', { numeric: true });
      })
    : active;
  const animalOptions = options.map((item) => ({
    value: item.id,
    label: `${animalLabel(item)}${item.status === 'actif' ? '' : ` — ${STATUS_LABELS[item.status] || item.status}`}`,
  }));
  const selectedAnimal = event?.animalId || animalId || '';
  const value = {
    type: event?.type || 'traitement',
    date: event?.date || today(),
    title: event?.title || '',
    status: event?.status || 'en_cours',
    symptoms: event?.symptoms || '',
    diagnosis: event?.diagnosis || '',
    product: event?.product || '',
    dosage: event?.dosage || '',
    withdrawalDays: event?.withdrawalDays ?? 0,
    cost: event?.cost ?? '',
    vet: event?.vet || state.farm.vetName || '',
    notes: event?.notes || '',
  };
  const body = `<input type="hidden" name="id" value="${attr(event?.id || '')}" />
    <div class="form-grid">
      <div class="field">
        <label for="healthAnimal">Animal</label>
        <select id="healthAnimal" name="animalId">${optionTags(animalOptions, selectedAnimal)}</select>
      </div>
      <div class="field">
        <label for="healthType">Type de suivi</label>
        <select id="healthType" name="type">${optionTags(HEALTH_TYPES, value.type)}</select>
      </div>
      <div class="field">
        <label for="healthDate">Date</label>
        <input id="healthDate" name="date" class="input" type="date" value="${attr(value.date)}" />
      </div>
      <div class="field">
        <label for="healthStatus">Statut</label>
        <select id="healthStatus" name="status">${optionTags(HEALTH_STATUSES, value.status)}</select>
      </div>
      <div class="field full">
        <label for="healthTitle">Intitulé</label>
        <input id="healthTitle" name="title" class="input" type="text" value="${attr(value.title)}" placeholder="Ex. Traitement respiratoire, vaccination…" />
      </div>
      <div class="field full">
        <label for="healthSymptoms">Symptômes observés <span class="optional">(facultatif)</span></label>
        <input id="healthSymptoms" name="symptoms" class="input" type="text" value="${attr(value.symptoms)}" placeholder="Ex. éternuements, nez humide, diarrhée…" />
      </div>
      <div class="field full">
        <label for="healthDiagnosis">Diagnostic <span class="optional">(facultatif)</span></label>
        <input id="healthDiagnosis" name="diagnosis" class="input" type="text" value="${attr(value.diagnosis)}" placeholder="Diagnostic ou hypothèse" />
      </div>
      <div class="field">
        <label for="healthProduct">Produit <span class="optional">(facultatif)</span></label>
        <input id="healthProduct" name="product" class="input" type="text" value="${attr(value.product)}" placeholder="Ex. amoxicilline" />
      </div>
      <div class="field">
        <label for="healthDosage">Posologie <span class="optional">(facultatif)</span></label>
        <input id="healthDosage" name="dosage" class="input" type="text" value="${attr(value.dosage)}" placeholder="Ex. selon prescription" />
      </div>
      <div class="field">
        <label for="healthWithdrawal">Délai d’attente (jours)</label>
        <input id="healthWithdrawal" name="withdrawalDays" class="input" type="number" min="0" max="365" step="1" value="${attr(value.withdrawalDays)}" />
        <span class="field-hint">Délai avant vente ou consommation de viande.</span>
      </div>
      <div class="field">
        <label for="healthCost">Coût du soin</label>
        <input id="healthCost" name="cost" class="input" type="number" min="0" step="100" value="${attr(value.cost)}" placeholder="0" />
      </div>
      <div class="field">
        <label for="healthVet">Vétérinaire <span class="optional">(facultatif)</span></label>
        <input id="healthVet" name="vet" class="input" type="text" value="${attr(value.vet)}" placeholder="Nom du vétérinaire" />
      </div>
      ${!editing ? `<div class="field">
        <label for="healthPayment">Mode de paiement</label>
        <select id="healthPayment" name="paymentMethod">${optionTags(PAYMENT_METHODS, 'especes')}</select>
      </div>` : ''}
      <div class="field full">
        <label for="healthNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="healthNotes" name="notes" placeholder="Surveillance, consignes, suite à donner…">${esc(value.notes)}</textarea>
      </div>
      ${!editing ? `<div class="field full">
        <label class="checkbox-field"><input type="checkbox" name="addExpense" checked /><span><strong>Enregistrer le coût comme dépense</strong><small>La dépense sera créée dans l’économie et restera synchronisée avec ce soin.</small></span></label>
      </div>` : ''}
    </div>
    ${event?.transactionId ? `<div class="form-note">${icon('wallet', 17)}<span>Une dépense est déjà liée à ce soin. Son montant sera synchronisé avec le coût saisi.</span></div>` : ''}
    <div class="form-note${value.type === 'mortalite' ? ' is-warning' : ''}">${icon('info', 17)}<span>${esc(editing ? 'Modifier un décès met à jour le statut de l’animal. En cas de suppression, l’animal redeviendra actif si aucun autre décès n’est enregistré.' : 'Un décès clôture automatiquement la fiche de l’animal. Un délai d’attente commence à la date du soin.')}</span></div>`;

  openModal({
    kicker: 'Santé',
    title: editing ? 'Modifier le suivi santé' : 'Ajouter un soin',
    subtitle: editing ? 'Mettez à jour les informations de ce suivi.' : 'Enregistrez un traitement, une vaccination, un contrôle ou un décès.',
    body,
    formName: 'health-form',
    submitLabel: editing ? 'Enregistrer les modifications' : 'Ajouter le suivi',
    wide: true,
  });
}

function openFeedModal(feedId = null) {
  const editing = Boolean(feedId);
  const feed = editing ? state.feedItems.find((item) => item.id === feedId) : null;
  if (editing && !feed) {
    toast('Aliment introuvable.', 'error');
    return;
  }
  const model = feed || {
    name: '',
    category: 'concentre',
    unit: 'kg',
    stockQty: '',
    minStock: '',
    unitPrice: '',
    supplier: '',
    notes: '',
  };
  const body = `<input type="hidden" name="id" value="${attr(feed?.id || '')}" />
    <div class="form-grid">
      <div class="field">
        <label for="feedName">Nom de l’aliment</label>
        <input id="feedName" name="name" class="input" type="text" value="${attr(model.name || '')}" placeholder="Ex. Provende de croissance" />
      </div>
      <div class="field">
        <label for="feedCategory">Catégorie</label>
        <select id="feedCategory" name="category">${optionTags(FEED_CATEGORIES, model.category)}</select>
      </div>
      <div class="field">
        <label for="feedUnit">Unité</label>
        <select id="feedUnit" name="unit">${optionTags(FEED_UNITS, model.unit)}</select>
      </div>
      <div class="field">
        <label for="feedStock">${editing ? 'Stock actuel' : 'Stock initial'}</label>
        <input id="feedStock" name="stockQty" class="input" type="number" min="0" step="0.01" value="${attr(model.stockQty ?? 0)}" />
        ${editing ? '<span class="field-hint">Toute variation crée un ajustement dans l’historique des mouvements.</span>' : ''}
      </div>
      <div class="field">
        <label for="feedMin">Seuil d’alerte</label>
        <input id="feedMin" name="minStock" class="input" type="number" min="0" step="0.01" value="${attr(model.minStock ?? 0)}" />
      </div>
      <div class="field">
        <label for="feedPrice">Prix unitaire</label>
        <input id="feedPrice" name="unitPrice" class="input" type="number" min="0" step="10" value="${attr(model.unitPrice ?? 0)}" />
      </div>
      <div class="field full">
        <label for="feedSupplier">Fournisseur <span class="optional">(facultatif)</span></label>
        <input id="feedSupplier" name="supplier" class="input" type="text" value="${attr(model.supplier || '')}" placeholder="Ex. Provendi CI" />
      </div>
      <div class="field full">
        <label for="feedNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="feedNotes" name="notes" placeholder="Formule, qualité, remarques…">${esc(model.notes || '')}</textarea>
      </div>
    </div>`;
  openModal({
    kicker: 'Alimentation',
    title: editing ? 'Modifier l’aliment' : 'Ajouter un aliment',
    subtitle: editing ? 'Mettez à jour les informations et le seuil d’alerte.' : 'Créez une référence de stock pour suivre vos quantités et vos coûts.',
    body,
    formName: 'feed-form',
    submitLabel: editing ? 'Enregistrer les modifications' : 'Ajouter l’aliment',
  });
}

function openRestockModal(feedId = null) {
  const feeds = [...state.feedItems].sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
  if (feeds.length === 0) {
    openInfoModal({
      kicker: 'Alimentation',
      title: 'Aucun aliment à réapprovisionner',
      body: `<div class="banner-note">${icon('feed', 18)}<span>Ajoutez d’abord une référence d’aliment pour enregistrer une entrée de stock.</span></div><div class="form-actions"><a class="btn btn-primary" href="#/feed" data-action="close-modal">Retour à l’alimentation</a></div>`,
    });
    return;
  }
  const target = feedId ? feeds.find((feed) => feed.id === feedId) : null;
  const selected = target?.id || feeds[0].id;
  const feedOptions = feeds.map((feed) => ({
    value: feed.id,
    label: `${feed.name} — stock ${formatNumber(feed.stockQty, Number.isInteger(Number(feed.stockQty)) ? 0 : 1)} ${feed.unit}`,
  }));
  const body = `<div class="form-grid">
      <div class="field full">
        <label for="restockFeed">Aliment</label>
        <select id="restockFeed" name="feedId">${optionTags(feedOptions, selected)}</select>
      </div>
      <div class="field">
        <label for="restockQty">Quantité reçue</label>
        <input id="restockQty" name="qty" class="input" type="number" min="0.01" step="0.01" placeholder="Ex. 50" />
      </div>
      <div class="field">
        <label for="restockUnitCost">Coût unitaire</label>
        <input id="restockUnitCost" name="unitCost" class="input" type="number" min="0" step="10" value="${attr(target?.unitPrice ?? '')}" placeholder="${target ? formatNumber(target.unitPrice, 0) : 'Prix par unité'}" />
        <span class="field-hint">Si vide, le prix actuel de l’aliment est utilisé.</span>
      </div>
      <div class="field">
        <label for="restockDate">Date</label>
        <input id="restockDate" name="date" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field">
        <label for="restockPayment">Mode de paiement</label>
        <select id="restockPayment" name="paymentMethod">${optionTags(PAYMENT_METHODS, 'especes')}</select>
      </div>
      <div class="field full">
        <label for="restockNotes">Note <span class="optional">(facultatif)</span></label>
        <input id="restockNotes" name="notes" class="input" type="text" placeholder="Ex. livraison du fournisseur, achat groupé…" />
      </div>
      <div class="field full">
        <label class="checkbox-field"><input type="checkbox" name="addExpense" checked /><span><strong>Enregistrer l’achat comme dépense</strong><small>Le montant (quantité × coût unitaire) sera ajouté à l’économie.</small></span></label>
      </div>
    </div>`;
  openModal({
    kicker: 'Alimentation',
    title: 'Entrée de stock',
    subtitle: 'Enregistrez un achat ou une réception de stock.',
    body,
    formName: 'restock-form',
    submitLabel: 'Enregistrer l’entrée',
  });
}

function openConsumeModal(feedId = null) {
  const feeds = [...state.feedItems].sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
  if (feeds.length === 0) {
    openInfoModal({
      kicker: 'Alimentation',
      title: 'Aucun aliment à sortir',
      body: `<div class="banner-note">${icon('feed', 18)}<span>Ajoutez d’abord une référence d’aliment pour enregistrer une sortie de stock.</span></div>`,
    });
    return;
  }
  const selected = feedId && feeds.some((feed) => feed.id === feedId) ? feedId : feeds[0].id;
  const feedOptions = feeds.map((feed) => ({
    value: feed.id,
    label: `${feed.name} — stock ${formatNumber(feed.stockQty, Number.isInteger(Number(feed.stockQty)) ? 0 : 1)} ${feed.unit}`,
  }));
  const body = `<div class="form-grid">
      <div class="field full">
        <label for="consumeFeed">Aliment</label>
        <select id="consumeFeed" name="feedId">${optionTags(feedOptions, selected)}</select>
      </div>
      <div class="field">
        <label for="consumeQty">Quantité distribuée</label>
        <input id="consumeQty" name="qty" class="input" type="number" min="0.01" step="0.01" placeholder="Ex. 8" />
      </div>
      <div class="field">
        <label for="consumeDate">Date</label>
        <input id="consumeDate" name="date" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field full">
        <label for="consumeNotes">Note <span class="optional">(facultatif)</span></label>
        <input id="consumeNotes" name="notes" class="input" type="text" placeholder="Ex. distribution du matin, ration des femelles…" />
      </div>
    </div>
    <div class="form-note">${icon('info', 17)}<span>La sortie diminue le stock sans créer de dépense : une dépense est enregistrée lors de l’achat. Utilisez cette fiche pour suivre la consommation réelle.</span></div>`;
  openModal({
    kicker: 'Alimentation',
    title: 'Sortie de stock',
    subtitle: 'Enregistrez la quantité consommée ou distribuée.',
    body,
    formName: 'consume-form',
    submitLabel: 'Enregistrer la sortie',
  });
}

function syncTransactionAnimalField(form) {
  const typeInput = form.querySelector('input[name="type"]');
  const categorySelect = form.querySelector('#txCategory');
  const animalField = form.querySelector('.js-sale-animal');
  const animalSelect = animalField?.querySelector('select');
  const isSale = typeInput?.value === 'revenu' && categorySelect?.value === 'vente_animaux';
  if (animalField) animalField.classList.toggle('hidden', !isSale);
  if (animalSelect) {
    animalSelect.disabled = !isSale;
    if (!isSale) animalSelect.value = '';
  }
}

function openTransactionModal(type = 'depense', transactionId = null) {
  const editing = Boolean(transactionId);
  const transaction = editing ? state.transactions.find((item) => item.id === transactionId) : null;
  if (editing && !transaction) {
    toast('Transaction introuvable.', 'error');
    return;
  }
  const txType = editing ? transaction.type : type === 'revenu' ? 'revenu' : 'depense';
  const categoryOptions = txType === 'revenu' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const category = transaction?.category || (txType === 'revenu' ? 'vente_animaux' : 'alimentation');
  const animalPool = txType === 'revenu'
    ? [
        ...new Map(
          [
            ...activeAnimals(state),
            ...(transaction?.animalId ? state.animals.filter((animal) => animal.id === transaction.animalId) : []),
          ]
            .filter(Boolean)
            .map((animal) => [animal.id, animal]),
        ).values(),
      ].sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }))
    : [];
  const animalOptions = animalPool.map((animal) => ({
    value: animal.id,
    label: `${animalLabel(animal)}${animal.status === 'actif' ? '' : ` — ${STATUS_LABELS[animal.status] || animal.status}`}`,
  }));
  const isSale = txType === 'revenu' && category === 'vente_animaux';
  const body = `<input type="hidden" name="id" value="${attr(transaction?.id || '')}" />
    <input type="hidden" name="type" value="${attr(txType)}" />
    <div class="form-grid">
      <div class="field">
        <label for="txDate">Date</label>
        <input id="txDate" name="date" class="input" type="date" value="${attr(transaction?.date || today())}" />
      </div>
      <div class="field">
        <label for="txCategory">Catégorie</label>
        <select id="txCategory" name="category">${optionTags(categoryOptions, category)}</select>
      </div>
      <div class="field">
        <label for="txAmount">Montant</label>
        <input id="txAmount" name="amount" class="input" type="number" min="1" step="1" value="${attr(transaction?.amount ?? '')}" placeholder="0" />
      </div>
      <div class="field">
        <label for="txPayment">Mode de paiement</label>
        <select id="txPayment" name="paymentMethod">${optionTags(PAYMENT_METHODS, transaction?.paymentMethod || 'especes')}</select>
      </div>
      <div class="field full">
        <label for="txLabel">Libellé <span class="optional">(facultatif)</span></label>
        <input id="txLabel" name="label" class="input" type="text" value="${attr(transaction?.label || '')}" placeholder="${txType === 'revenu' ? 'Ex. Vente de 2 lapins, vente de fumier…' : 'Ex. Achat de provende, soin…'}" />
        <span class="field-hint">Si vide, la catégorie sera utilisée comme libellé.</span>
      </div>
      <div class="field">
        <label for="txQuantity">Quantité <span class="optional">(facultatif)</span></label>
        <input id="txQuantity" name="quantity" class="input" type="number" min="1" step="1" value="${attr(transaction?.quantity ?? 1)}" />
      </div>
      ${txType === 'revenu' ? `<div class="field js-sale-animal${isSale ? '' : ' hidden'}">
        <label for="txAnimal">Animal vendu <span class="optional">(facultatif)</span></label>
        <select id="txAnimal" name="animalId" ${isSale ? '' : 'disabled'}>${optionTags(animalOptions, transaction?.animalId || '', 'Vente en lot / sans animal')}</select>
        <span class="field-hint">Si un animal est choisi, il passera au statut Vendu et la recette sera liée à sa fiche.</span>
      </div>` : ''}
      <div class="field full">
        <label for="txNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="txNotes" name="notes" placeholder="Client, facture, details…">${esc(transaction?.notes || '')}</textarea>
      </div>
    </div>
    ${txType === 'revenu' ? `<div class="form-note">${icon('wallet', 17)}<span>Une vente liée à un animal met automatiquement sa fiche au statut <strong>Vendu</strong>. Pour les ventes en lot, laissez « Vente en lot / sans animal ».</span></div>` : ''}`;
  openModal({
    kicker: 'Économie',
    title: editing ? 'Modifier la transaction' : txType === 'revenu' ? 'Ajouter un revenu' : 'Ajouter une dépense',
    subtitle: editing ? 'Ajustez les informations de cette écriture.' : txType === 'revenu' ? 'Enregistrez une vente, une subvention ou toute autre recette.' : 'Enregistrez un achat, un soin ou toute autre dépense.',
    body,
    formName: 'transaction-form',
    submitLabel: editing ? 'Enregistrer les modifications' : 'Enregistrer la transaction',
    wide: true,
  });
  const form = qs('[data-form="transaction-form"]', byId('modal'));
  if (form) syncTransactionAnimalField(form);
}

function openSellModal(animalId) {
  const animal = getAnimal(state, animalId);
  if (!animal) {
    toast('Animal introuvable.', 'error');
    return;
  }
  if (animal.status !== 'actif') {
    toast('Cet animal n’est pas actif.', 'info');
    return;
  }
  const body = `<input type="hidden" name="animalId" value="${attr(animal.id)}" />
    <div class="form-grid">
      <div class="field">
        <label for="sellDate">Date de vente</label>
        <input id="sellDate" name="date" class="input" type="date" value="${attr(today())}" />
      </div>
      <div class="field">
        <label for="sellPrice">Prix de vente</label>
        <input id="sellPrice" name="price" class="input" type="number" min="1" step="100" placeholder="${formatNumber(animal.salePrice || 0) || '0'}" />
      </div>
      <div class="field">
        <label for="sellPayment">Mode de paiement</label>
        <select id="sellPayment" name="paymentMethod">${optionTags(PAYMENT_METHODS, 'especes')}</select>
      </div>
      <div class="field">
        <label for="sellLabel">Libellé <span class="optional">(facultatif)</span></label>
        <input id="sellLabel" name="label" class="input" type="text" placeholder="Ex. Vente à un particulier" />
      </div>
      <div class="field full">
        <label for="sellNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="sellNotes" name="notes" placeholder="Acheteur, poids, conditions…"></textarea>
      </div>
    </div>
    <div class="form-note">${icon('wallet', 17)}<span>L’animal passera au statut <strong>Vendu</strong> et une recette sera créée dans l’économie. La fiche reste consultable.</span></div>`;
  openModal({
    kicker: 'Économie',
    title: 'Vendre l’animal',
    subtitle: `${animalLabel(animal)} · ${categoryPillText(animal.category)} · ${ageLabel(animal.birthDate)}`,
    body,
    formName: 'sell-form',
    submitLabel: 'Enregistrer la vente',
  });
}

function categoryPillText(category) {
  return CATEGORY_LABELS[category] || category;
}

function openCageModal(cageId = null) {
  const editing = Boolean(cageId);
  const cage = editing ? state.cages.find((item) => item.id === cageId) : null;
  if (editing && !cage) {
    toast('Clapier introuvable.', 'error');
    return;
  }
  const model = cage || { name: '', type: 'mixte', capacity: 6, location: '', notes: '' };
  const body = `<input type="hidden" name="id" value="${attr(cage?.id || '')}" />
    <div class="form-grid">
      <div class="field">
        <label for="cageName">Nom du clapier</label>
        <input id="cageName" name="name" class="input" type="text" value="${attr(model.name || '')}" placeholder="Ex. Maternité 1" />
      </div>
      <div class="field">
        <label for="cageType">Type</label>
        <select id="cageType" name="type">${optionTags(CAGE_TYPES, model.type)}</select>
      </div>
      <div class="field">
        <label for="cageCapacity">Capacité (animaux)</label>
        <input id="cageCapacity" name="capacity" class="input" type="number" min="1" max="200" step="1" value="${attr(model.capacity)}" />
      </div>
      <div class="field">
        <label for="cageLocation">Emplacement <span class="optional">(facultatif)</span></label>
        <input id="cageLocation" name="location" class="input" type="text" value="${attr(model.location || '')}" placeholder="Ex. hangar principal" />
      </div>
      <div class="field full">
        <label for="cageNotes">Note <span class="optional">(facultatif)</span></label>
        <textarea id="cageNotes" name="notes" placeholder="Remarques sur l’entretien, l’équipement…">${esc(model.notes || '')}</textarea>
      </div>
    </div>`;
  openModal({
    kicker: 'Élevage',
    title: editing ? 'Modifier le clapier' : 'Ajouter un clapier',
    subtitle: editing ? 'Mettez à jour les informations de ce clapier.' : 'Définissez un espace de logement et sa capacité.',
    body,
    formName: 'cage-form',
    submitLabel: editing ? 'Enregistrer les modifications' : 'Ajouter le clapier',
  });
}

/* -------------------------------------------------------------------------- */
/*                           SOUMISSION DES FORMULAIRES                       */
/* -------------------------------------------------------------------------- */

async function handleDataForm(form) {
  const kind = form.dataset.form;
  clearFormError(form);
  setFormBusy(form, true);
  try {
    const data = modalFormData(form);
    if (kind === 'animal-form') {
      if (data.id) {
        actions.updateAnimal(state, data.id, data);
        persist('Fiche animal mise à jour.');
      } else {
        const animal = actions.addAnimal(state, data);
        persist('Nouvel animal ajouté à l’élevage.', {
          closeModal: true,
          navigateTo: `#/animal/${encodeURIComponent(animal.id)}`,
        });
      }
      return;
    }
    if (kind === 'weight-form') {
      actions.addWeight(state, data);
      persist('Pesée enregistrée.');
      return;
    }
    if (kind === 'mating-form') {
      const mating = actions.addMating(state, data);
      persist(`Saillie enregistrée. Mise bas prévue le ${mediumDate(mating.expectedKindlingDate)}.`);
      return;
    }
    if (kind === 'kindling-form') {
      const result = actions.recordKindling(state, data.matingId, data);
      const kitWord = result.kits.length === 1 ? 'lapereau créé' : 'lapereaux créés';
      persist(`Mise bas enregistrée. ${result.kits.length} ${kitWord}.`);
      return;
    }
    if (kind === 'weaning-form') {
      actions.recordWeaning(state, data.id, data);
      persist('Sevrage enregistré.');
      return;
    }
    if (kind === 'health-form') {
      if (data.id) {
        actions.updateHealth(state, data.id, data);
        persist('Suivi santé mis à jour.');
      } else {
        actions.addHealth(state, data);
        persist('Suivi santé enregistré.');
      }
      return;
    }
    if (kind === 'feed-form') {
      if (data.id) {
        actions.updateFeedItem(state, data.id, data);
        persist('Aliment mis à jour.');
      } else {
        actions.addFeedItem(state, data);
        persist('Aliment ajouté au stock.');
      }
      return;
    }
    if (kind === 'restock-form') {
      const result = actions.restockFeed(state, data);
      persist(result.transaction ? 'Entrée de stock enregistrée et dépense ajoutée.' : 'Entrée de stock enregistrée.');
      return;
    }
    if (kind === 'consume-form') {
      actions.consumeFeed(state, data);
      persist('Sortie de stock enregistrée.');
      return;
    }
    if (kind === 'transaction-form') {
      if (data.id) {
        actions.updateTransaction(state, data.id, data);
        persist('Transaction mise à jour.');
      } else {
        actions.addTransaction(state, data);
        const sale = data.type === 'revenu' && data.category === 'vente_animaux' && data.animalId;
        persist(sale ? 'Vente enregistrée. L’animal est maintenant marqué vendu.' : 'Transaction enregistrée.');
      }
      return;
    }
    if (kind === 'sell-form') {
      actions.sellAnimal(state, data);
      persist('Vente enregistrée. L’animal est maintenant marqué vendu.');
      return;
    }
    if (kind === 'cage-form') {
      if (data.id) {
        actions.updateCage(state, data.id, data);
        persist('Clapier mis à jour.');
      } else {
        actions.addCage(state, data);
        persist('Clapier ajouté.');
      }
      return;
    }
    if (kind === 'farm-form') {
      const name = String(data.name || '').trim();
      if (!name) throw new Error('Le nom de l’élevage est requis.');
      const currency = String(data.currency || '').trim() || 'FCFA';
      const startDate = String(data.startDate || '').trim();
      if (!startDate) throw new Error('La date de début est requise.');
      if (startDate > today()) throw new Error('La date de début ne peut pas être dans le futur.');
      const openingCash = Number(data.openingCash || 0);
      if (!Number.isFinite(openingCash) || openingCash < 0) throw new Error('La trésorerie de départ doit être un nombre positif.');
      state.farm = {
        ...state.farm,
        name,
        manager: String(data.manager || '').trim(),
        country: String(data.country || '').trim() || 'Côte d’Ivoire',
        location: String(data.location || '').trim(),
        phone: String(data.phone || '').trim(),
        currency,
        startDate,
        openingCash,
        vetName: String(data.vetName || '').trim(),
        vetPhone: String(data.vetPhone || '').trim(),
      };
      persist('Informations de la ferme enregistrées.');
      return;
    }
    if (kind === 'ai-form') {
      const enabled = data.aiEnabled === 'on';
      const provider = ['deepseek', 'openai', 'custom'].includes(data.provider) ? data.provider : 'deepseek';
      const defaults = AI_PROVIDER_DEFAULTS[provider];
      const baseUrl = String(data.baseUrl || '').trim() || defaults.baseUrl;
      const model = String(data.model || '').trim() || defaults.model;
      if (enabled && (!baseUrl || !model)) {
        throw new Error('Renseignez l’adresse de l’API et le modèle pour activer l’IA.');
      }
      state.settings.voiceEnabled = data.voiceEnabled === 'on';
      const rate = Number(data.voiceRate);
      state.settings.voiceRate = Number.isFinite(rate) ? Math.min(1.4, Math.max(0.7, rate)) : 1;
      state.settings.ai = {
        ...state.settings.ai,
        enabled,
        provider,
        baseUrl,
        model,
        apiKey: String(data.apiKey || '').trim(),
      };
      ui.assistantVoice = state.settings.voiceEnabled;
      if (!enabled && ui.assistantMode === 'ia') ui.assistantMode = 'expert';
      persist('Préférences de l’assistant enregistrées.');
      return;
    }
    if (kind === 'report-custom') {
      const from = String(data.from || '').trim();
      const to = String(data.to || '').trim();
      if (!from || !to) throw new Error('Choisissez une date de début et une date de fin.');
      if (from > to) throw new Error('La date de début doit précéder la date de fin.');
      ui.reportPeriod = 'personnalise';
      ui.reportFrom = from;
      ui.reportTo = to;
      renderCurrentView();
      return;
    }
    throw new Error('Formulaire inconnu.');
  } catch (error) {
    console.error(error);
    showFormError(form, error?.message || 'Une erreur est survenue. Vérifiez les informations saisies.');
  } finally {
    setFormBusy(form, false);
  }
}

/* -------------------------------------------------------------------------- */
/*                           EXPORTS, RESTAURATION, IA                         */
/* -------------------------------------------------------------------------- */

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadCSV(filename, rows) {
  downloadFile(filename, `\uFEFF${toCSV(rows)}`, 'text/csv;charset=utf-8');
}

function animalsCSV() {
  const header = [
    'Matricule', 'Nom', 'Sexe', 'Catégorie', 'Race', 'Date de naissance', 'Âge', 'Statut',
    'Clapier', 'Mère', 'Père', 'Portée', 'Origine', 'Date d’entrée', 'Prix d’achat',
    'Date de vente', 'Prix de vente', 'Date de décès', 'Notes',
  ];
  const rows = state.animals
    .slice()
    .sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }))
    .map((animal) => {
      const mother = animal.motherId ? getAnimal(state, animal.motherId) : null;
      const father = animal.fatherId ? getAnimal(state, animal.fatherId) : null;
      return [
        animal.code,
        animal.name || '',
        SEX_LABELS[animal.sex] || animal.sex,
        CATEGORY_LABELS[animal.category] || animal.category,
        animal.breed || '',
        animal.birthDate || '',
        ageLabel(animal.birthDate),
        STATUS_LABELS[animal.status] || animal.status,
        state.cages.find((cage) => cage.id === animal.cageId)?.name || '',
        mother ? animalLabel(mother) : '',
        father ? animalLabel(father) : '',
        animal.litterId ? getLitter(state, animal.litterId)?.code || '' : '',
        ORIGIN_LABELS[animal.origin] || animal.origin,
        animal.entryDate || '',
        animal.purchasePrice || 0,
        animal.saleDate || '',
        animal.salePrice ?? '',
        animal.deathDate || '',
        animal.notes || '',
      ];
    });
  return [header, ...rows];
}

function transactionsCSV(transactions = state.transactions) {
  const header = ['Date', 'Type', 'Catégorie', 'Libellé', 'Montant', 'Mode de paiement', 'Animal', 'Note'];
  const rows = [...transactions]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((transaction) => {
      const isIncome = transaction.type === 'revenu';
      const category = (isIncome ? INCOME_LABELS : EXPENSE_LABELS)[transaction.category] || transaction.category;
      const animal = transaction.animalId ? getAnimal(state, transaction.animalId) : null;
      return [
        transaction.date,
        isIncome ? 'Revenu' : 'Dépense',
        category,
        transaction.label || '',
        Number(transaction.amount) || 0,
        PAYMENT_LABELS[transaction.paymentMethod] || transaction.paymentMethod || '',
        animal ? animalLabel(animal) : '',
        transaction.notes || '',
      ];
    });
  return [header, ...rows];
}

function healthCSV() {
  const header = [
    'Date', 'Animal', 'Type', 'Intitulé', 'Symptômes', 'Diagnostic', 'Produit', 'Posologie',
    'Délai d’attente (jours)', 'Fin du délai', 'Coût', 'Vétérinaire', 'Statut', 'Notes',
  ];
  const rows = [...state.health]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((event) => {
      const animal = getAnimal(state, event.animalId);
      return [
        event.date,
        animal ? animalLabel(animal) : '',
        HEALTH_TYPE_LABELS[event.type] || event.type,
        event.title || '',
        event.symptoms || '',
        event.diagnosis || '',
        event.product || '',
        event.dosage || '',
        event.withdrawalDays || 0,
        event.withdrawalEnd || '',
        Number(event.cost) || 0,
        event.vet || '',
        event.status === 'en_cours' ? 'En cours' : 'Terminé',
        event.notes || '',
      ];
    });
  return [header, ...rows];
}

function exportBackup() {
  downloadFile(`cunigest-sauvegarde-${today()}.json`, exportBackupJSON(state), 'application/json;charset=utf-8');
  toast('Sauvegarde téléchargée. Conservez-la dans un endroit sûr.', 'success');
}

function importBackup() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.style.display = 'none';
  document.body.appendChild(input);
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseBackupJSON(text);
      const confirmed = await askConfirm({
        title: 'Restaurer cette sauvegarde ?',
        message: 'Toutes les données actuelles de la ferme seront remplacées par le contenu du fichier. Cette action est irréversible.',
        confirmLabel: 'Restaurer',
        cancelLabel: 'Annuler',
        tone: 'primary',
        iconName: 'upload',
      });
      if (!confirmed) return;
      state = imported;
      saveState(state);
      afterExternalStateChange('Sauvegarde restaurée. Vos données sont de nouveau disponibles.');
    } catch (error) {
      console.error(error);
      toast(`Import impossible : ${error?.message || 'fichier illisible.'}`, 'error');
    }
  });
  input.click();
}

function afterExternalStateChange(message) {
  resetAssistantConversation();
  resetUiAfterDataChange();
  ui.assistantMode = 'expert';
  ui.assistantVoice = state.settings.voiceEnabled !== false;
  onboardingDraft = null;
  onboardingCanCancel = false;
  closeModal();
  closeSheet();
  closeConfirm();
  const onboardingDialog = byId('onboardingDialog');
  if (onboardingDialog?.open) onboardingDialog.close();
  if (location.hash !== '#/dashboard') {
    location.hash = '#/dashboard';
  } else {
    renderAll({ scroll: true });
  }
  if (message) toast(message, 'success');
}

async function resetToDemo() {
  const confirmed = await askConfirm({
    title: 'Charger la ferme de démonstration ?',
    message: 'Toutes les données actuelles de la ferme seront remplacées par les 26 animaux fictifs, les portées, les stocks et les transactions de démonstration. Vos préférences d’assistant sont conservées.',
    confirmLabel: 'Charger la démo',
    cancelLabel: 'Annuler',
    tone: 'danger',
  });
  if (!confirmed) return;
  const previousSettings = state?.settings ? JSON.parse(JSON.stringify(state.settings)) : null;
  const demo = loadDemoState();
  if (previousSettings) {
    demo.settings = previousSettings;
    saveState(demo);
  }
  state = demo;
  afterExternalStateChange('Ferme de démonstration chargée. Vous pouvez tout explorer librement.');
}

async function resetToBlank() {
  const confirmed = await askConfirm({
    title: 'Démarrer un élevage vide ?',
    message: 'Tous les animaux, portées, soins, aliments et transactions seront définitivement effacés de cet appareil. Vos préférences d’assistant seront conservées. Faites une sauvegarde avant de continuer.',
    confirmLabel: 'Effacer et recommencer',
    cancelLabel: 'Annuler',
    tone: 'danger',
  });
  if (!confirmed) return;
  const fresh = createBlankState();
  fresh.meta.onboarded = true;
  fresh.meta.demo = false;
  fresh.settings = JSON.parse(JSON.stringify(state.settings || fresh.settings));
  saveState(fresh);
  state = fresh;
  afterExternalStateChange('Votre élevage a été réinitialisé. Il ne reste plus qu’à ajouter vos animaux.');
}

async function handleTestAI(button) {
  if (!button || button.disabled) return;
  const form = button.closest('form');
  if (!form) return;
  const data = modalFormData(form);
  const provider = ['deepseek', 'openai', 'custom'].includes(data.provider) ? data.provider : 'deepseek';
  const defaults = AI_PROVIDER_DEFAULTS[provider];
  const baseUrl = String(data.baseUrl || '').trim() || defaults.baseUrl;
  const model = String(data.model || '').trim() || defaults.model;
  if (!baseUrl || !model) {
    toast('Renseignez l’adresse de l’API et le modèle avant de tester la connexion.', 'error');
    return;
  }
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Test en cours…';
  try {
    const answer = await testAIConnection({
      settings: {
        ...state.settings,
        ai: {
          ...state.settings.ai,
          enabled: true,
          provider,
          baseUrl,
          model,
          apiKey: String(data.apiKey || '').trim(),
        },
      },
    });
    const preview = String(answer || '').slice(0, 140);
    toast(`Connexion IA réussie${preview ? ` : « ${preview} »` : ''}`, 'success');
  } catch (error) {
    console.error(error);
    toast(`Test IA échoué : ${error?.message || 'connexion impossible.'}`, 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}

/* -------------------------------------------------------------------------- */
/*                                ACTIONS UI                                  */
/* -------------------------------------------------------------------------- */

async function handleAction(action, element) {
  const id = element?.dataset?.id || '';
  switch (action) {
    case 'open-assistant':
      openAssistant();
      return;
    case 'close-assistant':
      closeAssistantDialog();
      return;
    case 'assistant-toggle-voice':
      toggleAssistantVoice();
      return;
    case 'assistant-mode': {
      if (ui.assistantPending) return;
      const mode = element.dataset.mode === 'ia' ? 'ia' : 'expert';
      if (mode === 'ia' && !aiEnabled()) {
        toast('Activez d’abord le mode IA dans les paramètres pour l’utiliser.', 'info');
        return;
      }
      ui.assistantMode = mode;
      renderAssistant();
      window.setTimeout(scrollAssistantToBottom, 20);
      return;
    }
    case 'assistant-suggest':
      await sendAssistantMessage(element.dataset.question || '');
      return;
    case 'assistant-mic':
      handleAssistantMic();
      return;
    case 'open-more':
      openSheet();
      return;
    case 'close-sheet':
      closeSheet();
      return;
    case 'close-modal':
      closeModal();
      return;
    case 'install-app':
      closeSheet();
      await installApp();
      return;
    case 'start-new-farm':
      await leaveDemoToCreateFarm();
      return;
    case 'onboarding-demo':
      completeOnboardingDemo();
      return;
    case 'onboarding-create':
      onboardingStep = 'create';
      renderOnboarding();
      return;
    case 'onboarding-back':
      onboardingStep = 'choice';
      renderOnboarding();
      return;
    case 'onboarding-close':
      if (onboardingCanCancel) {
        const onboardingDialog = byId('onboardingDialog');
        if (onboardingDialog?.open) onboardingDialog.close();
        onboardingDraft = null;
        onboardingCanCancel = false;
      }
      return;
    case 'add-animal':
      openAnimalModal();
      return;
    case 'edit-animal':
      openAnimalModal(id);
      return;
    case 'delete-animal': {
      const animal = getAnimal(state, id);
      if (!animal) return;
      const confirmed = await askConfirm({
        title: `Supprimer la fiche de ${animalLabel(animal)} ?`,
        message: 'La fiche sera supprimée définitivement. Si l’animal possède un historique (santé, poids, ventes, portées), la suppression sera refusée pour le préserver.',
        confirmLabel: 'Supprimer',
        cancelLabel: 'Annuler',
        tone: 'danger',
      });
      if (!confirmed) return;
      actions.deleteAnimal(state, id);
      persist('Fiche animal supprimée.', { navigateTo: '#/animals' });
      return;
    }
    case 'add-weight':
      openWeightModal(id);
      return;
    case 'add-health':
      openHealthModal(null, id || null);
      return;
    case 'edit-health':
      openHealthModal(id);
      return;
    case 'finish-health': {
      const event = state.health.find((item) => item.id === id);
      if (!event) return;
      actions.finishHealth(state, id);
      persist('Le soin est marqué comme terminé.');
      return;
    }
    case 'delete-health': {
      const event = state.health.find((item) => item.id === id);
      if (!event) return;
      const animal = getAnimal(state, event.animalId);
      const extra = event.type === 'mortalite' && animal?.status === 'mort'
        ? ` ${animalLabel(animal)} redeviendra actif s’il n’y a pas d’autre décès enregistré.`
        : ' Le coût éventuellement lié à ce soin sera supprimé de l’économie.';
      const confirmed = await askConfirm({
        title: 'Supprimer ce suivi santé ?',
        message: `Cet événement sera retiré du registre.${extra}`,
        confirmLabel: 'Supprimer',
        cancelLabel: 'Annuler',
        tone: 'danger',
      });
      if (!confirmed) return;
      actions.deleteHealth(state, id);
      persist('Suivi santé supprimé.');
      return;
    }
    case 'confirm-pregnancy': {
      const mating = state.matings.find((item) => item.id === id);
      if (!mating) return;
      const doe = getAnimal(state, mating.doeId);
      actions.confirmPregnancy(state, id);
      persist(`Gestation confirmée pour ${doe ? animalLabel(doe) : 'la femelle'}.`);
      return;
    }
    case 'mark-not-pregnant': {
      const mating = state.matings.find((item) => item.id === id);
      if (!mating) return;
      const doe = getAnimal(state, mating.doeId);
      const confirmed = await askConfirm({
        title: 'Déclarer la femelle non gestante ?',
        message: `${doe ? animalLabel(doe) : 'La femelle'} sera considérée comme non gestante. La saillie sera clôturée sans mise bas.`,
        confirmLabel: 'Déclarer non gestante',
        cancelLabel: 'Annuler',
        tone: 'primary',
        iconName: 'reproduction',
      });
      if (!confirmed) return;
      actions.markNotPregnant(state, id);
      persist('La saillie a été clôturée : femelle non gestante.');
      return;
    }
    case 'record-kindling':
      openKindlingModal(id || null);
      return;
    case 'record-weaning':
      openWeaningModal(id);
      return;
    case 'delete-mating': {
      const mating = state.matings.find((item) => item.id === id);
      if (!mating) return;
      const confirmed = await askConfirm({
        title: 'Supprimer cette saillie ?',
        message: 'La saillie sera retirée de l’historique. Les femelles et les portées déjà enregistrées ne sont pas concernées.',
        confirmLabel: 'Supprimer',
        cancelLabel: 'Annuler',
        tone: 'danger',
      });
      if (!confirmed) return;
      actions.deleteMating(state, id);
      persist('Saillie supprimée.');
      return;
    }
    case 'add-cage':
      openCageModal();
      return;
    case 'edit-cage':
      openCageModal(id);
      return;
    case 'delete-cage': {
      const cage = state.cages.find((item) => item.id === id);
      if (!cage) return;
      const confirmed = await askConfirm({
        title: `Supprimer le clapier « ${cage.name} » ?`,
        message: 'Le clapier sera supprimé définitivement. Il doit être vide pour pouvoir être retiré.',
        confirmLabel: 'Supprimer',
        cancelLabel: 'Annuler',
        tone: 'danger',
      });
      if (!confirmed) return;
      actions.deleteCage(state, id);
      persist('Clapier supprimé.');
      return;
    }
    case 'view-cage-animals':
      ui.animalSearch = '';
      ui.animalCategory = '';
      ui.animalStatus = '';
      ui.animalCage = id;
      navigateTo('#/animals');
      return;
    case 'clear-animal-filters':
      ui.animalSearch = '';
      ui.animalCategory = '';
      ui.animalStatus = '';
      ui.animalCage = '';
      renderCurrentView();
      return;
    case 'add-feed':
      openFeedModal();
      return;
    case 'edit-feed':
      openFeedModal(id);
      return;
    case 'restock-feed':
      openRestockModal(id || null);
      return;
    case 'consume-feed':
      openConsumeModal(id || null);
      return;
    case 'add-revenue':
      openTransactionModal('revenu');
      return;
    case 'add-expense':
      openTransactionModal('depense');
      return;
    case 'edit-transaction': {
      const transaction = state.transactions.find((item) => item.id === id);
      if (!transaction) return;
      openTransactionModal(transaction.type, id);
      return;
    }
    case 'delete-transaction': {
      const transaction = state.transactions.find((item) => item.id === id);
      if (!transaction) return;
      const animal = transaction.animalId ? getAnimal(state, transaction.animalId) : null;
      let extra = '';
      if (transaction.type === 'revenu' && transaction.category === 'vente_animaux' && animal) {
        extra += ` ${animalLabel(animal)} redeviendra actif.`;
      }
      if (transaction.healthId) {
        extra += ' Le coût du soin lié sera remis à zéro.';
      }
      const confirmed = await askConfirm({
        title: 'Supprimer cette transaction ?',
        message: `L’écriture sera retirée de l’économie.${extra}`,
        confirmLabel: 'Supprimer',
        cancelLabel: 'Annuler',
        tone: 'danger',
      });
      if (!confirmed) return;
      actions.deleteTransaction(state, id);
      persist('Transaction supprimée.');
      return;
    }
    case 'sell-animal':
      openSellModal(id);
      return;
    case 'add-mating':
      openMatingModal();
      return;
    case 'health-filter':
      ui.healthFilter = element.dataset.filter || 'all';
      renderCurrentView();
      return;
    case 'economy-period':
      ui.economyPeriod = element.dataset.period || 'ce-mois';
      renderCurrentView();
      return;
    case 'economy-filter':
      ui.economyFilter = element.dataset.filter || 'all';
      renderCurrentView();
      return;
    case 'report-period': {
      const period = element.dataset.period || 'ce-mois';
      ui.reportPeriod = period;
      if (period === 'personnalise') {
        const month = periodRange('ce-mois');
        if (!ui.reportFrom) ui.reportFrom = month.from;
        if (!ui.reportTo) ui.reportTo = today();
      }
      renderCurrentView();
      return;
    }
    case 'print-report':
      window.print();
      return;
    case 'export-report-csv': {
      const range = getReportRange();
      const transactions = state.transactions.filter((transaction) => transaction.date >= range.from && transaction.date <= range.to);
      if (transactions.length === 0) {
        toast('Aucune transaction sur cette période à exporter.', 'info');
        return;
      }
      downloadCSV(`cunigest-transactions-${range.from}_${range.to}.csv`, transactionsCSV(transactions));
      toast('Export CSV des transactions téléchargé.', 'success');
      return;
    }
    case 'export-backup':
      exportBackup();
      return;
    case 'import-backup':
      importBackup();
      return;
    case 'export-animals-csv':
      downloadCSV(`cunigest-animaux-${today()}.csv`, animalsCSV());
      toast('Export CSV des animaux téléchargé.', 'success');
      return;
    case 'export-transactions-csv':
      downloadCSV(`cunigest-transactions-${today()}.csv`, transactionsCSV());
      toast('Export CSV des transactions téléchargé.', 'success');
      return;
    case 'export-health-csv':
      downloadCSV(`cunigest-sante-${today()}.csv`, healthCSV());
      toast('Export CSV de la santé téléchargé.', 'success');
      return;
    case 'test-ai':
      await handleTestAI(element);
      return;
    case 'reset-demo':
      await resetToDemo();
      return;
    case 'reset-blank':
      await resetToBlank();
      return;
    default:
      console.warn('Action inconnue :', action);
  }
}

/* -------------------------------------------------------------------------- */
/*                            ÉVÉNEMENTS ET INITIALISATION                    */
/* -------------------------------------------------------------------------- */

async function handleDocumentClick(event) {
  const target = event.target.closest?.('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  const isLink = target.tagName === 'A' && target.hasAttribute('href');
  if (!isLink) event.preventDefault();
  try {
    await handleAction(action, target);
  } catch (error) {
    console.error(error);
    toast(error?.message || 'Action impossible. Vérifiez les informations saisies.', 'error');
  }
}

function handleDocumentInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.id === 'animalSearch') {
    ui.animalSearch = target.value;
    rerenderPreservingFocus();
    return;
  }
  if (target.id === 'assistantInput') {
    ui.assistantDraft = target.value;
    return;
  }
  if (target.id === 'voiceRate') {
    const output = byId('voiceRateValue');
    if (output) output.textContent = formatNumber(Number(target.value) || 1, 1);
  }
}

function handleDocumentChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.id === 'animalCategoryFilter') {
    ui.animalCategory = target.value;
    renderCurrentView();
    return;
  }
  if (target.id === 'animalStatusFilter') {
    ui.animalStatus = target.value;
    renderCurrentView();
    return;
  }
  if (target.id === 'animalCageFilter') {
    ui.animalCage = target.value;
    renderCurrentView();
    return;
  }
  if (target.id === 'aiProvider') {
    const form = target.closest('form');
    const provider = target.value;
    const defaults = AI_PROVIDER_DEFAULTS[provider];
    if (form && defaults) {
      const baseUrl = form.querySelector('[name="baseUrl"]');
      const model = form.querySelector('[name="model"]');
      if (baseUrl) baseUrl.value = defaults.baseUrl;
      if (model) model.value = defaults.model;
    }
    return;
  }
  if (target.id === 'txCategory') {
    const form = target.closest('form');
    if (form) syncTransactionAnimalField(form);
    return;
  }
  if (target.id === 'restockFeed') {
    const form = target.closest('form');
    const feed = state.feedItems.find((item) => item.id === target.value);
    const cost = form?.querySelector('#restockUnitCost');
    if (feed && cost) cost.value = feed.unitPrice ?? '';
    return;
  }
  if (target.id === 'healthType') {
    const form = target.closest('form');
    const status = form?.querySelector('#healthStatus');
    if (status) {
      if (['mortalite', 'vaccination', 'deparasitage', 'controle'].includes(target.value)) status.value = 'termine';
      else if (['maladie', 'traitement'].includes(target.value) && status.value === 'termine') status.value = 'en_cours';
    }
  }
}

async function handleDocumentSubmit(event) {
  const form = event.target.closest?.('form');
  if (!form) return;
  if (form.id === 'assistantForm') {
    event.preventDefault();
    const input = byId('assistantInput');
    await sendAssistantMessage(input?.value || '');
    return;
  }
  if (form.id === 'onboardingForm') {
    event.preventDefault();
    try {
      completeOnboardingFarm(form);
    } catch (error) {
      console.error(error);
      showFormError(form, error?.message || 'Impossible de créer l’élevage.');
    }
    return;
  }
  if (form.dataset.form) {
    event.preventDefault();
    await handleDataForm(form);
  }
}

function bindEvents() {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('input', handleDocumentInput);
  document.addEventListener('change', handleDocumentChange);
  document.addEventListener('submit', handleDocumentSubmit);
  window.addEventListener('hashchange', onRouteChange);
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    toast('CuniGest est installée sur votre appareil.', 'success');
    renderMobileHeader();
  });

  const modal = byId('modal');
  modal?.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  const assistantDialog = byId('assistantDialog');
  assistantDialog?.addEventListener('click', (event) => {
    if (event.target === assistantDialog) closeAssistantDialog();
  });
  assistantDialog?.addEventListener('close', () => {
    stopSpeaking();
    stopListening();
    ui.listening = false;
  });
  const sheetDialog = byId('sheetDialog');
  sheetDialog?.addEventListener('click', (event) => {
    if (event.target === sheetDialog) closeSheet();
  });
  const onboardingDialog = byId('onboardingDialog');
  onboardingDialog?.addEventListener('cancel', (event) => {
    if (!onboardingCanCancel) event.preventDefault();
  });
  const confirmDialog = byId('confirmDialog');
  confirmDialog?.addEventListener('cancel', (event) => {
    event.preventDefault();
    const resolve = confirmResolver;
    confirmResolver = null;
    if (confirmDialog.open) confirmDialog.close();
    resolve?.(false);
  });
  confirmDialog?.addEventListener('close', () => {
    if (confirmResolver) {
      const resolve = confirmResolver;
      confirmResolver = null;
      resolve(false);
    }
  });
}

const VIEW_RENDERERS = {
  dashboard: renderDashboard,
  animals: renderAnimals,
  animal: renderAnimalDetail,
  reproduction: renderReproduction,
  cages: renderCages,
  health: renderHealth,
  feed: renderFeed,
  economy: renderEconomy,
  reports: renderReports,
  settings: renderSettings,
};

function boot() {
  bindEvents();
  if (!location.hash || location.hash === '#') {
    history.replaceState(null, '', '#/dashboard');
  }
  updateOnlineStatus();
  renderSidebar();
  renderMobileHeader();
  renderBottomNav();
  if (!state.meta.onboarded) {
    renderCurrentView();
    showOnboarding('choice');
  } else {
    renderAll();
  }
  registerServiceWorker();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}

