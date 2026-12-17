import { atlasEntry, atlasGroups, atlasLabels } from './atlas';
import aliases from '../data/exerciseAliases.json';
import exerciseMuscles from '../data/exerciseMuscles.json';

export const MUSCLES = Object.freeze({
  chest: 'Pecho', back: 'Espalda', shoulders: 'Hombros', biceps: 'Bíceps',
  triceps: 'Tríceps', forearms: 'Antebrazos', traps: 'Trapecios', neck: 'Cuello',
  abs: 'Abdominales', lowerBack: 'Lumbares', glutes: 'Glúteos', quads: 'Cuádriceps',
  hamstrings: 'Isquios', calves: 'Gemelos', adductors: 'Aductores', abductors: 'Abductores',
  upperChest: 'Pectoral clavicular', sternalChest: 'Pectoral esternocostal',
  frontDelt: 'Deltoides anterior', sideDelt: 'Deltoides lateral', rearDelt: 'Deltoides posterior',
  lats: 'Dorsal ancho', midBack: 'Romboides y trapecio medio',
  brachialis: 'Braquial', brachioradialis: 'Braquiorradial',
  longTriceps: 'Tríceps (cabeza larga)',
  hipFlexors: 'Flexores de cadera', obliques: 'Oblicuos',
  gastrocnemius: 'Gastrocnemio (gemelos)', soleus: 'Sóleo',
  transversus: 'Transverso del abdomen', tensorFasciae: 'Tensor de la fascia lata', teresMinor: 'Redondo menor',
  supraspinatus: 'Supraespinoso', infraspinatus: 'Infraespinoso', teresMajor: 'Redondo mayor',
  coracobrachialis: 'Coracobraquial', anconeus: 'Ancóneo', serratus: 'Serrato anterior',
  gluteusMedius: 'Glúteo medio', peroneals: 'Peroneos', tibialisPosterior: 'Tibial posterior',
});

export const REGION = Object.freeze({
  upperChest: 'chest', sternalChest: 'chest', lats: 'back', midBack: 'back',
  frontDelt: 'shoulders', sideDelt: 'shoulders', rearDelt: 'shoulders',
  brachioradialis: 'forearms', gastrocnemius: 'calves', soleus: 'calves',
  transversus: 'abs', teresMinor: 'shoulders', tensorFasciae: 'abductors',
  longTriceps: 'triceps', gluteusMedius: 'glutes',
  infraspinatus: 'shoulders', supraspinatus: 'shoulders', teresMajor: 'back',
});

function normalize(name) {
  if (typeof name !== 'string') return '';
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\bc\//g, ' ').replace(/\b(\d+)[.,]\d+\s*(kg|kgs|lb|lbs)\b/g, '$1$2')
    .replace(/[^a-z0-9]+/g, ' ').trim()
    .split(' ').filter(word => !['de', 'con', 'en', 'el', 'la', 'las', 'los', 'a', 'del', 'para'].includes(word)).join(' ');
}

const catalog = new Map();
function register(names, primary, secondary = []) {
  for (const name of names) catalog.set(normalize(name), { primary, secondary });
}

for (const [name, primary, secondary] of exerciseMuscles) register([name], primary, secondary);

for (const { names, primary, secondary } of aliases) register(names, primary, secondary);

const byWords = new Map();
const wordsKey = key => key.split(' ').sort().join(' ');
for (const [key, groups] of catalog) {
  if (!key.includes(' ')) continue;
  const words = wordsKey(key);
  const previous = byWords.get(words);
  if (previous === undefined) byWords.set(words, groups);
  else if (previous && (previous.primary.join() !== groups.primary.join()
    || previous.secondary.join() !== groups.secondary.join())) byWords.set(words, null);
}

function matchName(key) {
  return catalog.get(key) ?? byWords.get(wordsKey(key));
}

const annotations = [
  /\b(?:\d+ ?x ?\d+|\d+ ?(?:kg|kgs|lbs|lb)|al fallo|drop set|dropset)\b/g,
  /\b(?:15|30|45|60|75|90)(?: grados?)?\b/g,
];

