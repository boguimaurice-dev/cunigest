/* CuniGest — synthèse vocale, dictée et appel IA optionnel */

let recognition = null;
let listening = false;
let recognitionHandlers = null;
let activeRecognitionError = null;

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getRecognitionCtor());
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopListening() {
  if (recognition) {
    try {
      recognition.abort();
    } catch {
      /* ignore */
    }
  }
  listening = false;
  recognition = null;
  recognitionHandlers = null;
}

export function startListening(handlers = {}) {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    handlers.onError?.('unsupported');
    return false;
  }
  stopListening();
  recognitionHandlers = handlers;
  activeRecognitionError = null;
  recognition = new Ctor();
  recognition.lang = 'fr-FR';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    listening = true;
    handlers.onStart?.();
  };
  recognition.onresult = (event) => {
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0]?.transcript || '';
      if (result.isFinal) finalText += transcript;
      else interim += transcript;
    }
    if (interim) handlers.onInterim?.(interim);
    if (finalText) {
      const text = finalText.trim();
      if (text) handlers.onFinal?.(text);
    }
  };
  recognition.onerror = (event) => {
    const code = event.error || 'unknown';
    activeRecognitionError = code;
    handlers.onError?.(code);
  };
  recognition.onend = () => {
    listening = false;
    if (!activeRecognitionError) handlers.onEnd?.();
    recognition = null;
    recognitionHandlers = null;
  };

  try {
    recognition.start();
    return true;
  } catch (error) {
    recognition = null;
    recognitionHandlers = null;
    handlers.onError?.('start-failed');
    return false;
  }
}

export function recognitionErrorMessage(code) {
  switch (code) {
    case 'unsupported':
      return 'La dictée vocale n’est pas disponible dans ce navigateur. Utilisez Chrome ou Edge, ou écrivez votre question.';
    case 'not-allowed':
    case 'service-not-allowed':
      return 'L’accès au micro a été refusé. Autorisez le microphone dans le navigateur pour dicter votre question.';
    case 'no-speech':
      return 'Je n’ai rien entendu. Réessayez en parlant plus fort.';
    case 'audio-capture':
      return 'Aucun microphone n’a été détecté.';
    case 'network':
      return 'La dictée vocale n’est pas disponible hors ligne (elle utilise le service du navigateur). Vous pouvez écrire votre question.';
    case 'aborted':
      return '';
    default:
      return 'La dictée vocale n’a pas fonctionné. Réessayez ou écrivez votre question.';
  }
}

function pickFrenchVoice() {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  return (
    voices.find((voice) => /^fr[-_]FR/i.test(voice.lang) && /google|natural|siri|microsoft/i.test(voice.name)) ||
    voices.find((voice) => /^fr[-_]FR/i.test(voice.lang)) ||
    voices.find((voice) => /^fr/i.test(voice.lang)) ||
    null
  );
}

