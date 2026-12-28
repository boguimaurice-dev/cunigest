/* Serveur IA factice pour vérifier le proxy et le mode IA de CuniGest sans clé réelle. */

import http from 'node:http';

const PORT = Number(process.env.PORT) || 4180;

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    });
    res.end();
    return;
  }
  if (req.method !== 'POST' || !req.url?.includes('/chat/completions')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'Route inconnue.' } }));
    return;
  }
  let body = '';
  req.setEncoding('utf8');
  req.on('data', (chunk) => {
    body += chunk;
  });
  req.on('end', () => {
    try {
      if (!String(req.headers.authorization || '').includes('test-key')) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'Clé de test invalide.' } }));
        return;
      }
      const data = JSON.parse(body || '{}');
      const system = (data.messages || []).find((message) => message.role === 'system')?.content || '';
      const user = [...(data.messages || [])].reverse().find((message) => message.role === 'user')?.content || '';
      const contextMatch = system.match(/Cheptel actif[^\n]*/);
      const answer = [
        'Réponse simulée par l’IA de test.',
        `Question reçue : « ${user.slice(0, 120)} ».`,
        contextMatch ? `Contexte de la ferme reçu : ${contextMatch[0].slice(0, 120)}…` : 'Aucun contexte de ferme détecté.',
        `Modèle demandé : ${data.model || 'non précisé'}.`,
      ].join(' ');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: answer } }] }));
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'Requête de test invalide.' } }));
    }
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Serveur IA factice sur http://127.0.0.1:${PORT}`);
});
