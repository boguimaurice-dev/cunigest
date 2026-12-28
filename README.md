# CuniGest

**L'application complète pour gérer un élevage de lapins — animaux, reproduction, santé, alimentation, économie et assistant vocal expert.**

CuniGest est une PWA (application web installable) en français, pensée pour la Côte d’Ivoire, le Bénin et la sous-région : devise FCFA par défaut, conseils adaptés au climat chaud et humide, fonctionnement local sans compte.

![Tableau de bord](docs/screenshots/02-dashboard.png)

## Ce que fait l'application

- **Tableau de bord** : effectif, gestations, revenus, résultat du mois, alertes, activité récente.
- **Élevage** : fiches individuelles (matricule, sexe, race, âge, filiation, clapier, poids, statut), pesées, ventes.
- **Reproduction** : saillies, confirmation de gestation, mises bas, création automatique des lapereaux, sevrages, portées et historique.
- **Clapiers** : capacité, occupation, surcapacité, animaux hébergés.
- **Santé** : traitements, maladies, vaccinations, déparasitage, contrôles, mortalité, délais d’attente, coût des soins, vétérinaire référent.
- **Alimentation** : stocks, seuils d’alerte, entrées/sorties, valeur du stock, ration quotidienne estimée, couverture en jours.
- **Économie** : recettes, dépenses, résultat net, trésorerie, ventes liées aux animaux, catégories, édition et suppression.
- **Rapports** : période au choix, indicateurs de reproduction, composition du cheptel, analyse automatique, impression et export CSV.
- **Assistant vocal** : expert cunicole local (hors ligne) et mode IA connectée optionnel, avec dictée vocale et lecture à voix haute.
- **Données** : sauvegarde JSON complète, restauration, exports CSV (animaux, transactions, santé), démonstration intégrée.
- **PWA** : installation sur téléphone/ordinateur, service worker, coque hors ligne.

## Démarrage rapide

Prérequis : **Node.js 20 ou plus**.

```powershell
cd carnetlapin
npm start
```

Ouvrez ensuite **http://127.0.0.1:4173** dans Chrome ou Edge.

- Au premier lancement, choisissez **Créer mon élevage** ou **Découvrir avec la démonstration** (26 animaux fictifs, portées, stocks et transactions).
- Le serveur écoute par défaut sur `127.0.0.1:4173`. Pour changer de port : `$env:PORT=4180; node server.mjs` (PowerShell).
- Il n’y a aucune étape de build : l’application est en HTML, CSS et modules JavaScript natifs.

### Installer comme application

1. Ouvrez l’application dans Chrome ou Edge à l’adresse `http://127.0.0.1:4173` (ou une adresse HTTPS).
2. Utilisez le bouton **Installer l’app** ou le menu du navigateur.
3. Sur Android : menu **⋮ → Installer l’application** ; sur iPhone : **Partager → Sur l’écran d’accueil**.

Une fois la première visite effectuée avec Internet, la consultation et l’expert local fonctionnent hors ligne. La dictée vocale et l’IA connectée ont besoin du réseau.

## L'assistant vocal

### Expert local (gratuit, hors ligne)

L’agent analyse les données de la ferme avec des règles métier : effectif, gestations, sevrages, stocks, alertes, finances, ventes, décès, fiches animales et clapiers. Il répond aussi à des questions techniques : habitat, alimentation, reproduction, santé, croissance, races, rentabilité, fumier, chaleur, manipulation.

Exemples :
- « Combien d’animaux ai-je ? »
- « Quelles mises bas sont prévues ? »
- « Quel est mon bénéfice au total ? »
- « Quels animaux sont sous traitement ? »
- « Comment nourrir une lapine allaitante ? »

### Mode IA connectée (optionnel)

Dans **Paramètres → Assistant vocal et IA**, activez le mode IA et choisissez :

- **DeepSeek** : `https://api.deepseek.com`, modèle `deepseek-chat` ;
- **OpenAI** : `https://api.openai.com/v1`, modèle `gpt-4o-mini` (modifiable) ;
- **Compatible OpenAI** : n’importe quelle API de type `/chat/completions`, y compris un serveur local.

La clé API est stockée uniquement dans le stockage local du navigateur. Vous pouvez aussi la fournir au serveur :

```powershell
$env:DEEPSEEK_API_KEY="votre_clé"
# ou $env:OPENAI_API_KEY="votre_clé"
# ou $env:CUNIGEST_AI_API_KEY="votre_clé" pour un fournisseur personnalisé
node server.mjs
```