export function stopSpeaking() {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speak(text, options = {}) {
  if (!isSpeechSynthesisSupported()) {
    options.onEnd?.();
    return false;
  }
  const clean = String(text || '')
    .replace(/[•▪▸►]/g, '. ')
    .replace(/[*_`#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) {
    options.onEnd?.();
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = 'fr-FR';
  const voice = pickFrenchVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = Math.min(1.5, Math.max(0.6, Number(options.rate) || 1));
  utterance.pitch = 1;
  utterance.volume = 1;
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function normalizeAIEndpoint(baseUrl, provider = 'deepseek') {
  const defaults = {
    deepseek: 'https://api.deepseek.com',
    openai: 'https://api.openai.com/v1',
  };
  let base = String(baseUrl || defaults[provider] || defaults.deepseek).trim();
  base = base.replace(/\/+$/, '');
  if (!base) base = defaults[provider] || defaults.deepseek;
  if (/\/chat\/completions$/i.test(base)) return base;
  return `${base}/chat/completions`;
}

function extractAnswer(data) {
  if (!data) return '';
  if (typeof data.answer === 'string') return data.answer.trim();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('')
      .trim();
  }
  return '';
}

function friendlyAIError(status, serverMessage) {
  const message = String(serverMessage || '').trim();
  if (status === 401 || /401|invalid api key|unauthorized|authentication/i.test(message)) {
    return 'La clé API est invalide ou non autorisée. Vérifiez-la dans Paramètres.';
  }
  if (status === 402 || /insufficient|quota|solde|crédit|credit|billing/i.test(message)) {
    return 'Le compte IA n’a pas de crédit ou de quota disponible.';
  }
  if (status === 429 || /rate limit|too many requests/i.test(message)) {
    return 'Le fournisseur IA reçoit trop de requêtes. Réessayez dans quelques instants.';
  }
  if (/model|modèle|not found|introuvable/i.test(message) && status >= 400) {
    return `Le modèle IA demandé est indisponible. Vérifiez le nom du modèle dans Paramètres.${message ? ` Détail : ${message}` : ''}`;
  }
  return message || `L’IA n’a pas pu répondre (erreur ${status || 'réseau'}).`;
}

async function callProxy({ systemPrompt, history, question, ai, signal }) {
  const response = await fetch('api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: ai.provider,
      baseUrl: ai.baseUrl,
      model: ai.model,
      apiKey: ai.apiKey,
      temperature: ai.temperature,
      messages: buildMessages(systemPrompt, history, question),
    }),
    signal,
  });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    let detail = '';
    try {
      const data = await response.json();
      detail = data.error || data.message || '';
    } catch {
      detail = '';
    }
    return { unavailable: response.status === 404 || response.status === 405 || !contentType.includes('application/json'), status: response.status, message: detail };
  }
  const data = await response.json();
  const answer = extractAnswer(data);
  if (!answer) return { unavailable: false, status: 500, message: 'Réponse IA vide.' };
  return { answer, via: 'proxy' };
}

async function callDirect({ systemPrompt, history, question, ai, signal }) {
  if (!ai.apiKey) {
    throw new Error('Aucune clé API n’est renseignée. Ajoutez-la dans Paramètres, ou utilisez le serveur local CuniGest.');
  }
  const endpoint = normalizeAIEndpoint(ai.baseUrl, ai.provider);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ai.apiKey}`,
    },
    body: JSON.stringify({
      model: ai.model,
      messages: buildMessages(systemPrompt, history, question),
      temperature: Number(ai.temperature) || 0.4,
      stream: false,
    }),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error?.message || data?.message || '';
    throw new Error(friendlyAIError(response.status, message));
  }
  const answer = extractAnswer(data);
  if (!answer) throw new Error('Réponse IA vide.');
  return { answer, via: 'direct' };
}

function buildMessages(systemPrompt, history, question) {
  const messages = [{ role: 'system', content: systemPrompt }];
  if (Array.isArray(history)) {
    for (const item of history.slice(-8)) {
      if ((item.role === 'user' || item.role === 'assistant') && item.content) {
        messages.push({ role: item.role, content: String(item.content).slice(0, 2500) });
      }
    }
  }
  messages.push({ role: 'user', content: question });
  return messages;
}

/**
 * Appelle l'IA optionnelle : proxy local d'abord, appel direct si l'application
 * est servie sans le serveur CuniGest. Lève une erreur lisible en cas d'échec.
 */
export async function askAI({ question, systemPrompt, history = [], settings, timeoutMs = 60000 }) {
  const ai = settings?.ai || {};
  if (!ai.enabled) {
    throw new Error('Le mode IA est désactivé. Activez-le dans Paramètres ou utilisez l’expert local.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let proxyResult = null;
    try {
      proxyResult = await callProxy({ systemPrompt, history, question, ai, signal: controller.signal });
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      proxyResult = null;
    }

    if (proxyResult?.answer) return proxyResult;
    if (proxyResult && proxyResult.unavailable === false && proxyResult.message) {
      throw new Error(friendlyAIError(proxyResult.status, proxyResult.message));
    }

    // Proxy absent : tentative directe (le fournisseur doit alors autoriser le navigateur).
    const answer = await callDirect({ systemPrompt, history, question, ai, signal: controller.signal });
    return answer;
  } catch (error) {
    if (error?.name === 'AbortError' || /timeout/i.test(String(error?.message))) {
      throw new Error('L’IA met trop de temps à répondre. Réessayez ou utilisez l’expert local.');
    }
    const raw = String(error?.message || '');
    if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) {
      throw new Error('Connexion IA impossible. Vérifiez Internet, l’adresse du fournisseur et le serveur local CuniGest.');
    }
    throw new Error(raw || 'L’IA n’a pas pu répondre.');
  } finally {
    clearTimeout(timer);
  }
}

export async function testAIConnection({ settings }) {
  const prompt = 'Réponds simplement par : « Connexion réussie ».';
  const result = await askAI({
    question: prompt,
    systemPrompt: 'Tu es un test de connexion. Réponds uniquement par « Connexion réussie ».',
    history: [],
    settings,
    timeoutMs: 30000,
  });
  return result.answer;
}
