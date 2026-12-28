import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoState } from '../js/model.js';
import { answerExpert, buildFarmContext, SUGGESTED_QUESTIONS } from '../js/knowledge.js';

const state = createDemoState();

test('assistant : effectif et sexes', () => {
  const answer = answerExpert("Combien d'animaux ai-je ?", state);
  assert.match(answer, /26 animaux actifs/);
  assert.match(answer, /4 reproductrices/);
  assert.match(answer, /18 sexes à déterminer/);
});

test('assistant : reproduction et alertes', () => {
  const gestation = answerExpert('Quelles femelles sont gestantes ?', state);
  assert.match(gestation, /Bintou/);
  assert.match(gestation, /gestante/);
  assert.match(gestation, /Rokia/);

  const alerts = answerExpert('Quelles sont mes alertes ?', state);
  assert.match(alerts, /Sevrage à programmer/);
  assert.match(alerts, /Stock bas/);
  assert.match(alerts, /Traitement en cours/);
});

test('assistant : finances globales et stock', () => {
  const finance = answerExpert("Quel est mon bénéfice au total ?", state);
  assert.match(finance, /222/);
  assert.match(finance, /500 FCFA/);
  assert.match(finance, /trésorerie globale/i);

  const stock = answerExpert("Quel est mon stock d'aliment ?", state);
  assert.match(stock, /Minéraux/);
  assert.match(stock, /Moringa/);
  assert.match(stock, /49 jours/);

  const feed = answerExpert('Combien de foin me reste-t-il ?', state);
  assert.match(feed, /Foin de Panicum/);
  assert.match(feed, /14 botte/);
});

test('assistant : fiche animal et santé', () => {
  const answer = answerExpert('Comment va Moka ?', state);
  assert.match(answer, /Moka/);
  assert.match(answer, /Reproduction A/);
  assert.match(answer, /3,70 kg/);

  const health = answerExpert('Quels animaux sont sous traitement ?', state);
  assert.match(health, /K-010/);
  assert.match(health, /Amoxicilline/);
  assert.match(health, /délai d’attente en cours/i);
});

test('assistant : conseils techniques', () => {
  const feeding = answerExpert('Comment nourrir une lapine allaitante ?', state);
  assert.match(feeding, /250 à 350 g/);
  assert.match(feeding, /eau propre/i);

  const gale = answerExpert('Quels sont les symptômes de la gale ?', state);
  assert.match(gale, /acariens/);
  assert.match(gale, /croûtes/);

  const mortality = answerExpert('Pourquoi mes lapereaux meurent ?', state);
  assert.match(mortality, /nid froid ou humide/);
  assert.match(mortality, /vétérinaire/);
});

test('assistant : ventes, mortalité et accueil', () => {
  const sales = answerExpert('Combien de lapins ai-je vendus depuis le début ?', state);
  assert.match(sales, /3 ventes d’animaux/);

  const deaths = answerExpert('Combien de morts depuis le début ?', state);
  assert.match(deaths, /1 décès/);
  assert.match(deaths, /K-009/);

  const hello = answerExpert('Bonjour', state);
  assert.match(hello, /assistant cunicole/);
  const fallback = answerExpert('raconte-moi une blague sur les carottes', state);
  assert.match(fallback, /Je n’ai pas assez d’éléments/);
});

test('contexte IA et suggestions', () => {
  const context = buildFarmContext(state);
  assert.match(context, /Cheptel actif : 26/);
  assert.match(context, /Alertes actuelles/);
  assert.match(context, /Trésorerie globale/);
  assert.equal(SUGGESTED_QUESTIONS.length, 6);
});
