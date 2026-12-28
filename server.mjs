#!/usr/bin/env node
/* CuniGest — petit serveur local pour la PWA et le proxy IA optionnel. */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 4173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const DENY_PATHS = new Set(['/server.mjs', '/package.json', '/package-lock.json', '/pnpm-lock.yaml']);
const PROVIDER_DEFAULTS = {
  deepseek: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat', env: 'DEEPSEEK_API_KEY' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', env: 'OPENAI_API_KEY' },
  custom: { baseUrl: '', model: '', env: 'CUNIGEST_AI_API_KEY' },
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function normalizeAIEndpoint(baseUrl, provider = 'deepseek') {
  const fallback = PROVIDER_DEFAULTS[provider]?.baseUrl || PROVIDER_DEFAULTS.deepseek.baseUrl;
  let base = String(baseUrl || fallback).trim();
  base = base.replace(/\/+$/, '');
  if (!base) base = fallback;
  if (/\/chat\/completions$/i.test(base)) return base;
  return `${base}/chat/completions`;
}

function readBody(req, limit = 1_500_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handleAI(req, res) {
  let body;
  try {
    const raw = await readBody(req);
    body = JSON.parse(raw || '{}');
  } catch (error) {
    if (error.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'La requête est trop volumineuse.' });
    } else {
      sendJson(res, 400, { error: 'Requête JSON invalide.' });
    }
    return;
  }

  const provider = ['deepseek', 'openai', 'custom'].includes(body.provider) ? body.provider : 'deepseek';
  const defaults = PROVIDER_DEFAULTS[provider];
  const apiKey = String(body.apiKey || '').trim() || process.env[defaults.env] || '';
  const baseUrl = String(body.baseUrl || defaults.baseUrl || '').trim();
  const model = String(body.model || defaults.model || '').trim();
  const messages = Array.isArray(body.messages)
    ? body.messages
        .filter((message) => message && ['system', 'user', 'assistant'].includes(message.role))
        .map((message) => ({ role: message.role, content: String(message.content || '').slice(0, 12000) }))
    : [];

  if (!apiKey) {
    sendJson(res, 400, {
      error:
        provider === 'custom'
          ? 'Aucune clé API fournie. Renseignez-la dans Paramètres ou configurez la variable d’environnement CUNIGEST_AI_API_KEY.'
          : `Aucune clé API fournie. Renseignez-la dans Paramètres ou configurez ${defaults.env}.`,
    });
    return;
  }
  if (!baseUrl || !model) {
    sendJson(res, 400, { error: 'L’adresse du fournisseur et le modèle IA sont requis.' });
    return;
  }
  if (!messages.some((message) => message.role === 'user')) {
    sendJson(res, 400, { error: 'La question de l’utilisateur est manquante.' });
    return;
  }
  let endpoint;
  try {
    endpoint = new URL(normalizeAIEndpoint(baseUrl, provider));
    if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('Protocole non pris en charge.');
  } catch {
    sendJson(res, 400, { error: 'L’adresse du fournisseur IA est invalide.' });
    return;
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: Number.isFinite(Number(body.temperature)) ? Math.min(1.2, Math.max(0, Number(body.temperature))) : 0.4,
        stream: false,
      }),
      signal: AbortSignal.timeout(60000),
    });

    const text = await upstream.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }

    if (!upstream.ok) {
      const providerMessage = data?.error?.message || data?.message || (text ? text.slice(0, 300) : '');
      const status = [400, 401, 402, 403, 429].includes(upstream.status) ? upstream.status : 502;
      sendJson(res, status, {
        error: providerMessage || `Le fournisseur IA a répondu avec le code ${upstream.status}.`,
        providerStatus: upstream.status,
      });
      return;
    }

    const content = data?.choices?.[0]?.message?.content;
    let answer = '';
    if (typeof content === 'string') answer = content;
    else if (Array.isArray(content)) {
      answer = content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
    }
    answer = answer.trim();
    if (!answer) {
      sendJson(res, 502, { error: 'Le fournisseur IA a renvoyé une réponse vide.' });
      return;
    }
    sendJson(res, 200, { answer, provider, model, via: 'proxy' });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      sendJson(res, 504, { error: 'Le fournisseur IA met trop de temps à répondre.' });
    } else {
      sendJson(res, 502, { error: 'Impossible de joindre le fournisseur IA. Vérifiez la connexion et l’adresse du fournisseur.' });
    }
  }
}

function serveStatic(req, res, pathname) {
  if (DENY_PATHS.has(pathname) || pathname.includes('/.') || pathname.startsWith('/tests/') || pathname.startsWith('/node_modules/')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  const filePath = path.resolve(ROOT, `.${decodedPath}`);
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  if (!stat.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  if (pathname === '/sw.js') headers['Service-Worker-Allowed'] = '/';
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).on('error', () => res.destroy()).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/api/health') {
    sendJson(res, 200, { ok: true, app: 'CuniGest', aiProxy: true });
    return;
  }
  if (pathname === '/api/ai/chat') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Méthode non autorisée.' });
      return;
    }
    handleAI(req, res);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }
  serveStatic(req, res, pathname === '/' ? '/index.html' : pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`CuniGest est disponible sur http://${HOST === '0.0.0.0' ? '127.0.0.1' : HOST}:${PORT}`);
  console.log('Pour activer l’IA sans saisir de clé dans l’application : définissez DEEPSEEK_API_KEY ou OPENAI_API_KEY.');
});