const modifiers = [
  /\bagarre (?:neutro|prono|supino|abierto|cerrado|estrecho|amplio|ancho|v|triangulo|paralelo|invertido|pronado|supinado)\b/g,
  /\b(?:una?|1|dos|2) (?:solo |sola )?(?:brazos?|manos?|piernas?|pies?)\b/g,
  /\b(?:por lado|pie|parad[oa]s?|sentad[oa]s?|acostad[oa]s?|tumbad[oa]s?|arrodillad[oa]s?)\b/g,
  /\b(?:unilateral(?:es)?|bilateral(?:es)?|alternad[oa]s?|alternos?|lastrad[oa]s?|asistid[oa]s?|lastre|pausa|controlad[oa]s?|pesad[oa]s?)\b/g,
  /\b(?:explosiv[oa]s?|neutr[oa]s?|supin[oa]s?|pron[oa]s?|abiert[oa]s?|cerrad[oa]s?|izquierd[oa]|derech[oa]|izq|der)\b/g,
  /\b(?:single arm|single leg|one arm|seated|standing|weighted|assisted|alternating|wide grip|neutral grip)\b/g,
  /\b(?:invertid[oa]s?|pronad[oa]s?|supinad[oa]s?|pronacion|supinacion|simultane[oa]s?)\b/g,
];
const equipment = [
  /\b(?:barra(?: z| w| ez| recta| olimpica| corta| larga| v)?|mancuernas?|manc|mancs|mancu|mancue|smith|multipower|multifuerza)\b/g,
  /\b(?:maquina|maq|guiad[oa]|hammer strength|technogym|life fitness|poleas?(?: altas?| bajas?| medias?)?|cables?|soga|cuerda|triangulo)\b/g,
  /\b(?:bandas?(?: elasticas?)?|discos?|pesa rusa|kettlebells?|dumbbells?|barbell|machine|db|bb|kb|peso corporal|peso libre|trx)\b/g,
];

function strip(key, patterns) {
  return patterns.reduce((text, pattern) => text.replace(pattern, ' '), key).replace(/\s+/g, ' ').trim();
}

function lookup(key) {
  const exact = matchName(key);
  if (exact) return exact;
  const movement = strip(key, annotations);
  const specific = matchName(movement) ?? matchName(strip(movement, equipment));
  if (specific) return specific;
  const variation = strip(movement, [/\b(?:lastrad[oa]s?|asistid[oa]s?|lastre|unilateral|discos?|pausa|alternad[oa]s?)\b/g]);
  const variant = matchName(variation) ?? matchName(strip(variation, equipment));
  if (variant) return variant;
  const base = strip(movement, modifiers);
  return matchName(base) ?? matchName(strip(base, equipment));
}

const synonyms = new Map(Object.entries({
  sentadila: 'sentadilla', sentadillas: 'sentadilla', sentandilla: 'sentadilla',
  sentadillla: 'sentadilla', sentadilllas: 'sentadilla', sentadilas: 'sentadilla',
  pres: 'press', prees: 'press', preess: 'press', presss: 'press', pectorales: 'pecho',
  mancuena: 'mancuerna', mancuernas: 'mancuerna', mancuern: 'mancuerna', mancueras: 'mancuerna',
  cuadricpes: 'cuadriceps', cuadricep: 'cuadriceps', cuadris: 'cuadriceps', isquiotibial: 'isquios',
  isquio: 'isquios', femorales: 'femoral', bicep: 'biceps', tricep: 'triceps',
  pushups: 'flexiones', triseps: 'triceps', biseps: 'biceps', gluteo: 'gluteos',
  bulgaras: 'bulgara', aperturas: 'apertura', extensiones: 'extension', jalones: 'jalon',
  dominada: 'dominadas', gemelo: 'gemelos', trapecio: 'trapecios', hombro: 'hombros',
  ez: 'z', dorsal: 'dorsales', hamstrings: 'isquios',
  jalonera: 'dorsalera', jalonesal: 'jalon al', pulloveres: 'pullover',
  femorall: 'femoral', remos: 'remo', mancuernitas: 'mancuerna',
  elevac: 'elevaciones', ext: 'extension', cuad: 'cuadriceps', cuadr: 'cuadriceps',
  cuadricps: 'cuadriceps', hisquios: 'isquios', isquiosurales: 'isquios',
  maqu: 'maquina', estocada: 'estocadas', zancada: 'zancadas', fondo: 'fondos',
  tirones: 'tiron', latpull: 'pulldown', pulldowns: 'pulldown',
}));

function detect(name, description) {
  const key = normalize(name);
  if (!key) return undefined;
  const detail = normalize(description);
  if (/^(fondos?( paralelas)?|dips)$/.test(key)) {
    if (/^(triceps|enfasis triceps|foco triceps|torso vertical)$/.test(detail)) return matchName('fondos triceps');
    if (/^(pecho|pectoral|torso inclinado)$/.test(detail)) return matchName('fondos pecho');
  }
  if (/^(maquina pectoral|pectoral maquina|pecho maquina|maquina pecho)$/.test(key)) {
    if (/\b(empuj\w*|press)\b/.test(detail)) return matchName('press pecho');
    if (/\b(junt\w*|aperturas?|mariposa|cruz\w*)\b/.test(detail)) return matchName('apertura');
  }
  if (/^dominadas?$/.test(key) && /\b(supin\w*|palmas hacia mi)\b/.test(detail)) return matchName('dominadas supinas');
  if (/^(gemelos|pantorrillas)( maquina)?$/.test(key) && /\b(sentad[oa]|rodillas flexionadas)\b/.test(detail)) return matchName('gemelos sentado');
  const match = lookup(key);
  if (match) return match;
  const canonical = key.split(' ').map(word => synonyms.get(word) ?? word).join(' ');
  return canonical !== key ? lookup(canonical) : undefined;
}

