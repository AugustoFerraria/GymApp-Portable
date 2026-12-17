import catalog from '../data/atlasCatalog.json';

const origin = 'https://mapa-muscular-made-by-ferraria.gleamingmetal3.chatgpt.site/';
export const atlasEntries = catalog.entries;
const byId = new Map(atlasEntries.map(entry => [entry.id, entry]));
const byName = new Map();

export function atlasKey(text) {
  return typeof text === 'string' ? text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\bc\//g, ' ').replace(/\b\d+\s*x\s*\d+\b(?:\s+por\s+lado\b)?|\b\d+(?:[,.]\d+)?\s*(?:kgs?|lbs?)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ').split(' ').filter(word => word && !['con', 'de', 'en', 'la', 'el', 'las', 'los'].includes(word)).join(' ') : '';
}

for (const entry of atlasEntries) {
  for (const name of [entry.name, ...entry.aliases]) {
    const key = atlasKey(name);
    if (byName.has(key) && byName.get(key) !== entry) byName.set(key, null);
    else byName.set(key, entry);
  }
}

export function atlasEntry(exercise) {
  if (!exercise) return null;
  if (exercise.atlasId !== undefined) return byId.get(exercise.atlasId) ?? null;
  const key = atlasKey(exercise.name);
  const detail = atlasKey(exercise.description);
  // Evitar una guía contradictoria cuando se descarta explícitamente el equipo o agarre.
  const excluded = /\b(?:sin|no usar|evitar|excepto) (?:usar )?(?:barra|mancuernas?|polea|maquina|smith|multipower|agarre|neutro|supino|guiada|palancas|recta|sumo)\b/;
  if (excluded.test(detail)) return null;
  if (key === 'jalon al pecho' || key === 'jalon pecho') {
    const neutral = /\b(neutro|paralelas)\b/.test(detail);
    const guided = /\b(guiada|palancas)\b/.test(detail);
    if (neutral && guided) return null;
    if (neutral) return byId.get('latNeutral');
    if (guided) return byId.get('pulldown');
    return byId.get('latCable');
  }
  if (['curl biceps', 'curl biceps barra'].includes(key) && /\brecta\b/.test(detail)) return byId.get('curlStraight');
  if (key === 'triceps polea' && /\bbarra\b/.test(detail)) return byId.get('pushBar');
  if (key === 'maquina isquios' && /\bsentad\w*\b/.test(detail)) return byId.get('seatedHam');
  if (key === 'curl biceps' && /\bbarra\b/.test(detail) && !/\b(recta|mancuernas?|polea)\b/.test(detail)) return byId.get('curlEZ');
  if (key === 'remo t acostado') return byId.get('tbar');
  if (key === 'maquina pectoral') {
    if (/\b(empuj\w*|press)\b/.test(detail)) return byId.get('chestPress');
    if (/\b(estirad\w*|extendid\w*|manijas)\b/.test(detail)) return byId.get('flyMachine');
  }
  if (/^dominadas?$/.test(key) && /\bsupin\w*\b/.test(detail)) return byId.get('chinup');
  if (key === 'remo barra' && /\b(neutr\w*|landmine|barra t)\b/.test(detail)) return null;
  if (key === 'peso muerto' && /\b(mixt\w*|hexagonal|rumano)\b/.test(detail)) return null;
  if (key === 'peso muerto' && /\bsumo\b/.test(detail)) return byId.get('sumoDeadlift');
  if (['pecho plano', 'pecho inclinado', 'press banca', 'press militar'].includes(key) &&
      /\b(smith|multipower|maquina)\b/.test(detail)) return null;
  if (['pecho plano', 'press banca'].includes(key) && /\bmancuernas?\b/.test(detail)) return byId.get('benchDB');
  if (key === 'press militar' && /\bmancuernas?\b/.test(detail)) return byId.get(/\bsentad\w*\b/.test(detail) ? 'dbPress' : 'standingDB');
  if (key === 'pecho inclinado' && /\bbarra\b/.test(detail)) return byId.get('inclineBar');
  if (key === 'remo barra' && /\bsupin\w*\b/.test(detail)) return byId.get('rowSup');
  if (key === 'peso muerto' && /\bsupin\w*\b/.test(detail)) return byId.get('deadliftSup');
  const entry = byName.get(key);
  if (!entry || (entry.id === 'dips' && /^(triceps|enfasis triceps|foco triceps|torso vertical|pecho|pectoral|torso inclinado)$/.test(detail))) return null;
  return entry;
}

export function atlasUrl(exercise) {
  const entry = atlasEntry(exercise);
  return entry && /^[a-zA-Z0-9]+$/.test(entry.id) ? origin + '#ejercicio/id/' + entry.id : null;
}

export function atlasLabels(entry, role) {
  return entry[role].map(id => {
    const portion = entry.portions[id];
    return catalog.muscles[id] + (portion ? ' (' + portion.label.toLowerCase() + ')' : '');
  });
}

const areas = {
  354: 'adductors', 360: 'forearms', 365: 'abductors', 391: 'lowerBack',
  413: 'transversus', 547: 'adductors', 573: 'forearms', 579: 'adductors',
  592: 'adductors', 609: 'tensorFasciae', 611: 'teresMinor',
  366: 'hipFlexors', 367: 'lowerBack', 371: 'obliques', 372: 'lowerBack', 389: 'hipFlexors',
  394: 'midBack', 395: 'midBack', 411: 'supraspinatus', 412: 'tibialisPosterior',
  414: 'quads', 432: 'chest', 438: 'shoulders', 440: 'traps', 457: 'gastrocnemius',
  458: 'triceps', 537: 'biceps', 538: 'hamstrings', 548: 'adductors', 549: 'anconeus',
  550: 'brachialis', 551: 'brachioradialis', 553: 'coracobrachialis', 567: 'obliques',
  568: 'peroneals', 569: 'peroneals', 577: 'glutes', 578: 'gluteusMedius', 581: 'infraspinatus',
  582: 'lats', 595: 'abs', 596: 'quads', 599: 'hamstrings', 600: 'hamstrings', 601: 'serratus',
  602: 'soleus', 610: 'teresMajor', 614: 'quads', 615: 'quads',
};
const deltoid = { 443: 'frontDelt', 438: 'sideDelt', 625: 'rearDelt' };
export function atlasGroups(entry) {
  function area(id) {
    const keys = entry.portions[id]?.keys;
    if (id === 438 && keys) return keys.map(k => deltoid[k]);
    if (id === 432 && keys?.includes(444)) return 'upperChest';
    if (id === 440 && [...entry.primary, ...entry.secondary].includes(394)) return 'midBack';
    if (id === 458 && ['pullover', 'pulloverDB', 'straightPulldown'].includes(entry.id)) return 'longTriceps';
    return areas[id];
  }
  return { primary: entry.primary.flatMap(area), secondary: entry.secondary.flatMap(area) };
}