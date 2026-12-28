/* CuniGest — assistant expert local (sans IA) et contexte pour l'IA optionnelle */

import {
  CATEGORY_LABELS,
  EXPENSE_LABELS,
  HEALTH_TYPE_LABELS,
  INCOME_LABELS,
  SEX_LABELS,
  STATUS_LABELS,
  ageLabel,
  animalLabel,
  formatDate,
  formatMoney,
  formatNumber,
  formatPercent,
  normalizeText,
  periodRange,
  todayISO,
} from './utils.js';
import {
  activeTreatments,
  activeWithdrawals,
  alerts,
  cagesWithOccupancy,
  cashBalance,
  financeSummary,
  getActiveMatingForDoe,
  getAnimal,
  getAnimalHealth,
  getAnimalLitters,
  getAnimalWeights,
  getFeedCoverage,
  getLittersToWean,
  getUpcomingKindlings,
  herdSummary,
  lowStockItems,
  reproductionStats,
  stockValue,
  totalAnimalsSold,
} from './logic.js';

export const SUGGESTED_QUESTIONS = [
  'Combien d’animaux ai-je ?',
  'Quelles mises bas sont prévues ?',
  'Quel est mon résultat ce mois ?',
  'Comment nourrir une lapine allaitante ?',
  'Quel est mon stock d’aliment ?',
  'Quelles femelles sont gestantes ?',
];

export const AI_SYSTEM_PROMPT = `Tu es « CuniGest », un conseiller expert en cuniculture (élevage de lapins) spécialisé pour l'Afrique de l'Ouest, en particulier la Côte d'Ivoire, le Bénin et la sous-région. Tu travailles pour un éleveur qui utilise l'application CuniGest.

Tes réponses respectent ces règles :
- Réponds toujours en français, avec un ton chaleureux, clair et pratique.
- Quand la question porte sur les données de la ferme, utilise uniquement le contexte fourni ; ne fabrique jamais de chiffre. Si l'information manque, dis-le simplement.
- Les montants sont en FCFA, la devise de la ferme. 
- Sois concis : 80 à 180 mots en général, avec des phrases courtes et, si utile, 3 à 5 puces courtes. Évite les tableaux et le jargon.
- Pour les soins vétérinaires : donne des conseils de prévention et de premiers gestes, mais ne prescris pas de médicament ni de dose. Recommande de consulter un vétérinaire pour un diagnostic, surtout si l'animal ne mange plus, respire mal, a une diarrhée ou plusieurs animaux sont atteints.
- Rappelle le respect des délais d'attente avant de vendre ou consommer la viande après un traitement.
- Tiens compte du climat chaud et humide de la sous-région : ombre, ventilation, eau propre, fourrage sain, hygiène contre les mouches et rongeurs.
- Ne prétends pas pouvoir modifier les données de l'application : tu conseilles et tu expliques. L'éleveur saisit lui-même les informations.

Contexte de la ferme fourni par l'application :
`;

