/* CuniGest — persistance locale et sauvegardes */

import { createBlankState, createDemoState, STATE_VERSION } from './model.js';

export const STORAGE_KEY = 'cunigest_state_v1';
export const BACKUP_FORMAT = 'cunigest-backup';

function getStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export function normalizeState(raw) {
  const base = createBlankState();
  if (!raw || typeof raw !== 'object') return base;

  const merged = {
    ...base,
    ...raw,
    version: STATE_VERSION,
    meta: { ...base.meta, ...(raw.meta || {}) },
    farm: { ...base.farm, ...(raw.farm || {}) },
    settings: {
      ...base.settings,
      ...(raw.settings || {}),
      ai: { ...base.settings.ai, ...((raw.settings && raw.settings.ai) || {}) },
    },
    cages: asArray(raw.cages),
    animals: asArray(raw.animals),
    matings: asArray(raw.matings),
    litters: asArray(raw.litters),
    weights: asArray(raw.weights),
    health: asArray(raw.health),
    feedItems: asArray(raw.feedItems),
    feedMovements: asArray(raw.feedMovements),
    transactions: asArray(raw.transactions),
  };

  // Nettoyage de champs potentiellement corrompus
  merged.cages = merged.cages.filter((c) => c && c.id);
  merged.animals = merged.animals.filter((a) => a && a.id);
  merged.matings = merged.matings.filter((m) => m && m.id);
  merged.litters = merged.litters.filter((l) => l && l.id);
  merged.weights = merged.weights.filter((w) => w && w.id);
  merged.health = merged.health.filter((h) => h && h.id);
  merged.feedItems = merged.feedItems.filter((f) => f && f.id);
  merged.feedMovements = merged.feedMovements.filter((f) => f && f.id);
  merged.transactions = merged.transactions.filter((t) => t && t.id);

  return merged;
}

export function loadState() {
  const storage = getStorage();
  if (!storage) return createBlankState();
  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return createBlankState();
  }
  if (!raw) return createBlankState();
  try {
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    console.warn('CuniGest : impossible de lire les données locales.', error);
    return createBlankState();
  }
}

export function saveState(state) {
  const storage = getStorage();
  if (!storage) throw new Error('Le stockage local n’est pas disponible dans ce navigateur.');
  if (!state.meta) state.meta = {};
  state.meta.updatedAt = new Date().toISOString();
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    throw new Error('Impossible d’enregistrer les données : espace de stockage plein ou bloqué.');
  }
  return true;
}

export function clearStoredState() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadDemoState() {
  const state = createDemoState();
  saveState(state);
  return state;
}

export function loadFreshState() {
  const state = createBlankState();
  state.meta.onboarded = true;
  state.meta.demo = false;
  return state;
}

export function exportBackupJSON(state) {
  return JSON.stringify(
    {
      app: 'CuniGest',
      format: BACKUP_FORMAT,
      version: STATE_VERSION,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2,
  );
}

export function parseBackupJSON(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Le fichier choisi n’est pas un JSON valide.');
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('Sauvegarde illisible.');
  const rawState = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!rawState || !Array.isArray(rawState.animals)) {
    throw new Error('Ce fichier ne semble pas être une sauvegarde CuniGest.');
  }
  const state = normalizeState(rawState);
  state.meta.onboarded = true;
  state.meta.demo = Boolean(state.meta.demo);
  return state;
}

export function csvEscape(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[";\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCSV(rows) {
  return rows.map((row) => row.map(csvEscape).join(';')).join('\r\n');
}