const validGroups = values => [...new Set(Array.isArray(values) ? values : [])]
  .filter(id => typeof id === 'string' && Object.hasOwn(MUSCLES, id));

export function muscleNote(exercise) {
  if (!exercise || exercise.muscleOverride) return null;
  const linked = atlasEntry(exercise);
  const name = normalize(linked?.name ?? exercise.name);
  if (name === 'dorsalera pendular') return 'Estimación por el nombre. El recorrido de la máquina determina qué otros músculos intervienen.';
  if (/^(gemelos|pantorrillas) maquina$/.test(name)) return 'Con la rodilla flexionada aumenta el énfasis relativo en el sóleo. Con la pierna extendida participa más el gastrocnemio.';
  if (/^(fondos?( paralelas)?|dips)$/.test(name)) return 'El torso más vertical favorece el trabajo de tríceps. Al inclinarte hacia adelante aumenta el énfasis en el pecho.';
  if (/triceps.*(sobre|encima|tras|overhead)|overhead triceps/.test(name)) return 'Trabajan las tres cabezas del tríceps. El brazo elevado coloca la cabeza larga en mayor estiramiento.';
  if (/press frances|rompecraneo|skull ?crusher/.test(name)) return 'La cabeza larga del tríceps se estira más si el brazo se inclina hacia la cabeza.';
  if (/^(triceps polea|triceps soga|triceps cuerda|pushdown)$/.test(name)) return 'La extensión de codo con los brazos junto al torso involucra las tres cabezas del tríceps.';
  if (/pullover.*maquina|maquina pullover|pullover polea/.test(name)) return 'El dorsal mueve el brazo hacia el torso. La cabeza larga del tríceps ayuda en la extensión de hombro.';
  if (/^(remo barra|barbell row|remo inclinado)$/.test(name)) return 'Los extensores lumbares sostienen el tronco inclinado durante el tirón.';
  if (/remo.*(acostado|apoyo|apoyado)|remo t soporte/.test(name)) return 'El apoyo del pecho reduce la exigencia lumbar. El recorrido de los codos cambia el reparto entre dorsal y espalda media.';
  if (/remo.*(mancuerna|unilateral)|serrucho/.test(name)) return 'Se muestra el tirón hacia la cadera con el codo cerca del torso. Con el codo abierto gana protagonismo la espalda media.';
  if (/^(dominadas? supin|chin ?up)/.test(name)) return 'El agarre supino aumenta la participación del bíceps respecto del agarre prono.';
  if (/predicador|scott|preacher/.test(name)) return 'El brazo apoyado limita la ayuda del hombro. El agarre de la barra W puede cambiar la participación del antebrazo.';
  if (/^(abdominales colgado|rodillas al pecho|hanging knee raise)/.test(name)) return 'Los flexores elevan los muslos. Al enrollar la pelvis hacia el pecho aumenta la intervención del abdomen.';
  if (/^(press militar|overhead press|military press)$/.test(name)) return 'En la variante de pie, el abdomen y los glúteos también estabilizan el torso.';
  if (/^(prensa|sentadilla hack|hack squat)$/.test(name)) return 'La profundidad y la posición de los pies modifican cuánto intervienen los glúteos y aductores.';
  return null;
}

export function getMuscles(exercise) {
  const manual = exercise?.muscleOverride;
  const linked = manual == null ? atlasEntry(exercise) : null;
  const source = manual ?? (linked ? atlasGroups(linked) : detect(exercise?.name, exercise?.description));
  const primary = validGroups(source?.primary);
  const secondary = validGroups(source?.secondary).filter(id => !primary.includes(id));
  return { primary, secondary };
}

export function muscleLegend(exercise, groups, role) {
  const linked = !exercise?.muscleOverride && atlasEntry(exercise);
  return linked ? atlasLabels(linked, role) : groups[role].map(id => MUSCLES[id]);
}

export function toggleMuscle(groups, role, id) {
  if (groups[role].includes(id)) {
    return { ...groups, [role]: groups[role].filter(key => key !== id) };
  }
  const other = role === 'primary' ? 'secondary' : 'primary';
  const compatible = key => key !== id && REGION[key] !== id && REGION[id] !== key;
  return {
    [role]: [...groups[role].filter(compatible), id],
    [other]: groups[other].filter(compatible),
  };
}

export function getRoutineMuscles(entries, catalogItems) {
  const byId = new Map(catalogItems.map(item => [item.id, item]));
  const ids = entries.flatMap(entry => {
    const id = entry.exerciseId ?? entry.id;
    const exercise = id == null ? entry : byId.get(id);
    return getMuscles(exercise).primary.map(id => REGION[id] ?? id);
  });
  return [...new Set(ids)];
}