const TOPICS = [
  {
    id: 'demarrage',
    title: 'Bien démarrer',
    keywords: ['demarrer', 'commencer', 'debuter', 'debutant', 'premiers pas', 'lancer un elevage', 'creer un elevage', 'installation', 'business plan', 'plan d affaires', 'etude de marche', 'combien de lapins pour commencer', 'elever des lapins', 'cuniculture'],
    answer: `Pour bien démarrer en cuniculture :
• Commencez petit : 2 à 4 femelles et 1 mâle suffisent pour apprendre.
• Installez des cages sèches, ombragées, ventilées et protégées des prédateurs.
• Sécurisez un fourrage sain et un concentré de qualité avant l’arrivée des animaux.
• Identifiez vos premiers clients (ménages, restaurants, revendeurs) et fixez votre prix à partir de votre coût de revient.
• Tenez un registre dès le premier animal : naissances, poids, soins, achats et ventes.
• Prévoyez une quarantaine de 3 semaines pour tout nouvel arrivant et identifiez un vétérinaire.
Agrandissez progressivement après 2 ou 3 cycles maîtrisés.`,
  },
  {
    id: 'habitat',
    title: 'Habitat et clapier',
    keywords: ['clapier', 'cage', 'habitat', 'logement', 'amenagement', 'amenager', 'surface', 'espace', 'construction', 'abri', 'emplacement', 'predateur', 'ventilation', 'courant d air', 'litiere', 'caillebotis', 'grillage', 'toit', 'assez grand', 'cages assez grandes'],
    answer: `Un bon clapier est sec, ombragé, ventilé sans courants d’air et hors de portée des prédateurs. Surélevez les cages (60 à 80 cm), avec un toit étanche et un grillage à maille fine. Comptez 0,5 à 0,7 m² par lapin adulte et davantage pour une mère avec son nid. La température idéale se situe autour de 18 à 24 °C ; au-delà de 30 °C, les lapins souffrent. Utilisez une litière propre et sèche (paille ou copeaux non résineux) et évitez les caillebotis blessants. Nettoyez les déjections chaque jour, désinfectez chaque semaine et gardez toujours une cage de quarantaine pour les nouveaux animaux. En zone urbaine, le bambou, le bois traité et le grillage galvanisé donnent de bons clapiers durables.`,
  },
  {
    id: 'alimentation',
    title: 'Alimentation',
    keywords: ['nourrir', 'alimentation', 'ration', 'fourrage', 'provende', 'concentre', 'son de ble', 'moringa', 'patate douce', 'eau', 'boire', 'abreuvoir', 'transition', 'donner', 'repas', 'granule', 'aliment', 'feuille', 'paille', 'foin', 'proteine', 'fibre', 'luzerne'],
    answer: `Le lapin est herbivore : la fibre doit rester la base de sa ration. Donnez du fourrage vert sain et flétri (graminées, patate douce, moringa) et du foin propre à volonté, complétés par un concentré : environ 80 à 120 g par jour pour un lapin en croissance, 120 à 150 g pour un mâle reproducteur, 150 à 250 g pour une femelle vide et 250 à 350 g pour une femelle allaitante, à répartir en 2 repas. Un adulte boit environ 300 à 500 ml d’eau propre par jour, davantage en lactation ou par forte chaleur. Passez d’un aliment à un autre progressivement sur 7 à 10 jours : un changement brutal provoque des diarrhées. Évitez les aliments moisis, les restes de cuisine et les fourrages trop humides. Ne donnez pas de feuilles de manioc fraîches en grande quantité ; faites-les sécher. Écartez les plantes toxiques comme le laurier-rose, le ricin, la datura et l’avocat.`,
  },
  {
    id: 'reproduction',
    title: 'Reproduction',
    keywords: ['reproduction', 'saillie', 'accouplement', 'gestation', 'gestante', 'mise bas', 'chaleurs', 'sevrage', 'sevrer', 'portee', 'lapereaux', 'reproduire', 'maturite', 'age de reproduction', 'nid', 'combien de temps', 'cycle', 'post partum', 'repos', 'male reproducteur', 'lapine pleine'],
    answer: `La lapine accepte le mâle vers 4,5 à 5 mois (et 3 à 3,5 kg selon la race) ; le mâle vers 5 à 6 mois. Les chaleurs reviennent tous les 14 à 21 jours. En période de chaleur, la lapine relève la queue et accepte l’accouplement. La gestation dure 30 à 33 jours, avec une moyenne de 31 jours. Installez un nid propre et sec 5 à 7 jours avant la mise bas et évitez de déranger la femelle. Après la mise bas, vérifiez les lapereaux sans les manipuler longtemps et retirez les morts-nés. Ne remettez pas la femelle immédiatement au mâle : attendez le sevrage ou au moins 14 à 21 jours après la mise bas, et seulement si elle est en bon état. Le sevrage se fait vers 35 à 42 jours. Séparez les sexes vers 8 à 10 semaines pour éviter les accouplements non désirés. Notez chaque saillie et la date prévue de mise bas.`,
  },
  {
    id: 'sante_prevention',
    title: 'Prévention et santé',
    keywords: ['sante', 'prophylaxie', 'biossecurite', 'quarantaine', 'vaccination', 'vaccin', 'vermifuge', 'deparasitage', 'antibiotique', 'veterinaire', 'prevention', 'maladie', 'maladies', 'malade', 'symptome', 'symptomes', 'urgence'],
    answer: `La prévention repose sur l’hygiène, la quarantaine et l’observation quotidienne. Isolez tout nouvel animal 2 à 3 semaines, attribuez-lui du matériel propre et désinfectez les cages. Nettoyez les déjections chaque jour, désinfectez chaque semaine, luttez contre les mouches et les rongeurs. Utilisez les vaccins disponibles (myxomatose, maladie hémorragique virale) selon les recommandations de votre vétérinaire. Limitez les antibiotiques aux cas prescrits : un usage répété favorise les résistances. Respectez les délais d’attente avant de vendre ou de consommer la viande. Pesez régulièrement et isolez tout lapin qui mange moins, s’isole, éternue ou a une diarrhée. Consultez rapidement un vétérinaire pour un diagnostic.`,
  },
  {
    id: 'digestif',
    title: 'Diarrhée et coccidiose',
    specific: true,
    keywords: ['diarrhee', 'coccidiose', 'coccidie', 'selless', 'boudin', 'ventre gonfle', 'ballonnement', 'ne mange pas', 'mange moins', 'deshydratation', 'excrements', 'selles molles', 'sang dans les selles'],
    answer: `Une diarrhée n’est pas un diagnostic : isolez immédiatement le lapin, retirez le fourrage humide et les aliments riches, laissez uniquement de l’eau propre et du foin sec. Nettoyez et désinfectez le clapier, et vérifiez si d’autres animaux sont atteints. La coccidiose, une transition alimentaire trop brutale, un froid humide ou une infection peuvent en être la cause. Ne donnez pas d’antibiotique au hasard : consultez un vétérinaire pour identifier la cause et prescrire un traitement adapté (par exemple un anticoccidien). Les lapereaux se déshydratent très vite : une prise en charge rapide est urgente. Remettez ensuite le fourrage propre progressivement. Ce conseil ne remplace pas un vétérinaire.`,
  },
  {
    id: 'gale',
    title: 'Gale et parasites de la peau',
    specific: true,
    keywords: ['gale', 'psoropte', 'psoroptes', 'croute', 'croute', 'oreilles', 'demangeaison', 'grattage', 'pattes', 'perte de poils', 'parasite de la peau'],
    answer: `La gale est causée par des acariens ; elle se voit souvent sous forme de croûtes et de démangeaisons dans les oreilles, le nez ou les pattes. Isolez l’animal et limitez les contacts. Un vétérinaire prescrira un acaricide adapté et le dosage exact ; ne réutilisez pas le traitement d’un autre animal. Nettoyez et désinfectez les cages, traitez les animaux en contact si nécessaire et respectez le délai d’attente. Le lapin perd du poids si la gale n’est pas traitée. Ne grattez pas les croûtes et n’appliquez pas de produit irritant. Ce conseil ne remplace pas un vétérinaire.`,
  },
  {
    id: 'respiratoire',
    title: 'Troubles respiratoires',
    specific: true,
    keywords: ['rhinite', 'pasteurellose', 'respiratoire', 'eternue', 'eternuement', 'nez qui coule', 'ecoulement nasal', 'pneumonie', 'respire mal', 'respire difficilement', 'bouche ouverte', 'toux', 'nez humide'],
    answer: `Éternuements, nez qui coule, difficultés respiratoires : isolez l’animal dans un local calme et bien ventilé, sans courants d’air. L’ammoniac des cages sales irrite les voies respiratoires : nettoyez et désinfectez, et retirez le foin poussiéreux. Une rhinite ou une pasteurellose peut se compliquer en pneumonie ; un vétérinaire doit examiner l’animal et prescrire un traitement adapté. N’utilisez pas d’antibiotique provenant d’un ancien traitement. Surveillez l’appétit, l’eau et la température ; les lapins peuvent mourir rapidement d’une infection respiratoire. Ce conseil ne remplace pas un vétérinaire.`,
  },
  {
    id: 'viral',
    title: 'Myxomatose et VHD',
    specific: true,
    keywords: ['myxomatose', 'vhd', 'hemorragique', 'yeux gonfles', 'nodules', 'vaccin myxomatose', 'vaccin vhd', 'moustique', 'moustiques', 'puce', 'puces'],
    answer: `La myxomatose et la maladie hémorragique virale (VHD) sont des viroses graves, souvent mortelles, sans traitement curatif. La vaccination, lorsque des vaccins sont disponibles et recommandés localement, est la meilleure prévention. Protégez les cages des moustiques, des puces et des autres insectes, isolez tout nouvel animal et ne partagez pas le matériel entre élevages. Devant des yeux gonflés, des nodules, des saignements ou une mort subite, isolez l’animal et contactez immédiatement un vétérinaire. Respectez scrupuleusement les délais d’attente et les règles de vaccination. Ce conseil ne remplace pas un vétérinaire.`,
  },
  {
    id: 'canicule',
    title: 'Chaleur et canicule',
    specific: true,
    keywords: ['canicule', 'chaleur', 'il fait chaud', 'halete', 'haletent', 'stress thermique', 'oreilles chaudes', 'insolation', 'temperature', 'forte chaleur', 'soleil', 'ete'],
    answer: `Au-delà de 30 °C, les lapins souffrent : halètement, oreilles chaudes, abattement, baisse d’appétit. Placez les cages à l’ombre, améliorez la ventilation sans courants d’air, donnez de l’eau fraîche et propre à volonté et privilégiez les fourrages frais et flétris. Évitez toute manipulation, transport ou saillie aux heures chaudes. N’aspergez pas les cages avec trop d’eau : un sol humide favorise les maladies. Un lapin haletant, prostré ou incapable de se lever doit être vu en urgence par un vétérinaire.`,
  },
  {
    id: 'mortalite_lapereaux',
    title: 'Mortalité des lapereaux',
    specific: true,
    keywords: ['lapereaux meurent', 'petits meurent', 'mortalite des lapereaux', 'mortalite neonatale', 'nid froid', 'nid humide', 'manque de lait', 'portee nombreuse', 'lapereaux froids', 'lapereaux ecrases', 'allaitement', 'lait'],
    answer: `Les pertes de lapereaux ont souvent plusieurs causes : nid froid ou humide, mère stressée ou qui manque de lait, portée trop nombreuse, diarrhée, écrasement. Vérifiez que le nid est sec et bien isolé du sol ; ne manipulez pas les petits inutilement, mais retirez les mort-nés. Donnez à la mère une alimentation et de l’eau à volonté ; sa ration doit être plus riche pendant l’allaitement. Nettoyez et désinfectez le clapier, isolez les animaux malades. Si plusieurs portées sont touchées, faites examiner les lapereaux ou la mère par un vétérinaire. Évitez de mélanger des portées de mères différentes sans précaution.`,
  },
  {
    id: 'hygiene',
    title: 'Hygiène du clapier',
    keywords: ['nettoyer', 'nettoyage', 'desinfecter', 'desinfection', 'odeur', 'ammoniac', 'fumier', 'compost', 'mouches', 'rats', 'souris', 'puces', 'parasites externes', 'salete', 'proprete'],
    answer: `Nettoyez les déjections au moins une fois par jour, lavez les mangeoires et les abreuvoirs, et désinfectez les cages chaque semaine avec un produit adapté, rincé et séché avant de remettre les animaux. Évitez l’humidité et l’accumulation d’ammoniac, qui irritent les voies respiratoires. Luttez contre les mouches, les rats et les souris : ils transportent des germes et attaquent les lapereaux. Stockez le fumier à l’écart et compostez-le avant utilisation au jardin. Utilisez un matériel distinct par clapier si possible et lavez-vous les mains avant et après les soins. Une cage propre et sèche vaut mieux qu’un traitement.`,
  },
  {
    id: 'croissance',
    title: 'Croissance et engraissement',
    keywords: ['croissance', 'engraissement', 'poids', 'peser', 'pesee', 'grossir', 'gain de poids', 'age de vente', 'quand vendre', 'poids de vente', 'abattage', 'rendement', 'indice de consommation', 'conversion', 'finition', 'combien de temps pour atteindre'],
    answer: `Pesez vos lapins toutes les 2 semaines et notez le poids dans l’application. En engraissement, un gain régulier est le meilleur indicateur d’une bonne ration et d’une bonne santé. Avec un concentré équilibré et un fourrage propre, la croissance est plus rapide. Un bon indice de consommation se situe souvent entre 3 et 4 kg d’aliment par kg de poids vif gagné. Séparez les mâles et les femelles à temps, évitez la surpopulation et triez régulièrement les animaux qui ne grossissent pas. Planifiez la vente lorsque le poids cible est atteint (souvent 2,5 à 3 kg vif pour les races améliorées, à adapter à votre marché) et calculez votre coût de revient avant de fixer le prix.`,
  },
  {
    id: 'rentabilite',
    title: 'Rentabilité',
    keywords: ['rentabilite', 'rentable', 'benefice', 'profit', 'marge', 'cout de revient', 'prix de vente', 'combien vendre', 'fixer le prix', 'investissement', 'analyse economique', 'business', 'modele economique', 'revenus', 'depenses', 'argent', 'gagner', 'seuil de rentabilite', 'amortir', 'rentabiliser'],
    answer: `La rentabilité se construit avec trois chiffres : coût de revient, prix de vente et taux de perte. L’alimentation représente souvent 60 à 70 % des charges ; achetez les matières premières en gros et produisez une partie du fourrage. Fixez votre prix à partir du coût de revient par lapin, pas seulement du prix du voisin. Réduisez la mortalité et les cages vides, vendez régulièrement et gardez une réserve pour les imprévus. Suivez chaque mois vos revenus et vos dépenses ; un résultat positif sur 3 mois consécutifs indique que le modèle tient. L’application calcule votre marge et votre trésorerie.`,
  },
  {
    id: 'marche_vente',
    title: 'Vendre et trouver des clients',
    keywords: ['vendre', 'vente', 'client', 'clients', 'clientele', 'restaurant', 'restaurateurs', 'marche', 'boucherie', 'hotel', 'livraison', 'reservation', 'promotion', 'emballage', 'prix', 'concurrence', 'commercialiser'],
    answer: `Pour vendre durablement : identifiez des clients réguliers (ménages, restaurants, revendeurs), proposez un produit régulier et propre, et regroupez les ventes pour limiter les déplacements. Faites connaître votre élevage par le bouche-à-oreille et les réseaux locaux, avec des photos et un poids clair. Fixez un prix cohérent et expliquez la qualité ; ne cassez pas les prix pour gagner un client à perte. Livrez à heures fixes, utilisez des emballages propres et respectez les règles d’hygiène pour la viande. Demandez un acompte pour les grosses commandes. Mieux vaut 3 clients fidèles que 10 clients occasionnels.`,
  },
  {
    id: 'races',
    title: 'Choisir une race',
    keywords: ['race', 'races', 'neo zelandais', 'neo zelandaise', 'californien', 'californienne', 'argente de champagne', 'race locale', 'croisement', 'rustique', 'gabarit', 'choisir une race', 'meilleure race', 'hybride'],
    answer: `Le choix de la race dépend du climat, de l’alimentation et du marché. Les races locales améliorées sont rustiques et adaptées à la chaleur ; les Néo-Zélandaises et Californiennes sont appréciées pour la croissance et la viande, mais demandent une meilleure alimentation et un bon suivi. L’Argenté de Champagne est un bon lapin de chair. Un croisement local × race améliorée peut combiner rusticité et croissance. Évitez de mélanger des races sans objectif clair : choisissez des reproducteurs en bonne santé, de bon gabarit, avec un historique reproductif connu. Achetez dans un élevage sain et respectez la quarantaine.`,
  },
  {
    id: 'gestion_stock',
    title: 'Gestion des stocks',
    keywords: ['stock', 'reapprovisionner', 'reapprovisionnement', 'commander', 'provision', 'inventaire', 'seuil d alerte', 'conservation', 'humidite', 'moisissure', 'peremption', 'gestion des stocks', 'acheter en gros', 'fournisseur', 'sacherie', 'rangement'],
    answer: `Gardez toujours un stock de sécurité correspondant à 2 à 4 semaines de consommation, ou davantage si l’approvisionnement est irrégulier. Stockez les concentrés au sec, à l’abri des rongeurs, sur des palettes, et utilisez les sacs les plus anciens en premier. Le foin et le fourrage doivent rester secs et sans moisissure. Notez chaque entrée et sortie, ainsi que le prix d’achat, pour calculer votre coût réel et repérer les pertes. Passez commande lorsque le stock atteint le seuil d’alerte ; pour les achats groupés, vérifiez la qualité et la date de fabrication. L’application calcule la couverture estimée de votre stock de concentré.`,
  },
  {
    id: 'fumier',
    title: 'Valoriser le fumier',
    keywords: ['fumier', 'compost', 'engrais', 'valoriser', 'maraichage', 'jardin', 'ameliorer le sol', 'litiere', 'effluents', 'vente de fumier'],
    answer: `Le fumier de lapin est un engrais intéressant, riche en azote et en matière organique. Stockez-le à l’écart des cages, en tas ou en composteur, et compostez-le 4 à 8 semaines avant de l’utiliser : la chaleur du compost détruit une partie des germes et des graines. Épandez-le avant la plantation ou incorporez-le légèrement au sol du maraîchage. Ne le mettez pas directement au contact des feuilles que vous consommez. Vendez-le aux maraîchers locaux, en sacs ou en bennes, et fixez un prix simple au volume. Un fumier bien géré réduit les odeurs et devient un revenu complémentaire.`,
  },
  {
    id: 'bien_etre',
    title: 'Bien-être et manipulation',
    keywords: ['bagarre', 'bagarres', 'morsure', 'stress', 'surpopulation', 'manipuler', 'manipulation', 'transport', 'peur', 'densite', 'se battent', 'mord', 'calme', 'bruit'],
    answer: `Les bagarres viennent souvent de la surpopulation, du mélange d’animaux inconnus, de la faim ou du manque de cachettes. Séparez les mâles adultes, ne mélangez pas des groupes constitués sans précaution et offrez un espace suffisant (0,5 à 0,7 m² par adulte). Manipulez les lapins en soutenant l’arrière-train, sans les porter par les oreilles, et limitez le bruit. Pour un transport, utilisez une caisse aérée avec de la litière sèche, à l’ombre. Un animal blessé ou qui ne mange plus doit être isolé et examiné.`,
  },
];

