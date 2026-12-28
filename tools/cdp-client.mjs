/* Petit client Chrome DevTools Protocol pour les vérifications locales de CuniGest. */

import fs from 'node:fs';
import path from 'node:path';

export class CDPClient {
  constructor(webSocketUrl) {
    this.ws = new WebSocket(webSocketUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.consoleMessages = [];
    this.exceptions = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', async (event) => {
      let raw = event.data;
      if (raw instanceof ArrayBuffer) raw = Buffer.from(raw).toString('utf8');
      else if (typeof raw !== 'string') {
        if (typeof raw?.text === 'function') raw = await raw.text();
        else raw = String(raw);
      }
      const message = JSON.parse(raw);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(`${message.error.message} (${message.error.code})`));
        else pending.resolve(message.result);
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params?.exceptionDetails;
        this.exceptions.push(details?.exception?.description || details?.text || 'Exception inconnue');
      }
      if (message.method === 'Runtime.consoleAPICalled') {
        const text = (message.params.args || [])
          .map((arg) => arg.value ?? arg.description ?? '')
          .join(' ');
        this.consoleMessages.push({ type: message.params.type, text });
      }
      if (message.method === 'Log.entryAdded') {
        this.consoleMessages.push({ type: message.params.entry.level, text: message.params.entry.text });
      }
      for (const listener of this.listeners.get(message.method) || []) {
        listener(message.params);
      }
    });
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    return this;
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, listener) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(listener);
    return () => {
      const list = this.listeners.get(method) || [];
      const index = list.indexOf(listener);
      if (index >= 0) list.splice(index, 1);
    };
  }

  wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async evaluate(expression, { awaitPromise = true, returnByValue = true } = {}) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const description = result.exceptionDetails.exception?.description || result.exceptionDetails.text;
      throw new Error(`Erreur JS : ${description}`);
    }
    return result.result?.value;
  }

  async waitFor(expression, timeout = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        const value = await this.evaluate(`Boolean(${expression})`);
        if (value) return true;
      } catch {
        /* continue */
      }
      await this.wait(120);
    }
    throw new Error(`Délai dépassé en attendant : ${expression}`);
  }

  async navigate(url) {
    const loaded = new Promise((resolve) => {
      const off = this.on('Page.loadEventFired', () => {
        off();
        resolve();
      });
    });
    await this.send('Page.navigate', { url });
    await Promise.race([loaded, this.wait(10000)]);
    await this.wait(350);
  }

  async reload() {
    const loaded = new Promise((resolve) => {
      const off = this.on('Page.loadEventFired', () => {
        off();
        resolve();
      });
    });
    await this.send('Page.reload', { ignoreCache: true });
    await Promise.race([loaded, this.wait(10000)]);
    await this.wait(350);
  }

  async screenshot(filePath) {
    const result = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, Buffer.from(result.data, 'base64'));
    return filePath;
  }

  async setViewport(width, height, { mobile = false, deviceScaleFactor = 1 } = {}) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile,
      screenWidth: width,
      screenHeight: height,
    });
    await this.wait(250);
  }

  close() {
    try {
      this.ws.close();
    } catch {
      /* ignore */
    }
  }
}

export async function connectToApp({ port = 9222, appUrlPart = '127.0.0.1:4173' } = {}) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = targets.find((target) => target.type === 'page' && target.url.includes(appUrlPart));
  if (!page) throw new Error('Page CuniGest introuvable dans Chrome.');
  const client = new CDPClient(page.webSocketDebuggerUrl);
  await client.connect();
  return client;
}

export async function clickAction(client, action, { index = 0 } = {}) {
  return client.evaluate(`(() => {
    const elements = [...document.querySelectorAll('[data-action="${action}"]')].filter((el) => !el.disabled && el.offsetParent !== null);
    const element = elements[${index}];
    if (!element) return false;
    element.click();
    return true;
  })()`);
}

export async function setField(client, selector, value, { eventType = 'input' } = {}) {
  return client.evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return false;
    element.value = ${JSON.stringify(String(value))};
    element.dispatchEvent(new Event(${JSON.stringify(eventType)}, { bubbles: true }));
    return true;
  })()`);
}

export async function clickText(client, selector, text) {
  return client.evaluate(`(() => {
    const elements = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const element = elements.find((el) => el.textContent.includes(${JSON.stringify(text)}));
    if (!element) return false;
    element.click();
    return true;
  })()`);
}

export function logProblems(client, label = '') {
  if (client.exceptions.length === 0 && client.consoleMessages.filter((m) => m.type === 'error').length === 0) {
    console.log(`${label}Aucune erreur JS signalée.`);
  } else {
    if (client.exceptions.length > 0) console.log(`${label}Exceptions :`, client.exceptions);
    const errors = client.consoleMessages.filter((message) => message.type === 'error');
    if (errors.length > 0) console.log(`${label}Erreurs console :`, errors);
  }
}