Le serveur local relaie les appels (`/api/ai/chat`) et évite les problèmes CORS. Si l’IA est indisponible, l’application affiche l’erreur et bascule automatiquement sur l’expert local.

> Les réponses de l’assistant sont des conseils de gestion et de prévention. Elles ne remplacent pas un diagnostic vétérinaire. En cas de symptômes graves ou de plusieurs animaux atteints, contactez un vétérinaire.

## Données et sauvegardes

- Stockage : `localStorage` du navigateur, clé `cunigest_state_v1`.
- **Paramètres → Données et sauvegardes** permet de télécharger une sauvegarde JSON complète, de la restaurer, ou d’exporter les animaux, les transactions et la santé en CSV (séparateur `;`, BOM UTF-8 pour Excel).
- Les sauvegardes ne sont pas envoyées sur un serveur. En cas de changement d’appareil ou de navigateur, exportez puis importez le fichier JSON.
- Le bouton **Repartir de zéro** conserve les préférences d’assistant (voix, configuration IA) mais efface toutes les données de la ferme.

## PWA et hors ligne

- `manifest.webmanifest` : nom, icônes 192/512, icône maskable, raccourcis, mode `standalone`.
- `sw.js` : coque mise en cache, navigation hors ligne, mise à jour par version de cache.
- Le service worker et l’installation nécessitent **HTTPS ou localhost/127.0.0.1**. Sur un téléphone en réseau local, utilisez un accès HTTPS (ou un test sur localhost), car une simple adresse `http://192.168.x.x` n’est pas un contexte sécurisé.
- Pour un accès réseau local (sans PWA) : `$env:HOST="0.0.0.0"; node server.mjs`. N’exposez pas le proxy IA sur un réseau non fiable sans protection supplémentaire.

## Tests

```powershell
npm test
```

La suite couvre la logique de démonstration, les actions métier (animaux, reproduction, ventes, stocks, santé, intégrité), les calculs financiers et l’assistant local (21 tests). Elle n’a pas besoin de navigateur.

## Structure du projet

```text
carnetlapin/
├─ index.html
├─ manifest.webmanifest
├─ sw.js
├─ server.mjs                  Serveur statique + proxy IA optionnel
├─ css/app.css
├─ js/
│  ├─ app.js                   Interface, navigation, formulaires, actions
│  ├─ actions.js               Règles métier validées
│  ├─ knowledge.js             Assistant expert local + contexte IA
│  ├─ logic.js                 Indicateurs, alertes, finances, reproduction
│  ├─ model.js                 Modèle de données et ferme de démonstration
│  ├─ store.js                 Persistance locale, sauvegardes, CSV
│  ├─ utils.js                 Dates, formats, libellés, échappement
│  └─ voice.js                 Dictée, synthèse vocale, appels IA
├─ icons/                      Icônes PWA
├─ docs/screenshots/           Captures de présentation
├─ tools/                      Outils de vérification et génération d’icônes
└─ tests/                      Tests Node
```

## Limites et choix techniques

- Application **mono-appareil** : les données ne se synchronisent pas entre plusieurs téléphones ou utilisateurs.
- L’expert local est volontairement **déterministe et hors ligne** : il ne fabrique pas de chiffres et ne remplace pas un modèle de langage pour les questions ouvertes.
- La dictée vocale s’appuie sur l’API `SpeechRecognition` du navigateur ; le support et la qualité varient selon le navigateur et nécessitent généralement Internet. La saisie clavier reste toujours disponible.
- Le proxy IA n’expose pas de CORS : il est prévu pour être appelé par l’application servie depuis la même origine. Les clés stockées dans le navigateur restent accessibles à toute personne ayant accès à ce profil.
- Les prix et repères techniques sont indicatifs ; adaptez-les à votre marché et à votre vétérinaire.

## Aperçu

| Bureau | Mobile |
| --- | --- |
| ![Dashboard](docs/screenshots/02-dashboard.png) | ![Dashboard mobile](docs/screenshots/05-dashboard-mobile.png) |
| ![Animaux](docs/screenshots/03-animals.png) | ![Animaux mobile](docs/screenshots/06-animals-mobile.png) |

![Assistant vocal](docs/screenshots/04-assistant.png)

## Déploiement

- En ligne (GitHub Pages) : https://boguimaurice-dev.github.io/cunigest/
- Source : https://github.com/boguimaurice-dev/cunigest