/* -------------------------------------------------------------------------- */
/*                               AIDES INTERNES                               */
/* -------------------------------------------------------------------------- */

function hasPhrase(q, term) {
  const t = normalizeText(term);
  if (!t) return false;
  return new RegExp(`(^| )${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`).test(q);
}

function hasAny(q, terms) {
  return terms.some((term) => hasPhrase(q, term));
}

function hasStem(q, stems) {
  return stems.some((stem) => q.includes(normalizeText(stem)));
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function money(state, amount) {
  return formatMoney(amount, state.farm.currency || 'FCFA');
}

function shortAnimal(animal) {
  if (!animal) return 'Animal';
  return animal.name || animal.code;
}

function stockQuantity(value, unit) {
  const quantity = Number(value) || 0;
  return `${formatNumber(quantity, Number.isInteger(quantity) ? 0 : 1)} ${unit || ''}`.trim();
}

function dateFr(iso) {
  return formatDate(iso, 'medium');
}

function dateFrLong(iso) {
  return formatDate(iso, 'long');
}

function daysLabel(days) {
  if (days === 0) return 'aujourd’hui';
  if (days === 1) return 'dans 1 jour';
  if (days > 1) return `dans ${days} jours`;
  return `en retard de ${Math.abs(days)} jour${Math.abs(days) > 1 ? 's' : ''}`;
}

function topicScore(q, topic) {
  const base = topic.keywords.reduce((score, keyword) => {
    if (!hasPhrase(q, keyword)) return score;
    return score + 1 + normalizeText(keyword).split(' ').length;
  }, 0);
  // Les sujets pathologiques précis passent avant les conseils généraux de prévention.
  return base > 0 && topic.specific ? base + 2 : base;
}

function bestTopic(q) {
  let best = null;
  for (const topic of TOPICS) {
    const score = topicScore(q, topic);
    if (!best || score > best.score) best = { topic, score };
  }
  return best;
}

function isAdviceQuestion(q) {
  return hasAny(q, [
    'comment', 'pourquoi', 'conseil', 'conseils', 'que faire', 'faut il', 'peut on',
    'comment eviter', 'comment ameliorer', 'comment gerer', 'comment reduire', 'comment augmenter',
    'combien donner', 'que donner', 'quoi donner', 'quelle ration', 'quel traitement', 'est ce normal',
    'que penser', 'est ce que je peux', 'est ce que je dois', 'est ce que il faut', 'est il possible',
  ]);
}

function isProblemQuestion(q) {
  return hasStem(q, [
    'diarrhee', 'coccidios', 'gale', 'psoropt', 'croute', 'demange', 'gratt', 'myxomatos',
    'vhd', 'pasteurell', 'rhinit', 'respir', 'eternu', 'nez qui coule', 'ecoulement nasal',
    'pneumonie', 'bouche ouverte', 'ne mange pas', 'ne boit pas', 'mange moins', 'ventre gonfle',
    'sang dans les selles', 'ventre', 'halet', 'canicule', 'stress thermique', 'oreilles chaudes',
    'lapereaux meurent', 'petits meurent', 'mortalite neonatale', 'mortalite des lapereaux',
    'abces', 'prostration', 'prostr', 'yeux gonfles', 'nodules', 'bagarre', 'se battent', 'morsure',
    'isole', 's isole', 'perte de poils', 'selles molles', 'excrements',
  ]);
}

function isGreeting(q) {
  return /^(bonjour|salut|bonsoir|coucou|hello|hey|bonne journee|bonne soiree|comment ca va|comment allez vous|ca va)( (a tous|a toutes|tout le monde))?$/.test(q);
}

function isThanks(q) {
  return /^(merci|merci beaucoup|merci bien|je te remercie|super merci|ca marche merci)$/.test(q);
}

function detectPeriodKey(q) {
  if (hasAny(q, ['aujourd hui', 'ce jour'])) return 'aujourd-hui';
  if (hasAny(q, ['cette semaine', 'la semaine'])) return 'semaine';
  if (hasAny(q, ['mois dernier', 'mois passe', 'le mois precedent'])) return 'mois-dernier';
  if (hasAny(q, ['30 jours', '30 derniers jours', 'trente jours'])) return '30j';
  if (hasAny(q, ['90 jours', '90 derniers jours', 'trois mois', '3 mois'])) return '90j';
  if (hasAny(q, ['cette annee', 'annee', 'annuel', 'depuis janvier'])) return 'annee';
  if (hasAny(q, ['depuis le debut', 'tout l historique', 'au total', 'en tout', 'tout temps', 'global', 'depuis toujours', 'toutes les donnees'])) return 'tout';
  return 'ce-mois';
}

const PERIOD_LABELS = {
  'aujourd-hui': 'aujourd’hui',
  semaine: 'cette semaine',
  'ce-mois': 'ce mois-ci',
  'mois-dernier': 'le mois dernier',
  '30j': 'sur les 30 derniers jours',
  '90j': 'sur les 90 derniers jours',
  annee: 'cette année',
  tout: 'depuis le début de l’historique',
};

function periodInfo(periodKey, nowDate) {
  const range = periodRange(periodKey, {}, nowDate);
  return {
    range,
    label: PERIOD_LABELS[periodKey] || 'sur cette période',
  };
}

function topGroups(groups, labels, limit = 3) {
  return groups
    .slice(0, limit)
    .map((group) => `${labels[group.category] || group.category} ${formatNumber(group.amount)}`)
    .join(', ');
}

function feedItemMentioned(q, item) {
  const name = normalizeText(item.name);
  if (!name) return false;
  if (hasPhrase(q, item.name)) return true;
  const words = name.split(' ').filter((word) => word.length >= 4);
  return words.length > 0 && words.some((word) => q.includes(word));
}

function findMentionedAnimals(state, q, rawQuery) {
  const compactQuery = normalizeText(rawQuery).replace(/ /g, '');
  return state.animals.filter((animal) => {
    const code = normalizeText(animal.code);
    const name = normalizeText(animal.name);
    const codeCompact = code.replace(/ /g, '').replace(/-/g, '');
    const codeHit = code && (hasPhrase(q, animal.code) || (compactQuery.includes(codeCompact) && codeCompact.length >= 3));
    const nameHit = name && name.length >= 3 && hasPhrase(q, animal.name);
    return codeHit || nameHit;
  });
}

/* -------------------------------------------------------------------------- */
/*                          RÉPONSES SUR LES DONNÉES                         */
/* -------------------------------------------------------------------------- */

function answerOverview(state) {
  const h = herdSummary(state);
  const currency = state.farm.currency || 'FCFA';
  const range = periodRange('ce-mois');
  const fin = financeSummary(state, range.from, range.to);
  const alertList = alerts(state);

  if (h.total === 0) {
    return `Votre élevage est vide pour le moment. Ajoutez vos premiers animaux, vos clapiers et vos aliments pour que je puisse vous aider à suivre l’élevage. Votre trésorerie de départ est de ${formatMoney(state.farm.openingCash || 0, currency)}.`;
  }

  const parts = [];
  const categoryWords = {
    reproductrice: ['reproductrice', 'reproductrices'],
    reproducteur: ['reproducteur', 'reproducteurs'],
    jeune: ['jeune', 'jeunes'],
    engraissement: ['lapin en engraissement', 'lapins en engraissement'],
    compagnie: ['animal de compagnie', 'animaux de compagnie'],
  };
  for (const [key, value] of Object.entries(h.byCategory)) {
    if (!value) continue;
    const forms = categoryWords[key] || [CATEGORY_LABELS[key] || key, CATEGORY_LABELS[key] || key];
    parts.push(`${value} ${value === 1 ? forms[0] : forms[1]}`);
  }

  let text = `Votre élevage compte ${plural(h.total, 'animal actif', 'animaux actifs')}${parts.length ? ` : ${parts.join(', ')}` : ''}. `;
  if (h.gestating.length > 0) {
    text += `${plural(h.gestating.length, 'femelle est gestante', 'femelles sont gestantes')}`;
    if (h.pending.length > 0) text += ` et ${plural(h.pending.length, 'saillie attend', 'saillies attendent')} confirmation`;
    text += `. `;
  } else if (h.pending.length > 0) {
    text += `${plural(h.pending.length, 'saillie attend', 'saillies attendent')} confirmation. `;
  }
  if (h.unweanedLitters.length > 0) {
    text += `${plural(h.unweanedLitters.length, 'portée n’est pas encore sevrée', 'portées ne sont pas encore sevrées')}. `;
  }

  if (fin.revenue === 0 && fin.expense === 0) {
    text += 'Aucune transaction n’est enregistrée ce mois-ci. ';
  } else {
    text += `Ce mois-ci, vous avez enregistré ${formatMoney(fin.revenue, currency)} de revenus pour ${formatMoney(fin.expense, currency)} de dépenses, soit un résultat net de ${formatMoney(fin.net, currency)}. `;
  }

  if (alertList.length > 0) {
    const titles = alertList.slice(0, 3).map((alert) => alert.title);
    text += `Points d’attention : ${titles.join(' ; ')}. `;
    if (alertList.length > 3) text += `Et ${alertList.length - 3} autre${alertList.length - 3 > 1 ? 's' : ''} alerte${alertList.length - 3 > 1 ? 's' : ''}. `;
  } else {
    text += 'Aucune alerte en cours : les échéances et les stocks sont à jour. ';
  }
  text += `Votre trésorerie globale est de ${formatMoney(cashBalance(state), currency)}.`;
  return text;
}

function answerInventory(state, q) {
  const h = herdSummary(state);
  const active = h.active;
  if (h.total === 0) {
    return 'Votre élevage ne compte aucun animal actif pour le moment. Ajoutez votre premier animal pour commencer le suivi.';
  }

  const wantsFemales = hasAny(q, ['femelles', 'femelle', 'lapines', 'lapine']);
  const wantsMales = hasAny(q, ['males', 'male']);
  const wantsDoes = hasAny(q, ['reproductrices', 'reproductrice']);
  const wantsBucks = hasAny(q, ['reproducteurs', 'reproducteur']);
  const wantsYoung = hasAny(q, ['jeunes', 'jeune', 'lapereaux', 'lapereau']);
  const wantsFattening = hasAny(q, ['engraissement', 'engraisses', 'engraisse']);

  if (wantsDoes && !hasAny(q, ['lapins', 'animaux', 'effectif'])) {
    return `Vous avez ${plural(h.byCategory.reproductrice || 0, 'reproductrice active', 'reproductrices actives')}. ${h.gestating.length > 0 ? `${plural(h.gestating.length, 'est gestante', 'sont gestantes')}.` : 'Aucune gestation confirmée actuellement.'}`;
  }
  if (wantsBucks && !hasAny(q, ['lapins', 'animaux', 'effectif'])) {
    return `Vous avez ${plural(h.byCategory.reproducteur || 0, 'reproducteur actif', 'reproducteurs actifs')}.`;
  }
  if (wantsFattening && !hasAny(q, ['lapins', 'animaux', 'effectif'])) {
    return `Vous avez ${plural(h.byCategory.engraissement || 0, 'lapin en engraissement', 'lapins en engraissement')}.`;
  }
  if (wantsYoung && !hasAny(q, ['lapins', 'animaux', 'effectif'])) {
    const young = h.byCategory.jeune || 0;
    return `Vous avez ${plural(young, 'jeune', 'jeunes')} au sens de la catégorie « jeune » (hors engraissement). ${active.filter((animal) => animal.litterId && ['jeune', 'engraissement'].includes(animal.category)).length > 0 ? 'Cela inclut les lapereaux des portées.' : ''}`.trim();
  }
  if (wantsFemales && !hasAny(q, ['lapins', 'animaux', 'effectif'])) {
    return `Vous avez ${plural(h.does, 'femelle active', 'femelles actives')}, dont ${h.byCategory.reproductrice || 0} reproductrices.`;
  }
  if (wantsMales && !hasAny(q, ['lapins', 'animaux', 'effectif'])) {
    return `Vous avez ${plural(h.bucks, 'mâle actif', 'mâles actifs')}, dont ${h.byCategory.reproducteur || 0} reproducteurs.`;
  }

  return `Votre élevage compte ${plural(h.total, 'animal actif', 'animaux actifs')} : ${h.byCategory.reproducteur || 0} reproducteurs, ${h.byCategory.reproductrice || 0} reproductrices, ${h.byCategory.jeune || 0} jeunes et ${h.byCategory.engraissement || 0} en engraissement${h.byCategory.compagnie ? `, ${h.byCategory.compagnie} animaux de compagnie` : ''}. Côté sexes : ${plural(h.bySex.F, 'femelle')}, ${plural(h.bySex.M, 'mâle')} et ${plural(h.bySex['?'], 'sexe à déterminer', 'sexes à déterminer')}.`;
}

function answerFinance(state, q, nowDate) {
  const key = detectPeriodKey(q);
  const { range, label } = periodInfo(key, nowDate);
  const fin = financeSummary(state, range.from, range.to);
  const currency = state.farm.currency || 'FCFA';

  if (hasAny(q, ['tresorerie', 'caisse', 'solde'])) {
    let text = `Votre trésorerie globale est de ${formatMoney(cashBalance(state), currency)}. Elle correspond au fonds de départ de ${formatMoney(state.farm.openingCash || 0, currency)}, augmenté des recettes et diminué des dépenses enregistrées.`;
    if (fin.revenue + fin.expense > 0) {
      text += ` ${label.charAt(0).toUpperCase() + label.slice(1)}, le résultat net est de ${formatMoney(fin.net, currency)} (${formatMoney(fin.revenue, currency)} de revenus, ${formatMoney(fin.expense, currency)} de dépenses).`;
    }
    return text;
  }

  if (fin.revenueCount === 0 && fin.expenseCount === 0) {
    return `Aucune transaction n’est enregistrée ${label}. Votre trésorerie globale reste de ${formatMoney(cashBalance(state), currency)}.`;
  }

  let text = `${label.charAt(0).toUpperCase() + label.slice(1)}, vous avez enregistré ${formatMoney(fin.revenue, currency)} de revenus et ${formatMoney(fin.expense, currency)} de dépenses, soit un résultat net de ${formatMoney(fin.net, currency)}`;
  if (fin.revenue > 0) text += ` (marge de ${formatPercent(fin.margin, 1)})`;
  text += '. ';

  if (fin.revenueByCategory.length > 0) {
    text += `Principales recettes : ${topGroups(fin.revenueByCategory, INCOME_LABELS)}. `;
  }
  if (fin.expenseByCategory.length > 0) {
    text += `Principaux postes de dépenses : ${topGroups(fin.expenseByCategory, EXPENSE_LABELS)}. `;
  }
  text += `Votre trésorerie globale est de ${formatMoney(fin.cash, currency)}.`;

  if (fin.net < 0) {
    text += ' Le résultat est négatif : regardez d’abord les postes les plus lourds et les dépenses exceptionnelles.';
  } else if (fin.net > 0) {
    text += ' Le résultat est positif : pensez à mettre une partie de côté pour les achats de stock.';
  }
  return text;
}

function answerFeedStock(state, q) {
  const items = state.feedItems;
  const currency = state.farm.currency || 'FCFA';
  if (items.length === 0) {
    return 'Aucun aliment n’est enregistré. Ajoutez vos aliments et leurs stocks dans l’onglet Alimentation pour que je puisse vous indiquer ce qui reste.';
  }

  const focus = items.filter((item) => feedItemMentioned(q, item));
  const low = lowStockItems(state);
  const coverage = getFeedCoverage(state);
  const wantsLow = hasAny(q, ['bas', 'alerte', 'alertes', 'rupture', 'manque', 'epuise', 'critique']);

  if (focus.length > 0) {
    const lines = focus.map((item) => `${item.name} : ${stockQuantity(item.stockQty, item.unit)}, seuil d’alerte ${stockQuantity(item.minStock, item.unit)}${Number(item.stockQty) <= Number(item.minStock) ? ' — stock à surveiller' : ''}`);
    return `Stock actuel — ${lines.join(' ; ')}.`;
  }

  if (wantsLow) {
    if (low.length === 0) return `Aucun aliment n’est sous son seuil d’alerte. Le stock total est estimé à ${formatMoney(stockValue(state), currency)}.`;
    const lines = low.map((item) => `${item.name} (${stockQuantity(item.stockQty, item.unit)} restant${Number(item.stockQty) > 1 ? 's' : ''})`);
    return `Aliments sous le seuil d’alerte : ${lines.join(', ')}. Pensez à réapprovisionner ces articles.`;
  }

  const value = stockValue(state);
  const lowText = low.length > 0
    ? `Stock bas : ${low.map((item) => `${item.name} (${stockQuantity(item.stockQty, item.unit)})`).join(', ')}.`
    : 'Aucun aliment sous le seuil d’alerte.';
  let text = `Vous avez ${plural(items.length, 'aliment enregistré', 'aliments enregistrés')} pour une valeur estimée de ${formatMoney(value, currency)}. ${lowText}`;
  if (coverage.concentrateStockKg > 0 && coverage.dailyConcentrateKg > 0) {
    text += ` Concentrés : ${formatNumber(coverage.concentrateStockKg, 0)} kg en stock, soit environ ${formatNumber(coverage.coverageDays, 0)} jours de couverture au rythme estimé de ${formatNumber(coverage.dailyConcentrateKg, 1)} kg par jour.`;
  }
  return text;
}

function answerHealthStatus(state, q) {
  const treatments = activeTreatments(state);
  const withdrawals = activeWithdrawals(state);
  const vet = state.farm.vetName || '';
  const wantsVet = hasAny(q, ['veterinaire']);
  const wantsWithdrawal = hasAny(q, ['delai d attente', 'delais d attente', 'attente']);

  const parts = [];
  if (wantsVet && vet) {
    parts.push(`Votre vétérinaire est ${vet}${state.farm.vetPhone ? ` (${state.farm.vetPhone})` : ''}.`);
  }

  if (!wantsWithdrawal) {
    if (treatments.length === 0) {
      parts.push('Aucun traitement en cours n’est enregistré.');
    } else {
      const lines = treatments.map((event) => {
        const animal = event.animal ? animalLabel(event.animal) : 'Animal';
        return `${animal} — ${event.title || HEALTH_TYPE_LABELS[event.type] || 'traitement'}${event.product ? ` (${event.product})` : ''}`;
      });
      parts.push(`${plural(treatments.length, 'traitement en cours', 'traitements en cours')} : ${lines.join(' ; ')}.`);
    }
  }

  if (withdrawals.length === 0) {
    parts.push('Aucun délai d’attente actif.');
  } else {
    const lines = withdrawals.map((event) => `${event.animal ? animalLabel(event.animal) : 'Animal'} jusqu’au ${dateFr(event.withdrawalEnd)} (${daysLabel(event.daysLeft)})`);
    parts.push(`${plural(withdrawals.length, 'délai d’attente en cours', 'délais d’attente en cours')} : ${lines.join(' ; ')}.`);
  }

  if (withdrawals.length > 0 && !wantsWithdrawal) {
    parts.push('Respectez ces délais avant toute vente ou consommation de viande.');
  }
  if (treatments.length > 0) {
    parts.push('Terminez le traitement prescrit et consultez un vétérinaire si l’état s’aggrave.');
  }
  return parts.join(' ');
}

function answerAlerts(state) {
  const list = alerts(state);
  if (list.length === 0) {
    return 'Aucune alerte en cours : les mises bas, les sevrages, les stocks et les traitements sont à jour.';
  }
  const top = list.slice(0, 5);
  return `Vous avez ${plural(list.length, 'point d’attention', 'points d’attention')}. Les plus urgents : ${top.map((alert) => alert.title).join(' ; ')}.${list.length > 5 ? ` Et ${list.length - 5} autre${list.length - 5 > 1 ? 's' : ''}.` : ''} Ouvrez le tableau de bord pour le détail et les actions à faire.`;
}

function answerReproduction(state, q) {
  const coming = getUpcomingKindlings(state);
  const unweaned = state.litters.filter((litter) => !litter.weaningDate);
  const toWean = getLittersToWean(state);
  const wantsWeaning = hasAny(q, ['a sevrer', 'sevrage', 'sevres', 'sevre', 'sevrer', 'lapereaux a sevrer']);
  const wantsLitters = hasAny(q, ['portee', 'portees', 'litiere', 'litteres', 'lapereaux', 'reproduction']);
  const wantsAvailable = hasAny(q, ['disponibles', 'disponible', 'pretes', 'prete', 'a saillir', 'a mettre au male']);
  const parts = [];

  if (wantsWeaning) {
    if (unweaned.length === 0) {
      parts.push('Toutes les portées enregistrées sont sevrées.');
    } else {
      const lines = unweaned.map((litter) => {
        const doe = getAnimal(state, litter.doeId);
        const aliveKits = state.animals.filter((animal) => animal.litterId === litter.id && animal.status === 'actif').length;
        const age = Math.floor((new Date(`${todayISO()}T12:00:00`) - new Date(`${litter.birthDate}T12:00:00`)) / 86400000);
        const dueDate = new Date(`${litter.birthDate}T12:00:00`);
        dueDate.setDate(dueDate.getDate() + 35);
        const dueIso = `${dueDate.getFullYear()}-${String(dueDate.getMonth() + 1).padStart(2, '0')}-${String(dueDate.getDate()).padStart(2, '0')}`;
        const ready = age >= 35;
        return `${litter.code}${doe ? ` (${shortAnimal(doe)})` : ''} : ${age} jours, ${plural(aliveKits, 'lapereau actif', 'lapereaux actifs')}; ${ready ? 'sevrage à programmer' : `sevrage possible vers le ${dateFr(dueIso)}`}`;
      });
      parts.push(`${plural(unweaned.length, 'portée non sevrée', 'portées non sevrées')} : ${lines.join(' ; ')}.`);
    }
  } else {
    if (coming.length === 0) {
      parts.push('Aucune gestation ni saillie en attente.');
    } else {
      const lines = coming.map((mating) => {
        const doe = mating.doe ? animalLabel(mating.doe) : 'Femelle';
        if (mating.status === 'gestante') {
          return `${doe} : gestante, mise bas prévue le ${dateFr(mating.expectedKindlingDate)} (${daysLabel(mating.daysUntil)})`;
        }
        return `${doe} : saillie le ${dateFr(mating.date)}, gestation à confirmer; mise bas théorique le ${dateFr(mating.expectedKindlingDate)}`;
      });
      parts.push(`Suivi des gestations : ${lines.join(' ; ')}.`);
    }
    if (wantsLitters || coming.length === 0) {
      parts.push(`${plural(state.litters.length, 'portée enregistrée', 'portées enregistrées')}, dont ${unweaned.length} non sevrée${unweaned.length > 1 ? 's' : ''}.`);
      if (toWean.length > 0) {
        const lines = toWean.map((litter) => `${litter.code}${litter.doe ? ` (${shortAnimal(litter.doe)})` : ''} à ${litter.ageDays} jours`);
        parts.push(`Sevrage à programmer : ${lines.join(', ')}.`);
      }
    }
  }

  if (wantsAvailable) {
    const occupied = new Set(coming.map((mating) => mating.doeId));
    const free = state.animals.filter((animal) => animal.status === 'actif' && animal.sex === 'F' && !occupied.has(animal.id));
    if (free.length === 0) {
      parts.push('Aucune femelle active n’est disponible pour une nouvelle saillie.');
    } else {
      parts.push(`Femelles sans gestation en cours : ${free.map((animal) => animalLabel(animal)).join(', ')}. Vérifiez leur état général et l’âge du sevrage avant de les remettre au mâle.`);
    }
  }
  return parts.join(' ');
}

function answerSales(state, q, nowDate) {
  const key = detectPeriodKey(q);
  const { range, label } = periodInfo(key, nowDate);
  const sales = totalAnimalsSold(state, range.from, range.to);
  const currency = state.farm.currency || 'FCFA';
  if (sales.count === 0) {
    return `Aucune vente d’animaux n’est enregistrée ${label}. Les ventes en lot de viande ou de fumier sont comptées séparément dans votre chiffre d’affaires.`;
  }
  const soldAnimals = sales.transactions
    .filter((transaction) => transaction.animalId)
    .map((transaction) => getAnimal(state, transaction.animalId))
    .filter(Boolean)
    .map((animal) => animalLabel(animal));
  let text = `${label.charAt(0).toUpperCase() + label.slice(1)}, vous avez enregistré ${plural(sales.count, 'vente d’animal', 'ventes d’animaux')} pour ${formatMoney(sales.amount, currency)}.`;
  if (soldAnimals.length > 0) text += ` Animaux concernés : ${soldAnimals.slice(0, 8).join(', ')}${soldAnimals.length > 8 ? '…' : ''}.`;
  return text;
}

function answerMortality(state, q, nowDate) {
  const key = detectPeriodKey(q);
  const { range, label } = periodInfo(key, nowDate);
  const stats = reproductionStats(state, range.from, range.to);
  if (stats.deaths === 0) return `Aucun décès n’est enregistré ${label}.`;
  const dead = state.animals
    .filter((animal) => animal.status === 'mort' && animal.deathDate && animal.deathDate >= range.from && animal.deathDate <= range.to)
    .map((animal) => animalLabel(animal));
  return `${label.charAt(0).toUpperCase() + label.slice(1)}, ${plural(stats.deaths, 'décès a été enregistré', 'décès ont été enregistrés')}${dead.length ? ` : ${dead.slice(0, 8).join(', ')}${dead.length > 8 ? '…' : ''}` : ''}. Pensez à noter la cause dans l’onglet Santé pour mieux comprendre les pertes.`;
}

function answerCages(state) {
  const cages = cagesWithOccupancy(state);
  if (cages.length === 0) {
    return 'Aucun clapier n’est enregistré. Ajoutez vos cages et leur capacité dans l’onglet Clapiers pour suivre l’occupation.';
  }
  const totalCapacity = cages.reduce((total, cage) => total + Number(cage.capacity || 0), 0);
  const totalOccupied = cages.reduce((total, cage) => total + cage.activeCount, 0);
  const over = cages.filter((cage) => cage.overCapacity);
  const lines = cages.map((cage) => `${cage.name} : ${cage.activeCount}/${cage.capacity}`);
  let text = `Vos ${plural(cages.length, 'clapier', 'clapiers')} offrent ${totalCapacity} places et accueillent ${plural(totalOccupied, 'animal', 'animaux')}. Occupation : ${lines.join(' ; ')}.`;
  if (over.length > 0) {
    text += ` Surcapacité : ${over.map((cage) => cage.name).join(', ')}.`;
  } else {
    text += ' Aucun clapier n’est en surcapacité.';
  }
  return text;
}

function answerAnimal(state, animal) {
  const cage = state.cages.find((item) => item.id === animal.cageId);
  const weights = getAnimalWeights(state, animal.id);
  const lastWeight = weights[weights.length - 1];
  const health = getAnimalHealth(state, animal.id);
  const activeMating = animal.sex === 'F' ? getActiveMatingForDoe(state, animal.id) : null;
  const litters = getAnimalLitters(state, animal.id);
  const latestLitter = litters[0];
  const statusLabel = STATUS_LABELS[animal.status] || animal.status;

  let text = `${animalLabel(animal)} : ${SEX_LABELS[animal.sex] || 'sexe à déterminer'}, ${CATEGORY_LABELS[animal.category] || animal.category}${animal.breed ? ` ${animal.breed}` : ''}, ${ageLabel(animal.birthDate)}. `;
  if (animal.status !== 'actif') {
    text += `Statut : ${statusLabel}${animal.exitDate ? ` depuis le ${dateFr(animal.exitDate)}` : ''}. `;
  } else {
    text += `Statut : actif${cage ? `, clapier ${cage.name}` : ', sans clapier attribué'}. `;
  }
  if (lastWeight) {
    text += `Dernier poids : ${formatNumber(lastWeight.weightKg, 2)} kg le ${dateFr(lastWeight.date)}. `;
  } else {
    text += 'Poids : non renseigné. ';
  }

  if (animal.sex === 'F') {
    if (activeMating) {
      if (activeMating.status === 'gestante') {
        text += `Gestante, mise bas prévue le ${dateFr(activeMating.expectedKindlingDate)} (${daysLabel(Math.floor((new Date(`${activeMating.expectedKindlingDate}T12:00:00`) - new Date(`${todayISO()}T12:00:00`)) / 86400000))}). `;
      } else {
        text += `Saillie du ${dateFr(activeMating.date)}, gestation à confirmer; mise bas théorique le ${dateFr(activeMating.expectedKindlingDate)}. `;
      }
    } else if (latestLitter) {
      const unweaned = !latestLitter.weaningDate;
      const aliveKits = state.animals.filter((kit) => kit.litterId === latestLitter.id && kit.status === 'actif').length;
      text += `Dernière portée ${latestLitter.code} le ${dateFr(latestLitter.birthDate)} (${plural(aliveKits, 'lapereau actif', 'lapereaux actifs')}${unweaned ? ', non sevrée' : ', sevrée'}). `;
    } else {
      text += 'Aucune gestation ni portée enregistrée. ';
    }
  }

  const activeHealth = health.filter((event) => event.status === 'en_cours' || (event.withdrawalEnd && event.withdrawalEnd >= todayISO()));
  if (activeHealth.length === 0) {
    text += 'Aucun traitement en cours.';
  } else {
    const lines = activeHealth.map((event) => {
      const withdrawal = event.withdrawalEnd && event.withdrawalEnd >= todayISO()
        ? `, délai d’attente jusqu’au ${dateFr(event.withdrawalEnd)}`
        : '';
      return `${event.title || HEALTH_TYPE_LABELS[event.type] || 'suivi'}${event.product ? ` (${event.product})` : ''}${withdrawal}`;
    });
    text += `Santé : ${lines.join(' ; ')}.`;
  }
  return text.trim();
}

function answerAnimalLookup(state, animals) {
  if (animals.length === 1) return answerAnimal(state, animals[0]);
  const limited = animals.slice(0, 3).map((animal) => answerAnimal(state, animal));
  const rest = animals.length - 3 > 0 ? `\nEt ${animals.length - 3} autre${animals.length - 3 > 1 ? 's' : ''} ${animals.length - 3 > 1 ? 'animaux' : 'animal'} correspondent.` : '';
  return `${limited.join('\n')}${rest}`;
}

/* -------------------------------------------------------------------------- */
/*                           RÉPONSES TECHNIQUES                              */
/* -------------------------------------------------------------------------- */

function fallbackAnswer(state) {
  return `Je n’ai pas assez d’éléments pour répondre précisément. Je peux vous aider sur trois terrains : les données de votre ferme (« Combien d’animaux ai-je ? », « Quel est mon résultat ce mois ? », « Quelles mises bas sont prévues ? »), les conseils techniques (habitat, alimentation, reproduction, santé, croissance, rentabilité) et les alertes du jour. Reformulez votre question ou essayez par exemple : « Comment nourrir une lapine allaitante ? ».`;
}

/* -------------------------------------------------------------------------- */
/*                                POINT D'ENTRÉE                              */
/* -------------------------------------------------------------------------- */

export function answerExpert(rawQuery, state, nowDate = new Date()) {
  const raw = String(rawQuery ?? '').trim();
  if (!raw) {
    return 'Posez-moi votre question : je peux consulter les données de votre élevage et vous donner des conseils pratiques en cuniculture.';
  }

  const q = normalizeText(raw);
  const nowIso = todayISO(nowDate);

  if (isGreeting(q)) {
    return `Bonjour ! Je suis votre assistant cunicole. Je peux faire le point sur votre élevage, retrouver une fiche animal, calculer vos résultats ou répondre à une question technique. Que souhaitez-vous savoir ?`;
  }
  if (isThanks(q)) {
    return 'Avec plaisir. N’hésitez pas si vous avez une autre question sur l’élevage.';
  }
  if (hasAny(q, ['que sais tu faire', 'que peux tu faire', 'tu peux faire quoi', 'aide moi', 'comment tu peux m aider', 'quelles sont tes fonctions', 'mode d emploi'])) {
    return `Voici ce que je peux faire pour vous :
• Consulter votre élevage : effectif, fiches animal, gestations, mises bas, sevrages, stock d’aliments, santé, clapiers.
• Analyser vos finances : revenus, dépenses, résultat net, trésorerie et ventes.
• Vous signaler les alertes et les tâches importantes.
• Vous conseiller en élevage : habitat, alimentation, reproduction, santé, croissance, races, rentabilité.
Posez votre question simplement, à l’écrit ou avec le micro.`;
  }

  const mentionedAnimals = findMentionedAnimals(state, q, raw);
  const lookupMarkers = hasAny(q, [
    'fiche', 'info', 'infos', 'information', 'poids', 'age', 'quel age', 'ou est', 'ou se trouve',
    'cage', 'clapier', 'sante', 'malade', 'etat', 'saillie', 'gestation', 'gestante', 'mise bas',
    'petits', 'portee', 'historique', 'parle moi', 'dis moi', 'comment va', 'comment se porte',
    'pesee', 'derniere pesee', 'derniere portee', 'detail', 'details', 'statut',
  ]);
  const bareName = mentionedAnimals.length === 1 && (q === normalizeText(mentionedAnimals[0].name) || q === normalizeText(mentionedAnimals[0].code) || q === normalizeText(mentionedAnimals[0].code).replace(/\s+/g, ''));
  if (mentionedAnimals.length > 0 && (lookupMarkers || bareName)) {
    return answerAnimalLookup(state, mentionedAnimals);
  }

  // Questions d'état : elles portent sur les données, pas sur un conseil générique.
  if (hasAny(q, ['comment va', 'comment se porte', 'comment vont', 'comment se portent', 'comment se passe', 'comment se passent'])) {
    if (!mentionedAnimals.length) {
      if (hasAny(q, ['sante'])) return answerHealthStatus(state, q);
      if (hasAny(q, ['stock', 'alimentation', 'nourriture', 'provende'])) return answerFeedStock(state, q);
      if (hasAny(q, ['reproduction', 'gestation', 'mise bas'])) return answerReproduction(state, q);
      if (hasAny(q, ['clapier', 'clapiers', 'cage', 'cages'])) return answerCages(state);
      if (hasAny(q, ['finances', 'finance', 'tresorerie', 'argent', 'economie'])) return answerFinance(state, q, nowDate);
      if (hasAny(q, ['elevage', 'ferme', 'lapins', 'animaux', 'troupeau', 'cheptel', 'exploitation'])) return answerOverview(state);
    }
  }

  const advice = isAdviceQuestion(q);
  const problem = isProblemQuestion(q);
  const best = bestTopic(q);

  if (best && best.score >= 2) {
    const asksForCount = hasAny(q, ['combien']) && hasAny(q, ['traitement', 'traitements', 'malade', 'malades', 'cas']);
    if ((advice || problem) && !asksForCount) {
      return best.topic.answer;
    }
  }

  // Alertes et échéances
  if (hasAny(q, ['alerte', 'alertes', 'urgent', 'urgence', 'taches a faire', 'taches du jour', 'echeances', 'echeance', 'rappels', 'rappel', 'quoi faire aujourd hui', 'que faire aujourd hui', 'planning du jour', 'a faire aujourd hui', 'points d attention'])) {
    return answerAlerts(state);
  }

  // Reproduction (données)
  const reproductionData =
    hasAny(q, ['gestante', 'gestantes', 'en gestation', 'gestation en cours']) ||
    (hasAny(q, ['mise bas', 'mises bas']) && hasAny(q, ['quand', 'prevue', 'prevues', 'prevu', 'preus', 'prochaine', 'prochaines', 'liste', 'date', 'dates', 'combien', 'calendrier'])) ||
    hasAny(q, ['a sevrer', 'portees a sevrer', 'litteres a sevrer', 'sevrage a programmer', 'sevrages a venir']) ||
    (hasAny(q, ['saillie', 'saillies']) && hasAny(q, ['quand', 'recentes', 'en attente', 'a confirmer', 'combien', 'liste'])) ||
    (hasAny(q, ['portee', 'portees', 'litiere', 'litteres']) && hasAny(q, ['combien', 'quelles', 'quels', 'liste', 'recentes', 'a sevrer'])) ||
    (hasAny(q, ['femelles', 'femelle', 'lapines']) && hasAny(q, ['disponibles', 'disponible', 'pretes', 'prete', 'a saillir']));
  if (reproductionData) return answerReproduction(state, q);

  // Santé (données)
  const healthData =
    hasAny(q, ['sous traitement', 'traitement en cours', 'traitements en cours', 'etat sanitaire', 'etat de sante', 'sante de mes', 'sante des animaux', 'sante du troupeau', 'sante de mon', 'delai d attente', 'delais d attente', 'derniers soins', 'veterinaire']) ||
    (hasAny(q, ['combien']) && hasAny(q, ['malade', 'malades', 'traitement', 'traitements'])) ||
    (hasAny(q, ['quels', 'quelles']) && hasAny(q, ['animaux malades', 'animaux sont malades', 'femelles malades', 'lapins malades', 'sous traitement'])) ||
    (hasAny(q, ['liste']) && hasAny(q, ['malades', 'traitements en cours']));
  if (healthData) return answerHealthStatus(state, q);

  // Stock d'aliments
  const feedData =
    hasAny(q, ['stock', 'stocks', 'inventaire', 'rupture', 'provision', 'provisions', 'reste t il', 'il me reste', 'quantite restante', 'stock bas', 'stock actuel']) ||
    (hasAny(q, ['combien', 'quel', 'quelle']) && hasAny(q, ['provende', 'concentre', 'foin', 'fourrage', 'moringa', 'son de ble', 'mineraux', 'aliment', 'aliments', 'nourriture']));
  if (feedData) return answerFeedStock(state, q);

  // Finances
  const financeData =
    hasAny(q, [
      'benefice', 'benefices', 'resultat', 'resultats', 'depense', 'depenses', 'revenu', 'revenus',
      'recette', 'recettes', 'chiffre d affaire', 'chiffre d affaires', 'marge', 'tresorerie', 'solde',
      'caisse', 'budget', 'finance', 'finances', 'financier', 'financiere', 'financierement', 'perte', 'pertes',
      'bilan financier', 'bilan economique', 'combien j ai gagne', 'combien ai je gagne', 'combien on a gagne',
      'combien je gagne', 'combien j ai depense', 'combien ai je depense', 'combien j ai encaisse',
    ]) ||
    (hasAny(q, ['combien']) && hasAny(q, ['argent', 'recettes', 'depenses', 'revenus']));
  if (financeData) return answerFinance(state, q, nowDate);

  // Ventes d'animaux
  const salesData =
    hasAny(q, ['animaux vendus', 'lapins vendus', 'combien de ventes', 'nombre de ventes', 'ventes d animaux', 'ventes de lapins', 'combien en ai je vendu', 'combien ai je vendu', 'combien j ai vendu']) ||
    (hasAny(q, ['combien']) && hasAny(q, ['vendu', 'vendus', 'vendues']));
  if (salesData) return answerSales(state, q, nowDate);

  // Décès / mortalité
  const mortalityData =
    hasAny(q, ['combien de morts', 'combien de deces', 'nombre de morts', 'nombre de deces', 'deces enregistres', 'morts ce mois', 'mortalite ce mois', 'taux de mortalite', 'combien sont morts', 'combien sont decedes']) ||
    (hasAny(q, ['combien']) && hasAny(q, ['morts', 'mortes', 'decedes', 'deces', 'mortalite']));
  if (mortalityData) return answerMortality(state, q, nowDate);

  // Clapiers
  const cagesData =
    hasAny(q, ['occupation', 'places libres', 'places disponibles', 'clapiers libres', 'clapiers disponibles', 'clapiers sont libres']) ||
    (hasAny(q, ['combien', 'quel', 'quelle', 'quels', 'quelles', 'etat']) && hasAny(q, ['cage', 'cages', 'clapier', 'clapiers', 'places']));
  if (cagesData) return answerCages(state);

  // Effectif
  const inventoryData =
    hasAny(q, ['effectif', 'cheptel', 'troupeau', 'nombre de lapins', 'nombre d animaux', 'nombre d anim', 'combien d animaux', 'combien de lapins', 'combien de lapines']) ||
    (hasAny(q, ['combien', 'quel', 'quelle']) && hasAny(q, ['animaux', 'animal', 'lapin', 'lapins', 'lapine', 'lapines', 'reproducteurs', 'reproducteur', 'reproductrices', 'reproductrice', 'jeunes', 'engraissement', 'lapereaux', 'lapereau', 'femelles', 'males']));
  if (inventoryData) return answerInventory(state, q);

  // Vue d'ensemble
  const overviewData =
    hasAny(q, ['resume', 'vue d ensemble', 'situation generale', 'point general', 'bilan de l elevage', 'comment va l elevage', 'comment va la ferme', 'comment se porte l elevage', 'comment vont mes lapins', 'comment se portent mes lapins', 'etat de l elevage', 'situation de l elevage']) ||
    (hasAny(q, ['bilan']) && !hasAny(q, ['financier', 'economique']));
  if (overviewData) return answerOverview(state);

  // Conseil technique général
  if (best && best.score >= 2) {
    return best.topic.answer;
  }

  return fallbackAnswer(state);
}

/* -------------------------------------------------------------------------- */
/*                         CONTEXTE POUR L'IA OPTIONNELLE                      */
/* -------------------------------------------------------------------------- */

export function buildFarmContext(state, nowDate = new Date()) {
  const today = todayISO(nowDate);
  const currency = state.farm.currency || 'FCFA';
  const h = herdSummary(state);
  const range = periodRange('ce-mois', {}, nowDate);
  const fin = financeSummary(state, range.from, range.to);
  const coming = getUpcomingKindlings(state, today);
  const low = lowStockItems(state);
  const coverage = getFeedCoverage(state);
  const cages = cagesWithOccupancy(state);
  const treatmentList = activeTreatments(state);
  const withdrawalList = activeWithdrawals(state, today);
  const alertList = alerts(state, today);
  const lines = [];

  lines.push(`Date : ${dateFrLong(today)}. Ferme : ${state.farm.name}${state.farm.location ? `, ${state.farm.location}` : ''}. Devise : ${currency}.`);
  if (state.meta.demo) lines.push('Les données sont celles d’une ferme de démonstration.');
  const categoryText = Object.entries(h.byCategory)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => `${CATEGORY_LABELS[key] || key} : ${value}`)
    .join(' ; ');
  lines.push(`Cheptel actif : ${h.total} animaux (${categoryText || 'aucun'}). Femelles : ${h.bySex.F}, mâles : ${h.bySex.M}, sexes à déterminer : ${h.bySex['?']}.`);

  if (coming.length === 0) {
    lines.push(`Reproduction : aucune gestation ou saillie en attente. Portées non sevrées : ${h.unweanedLitters.length}.`);
  } else {
    lines.push(`Reproduction : ${coming.map((mating) => {
      const doe = mating.doe ? animalLabel(mating.doe) : 'Femelle';
      if (mating.status === 'gestante') return `${doe} gestante, mise bas prévue le ${dateFr(mating.expectedKindlingDate)} (${daysLabel(mating.daysUntil)})`;
      return `${doe} saillie du ${dateFr(mating.date)}, à confirmer (mise bas théorique le ${dateFr(mating.expectedKindlingDate)})`;
    }).join(' ; ')}. Portées non sevrées : ${h.unweanedLitters.length}.`);
  }
  const toWean = getLittersToWean(state, today);
  if (toWean.length > 0) lines.push(`Sevrages à programmer : ${toWean.map((litter) => `${litter.code} à ${litter.ageDays} jours`).join(', ')}.`);

  if (fin.revenue === 0 && fin.expense === 0) {
    lines.push('Finances du mois : aucune transaction enregistrée.');
  } else {
    lines.push(`Finances du mois (${dateFr(range.from)} au ${dateFr(range.to)}) : revenus ${formatMoney(fin.revenue, currency)}, dépenses ${formatMoney(fin.expense, currency)}, résultat net ${formatMoney(fin.net, currency)}. Trésorerie globale : ${formatMoney(fin.cash, currency)}.`);
  }

  if (state.feedItems.length === 0) {
    lines.push('Alimentation : aucun aliment enregistré.');
  } else {
    lines.push(`Alimentation : ${low.length > 0 ? `stocks bas : ${low.map((item) => `${item.name} (${stockQuantity(item.stockQty, item.unit)})`).join(', ')}` : 'aucun stock sous le seuil d’alerte'}. Concentrés : ${formatNumber(coverage.concentrateStockKg, 0)} kg, couverture estimée ${coverage.coverageDays === null ? 'non calculable' : `${formatNumber(coverage.coverageDays, 0)} jours`} au rythme de ${formatNumber(coverage.dailyConcentrateKg, 1)} kg/jour.`);
  }

  if (treatmentList.length > 0) {
    lines.push(`Traitements en cours : ${treatmentList.map((event) => `${event.animal ? animalLabel(event.animal) : 'animal'} — ${event.title}${event.product ? ` (${event.product})` : ''}`).join(' ; ')}.`);
  } else {
    lines.push('Traitements en cours : aucun.');
  }
  if (withdrawalList.length > 0) {
    lines.push(`Délais d’attente actifs : ${withdrawalList.map((event) => `${event.animal ? animalLabel(event.animal) : 'animal'} jusqu’au ${dateFr(event.withdrawalEnd)}`).join(' ; ')}.`);
  }

  if (cages.length > 0) {
    lines.push(`Clapiers : ${cages.map((cage) => `${cage.name} ${cage.activeCount}/${cage.capacity}`).join(' ; ')}.`);
  }
  if (alertList.length > 0) {
    lines.push(`Alertes actuelles : ${alertList.slice(0, 6).map((alert) => alert.title).join(' ; ')}.`);
  }
  lines.push(`Vétérinaire : ${state.farm.vetName ? `${state.farm.vetName}${state.farm.vetPhone ? ` (${state.farm.vetPhone})` : ''}` : 'non renseigné'}.`);

  return lines.join('\n');
}

export { TOPICS };
