import { atlasEntries, atlasKey, atlasLabels } from './atlas';

const variants = {
  curlEZ: 'Barra Z', ham: 'Máquina · Tumbado', pushdown: 'Polea · Cuerda',
  pulldown: 'Máquina · Manijas altas', rowCable: 'Polea · Agarre en V',
  pec: 'Máquina · Codos flexionados', flyMachine: 'Máquina · Brazos casi extendidos',
  rowBar: 'Barra · Agarre prono', tbar: 'Máquina · Agarre prono',
};
const options = atlasEntries.map(entry => {
  const equipment = variants[entry.id] ?? entry.gear;
  const muscles = atlasLabels(entry, 'primary').join(', ');
  const keywords = atlasKey([entry.name, ...entry.aliases, equipment, muscles].join(' '));
  return { entry, equipment, muscles, keywords };
}).sort((a, b) => a.entry.name.localeCompare(b.entry.name, 'es'));

export function animationOptions(query, selectedId) {
  const terms = atlasKey(query).split(' ');
  const matches = options.filter(item => terms.every(term => item.keywords.includes(term)));
  const index = matches.findIndex(item => item.entry.id === selectedId);
  if (index > 0) matches.unshift(...matches.splice(index, 1));
  return matches;
}

export function animationDescription(entry) {
  const item = options.find(option => option.entry.id === entry.id);
  return item ? item.equipment + ' · ' + item.muscles : '';
}

export function nameForAnimation(name, generatedName, entry) {
  return entry && (!name.trim() || name === generatedName) ? entry.name : name;
}