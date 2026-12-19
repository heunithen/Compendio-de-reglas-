import fs from 'node:fs';
import vm from 'node:vm';

const files = {
  general: 'data/rules.json',
  traits: 'data/traits.json',
  spells: 'data/spells.json',
  items: 'data/items.json',
  monsters: 'data/monsters-es.json'
};

const normalize = value => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const catalogs = {};
for (const [key, path] of Object.entries(files)) {
  const data = JSON.parse(fs.readFileSync(path, 'utf8'));
  if (!Array.isArray(data)) throw new Error(path + ': el catálogo no es un array');
  const missingNames = data.filter(item => !String(item.name ?? item.title ?? '').trim()).length;
  if (missingNames) throw new Error(path + ': ' + missingNames + ' registros sin nombre');
  catalogs[key] = data;
  console.log('OK ' + path + ': ' + data.length + ' registros');
}

const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(code => code.trim());
if (!scripts.length) throw new Error('No se encontró JavaScript inline en index.html');
for (let i = 0; i < scripts.length; i++) {
  new vm.Script(scripts[i], { filename: 'index.html:inline-script-' + (i + 1) });
}
console.log('OK sintaxis JavaScript: ' + scripts.length + ' bloque(s)');

const grouped = new Map();
const addTargets = (key, records) => {
  for (const record of records) {
    const name = String(record.name ?? record.title ?? '').trim();
    const normalized = normalize(name);
    if (normalized.length < 4) continue;
    if (!grouped.has(normalized)) grouped.set(normalized, []);
    grouped.get(normalized).push({ key, name });
  }
};
addTargets('general', catalogs.general.filter(x => x.glossary === true && x.category !== 'Objetos'));
addTargets('traits', catalogs.traits);
addTargets('spells', catalogs.spells);
addTargets('items', catalogs.items.filter(x => x.source === 'Manual del jugador'));
addTargets('monsters', catalogs.monsters);
const uniqueTargets = [...grouped.values()].filter(entries => entries.length === 1).length;
const ambiguousTargets = [...grouped.values()].filter(entries => entries.length > 1).length;
const uniqueNames = new Set([...grouped].filter(([key, entries]) => entries.length === 1).map(([key]) => key));
const referencePattern = /(["“])([^"”]{2,100})(["”])|((?:consulta(?: +también)?|véase|ver +también|ver +la +regla) +)([A-ZÁÉÍÓÚÜÑ][^“”"'.;,：:]{1,70})/giu;
let explicitReferences = 0;
for (const records of Object.values(catalogs)) {
  for (const record of records) {
    referencePattern.lastIndex = 0;
    const description = String(record.description ?? '');
    let match;
    while ((match = referencePattern.exec(description))) {
      const target = normalize(match[2] !== undefined ? match[2] : match[5]);
      if (uniqueNames.has(target)) explicitReferences++;
    }
  }
}
if (!explicitReferences) throw new Error('No se detectaron referencias explícitas con destino válido');
console.log('OK referencias explícitas: ' + explicitReferences + ' coincidencias con destino único');
if (!html.includes('function buildReferenceIndex') ||
    !html.includes('function inlineRich') ||
    !html.includes('data-ref-id')) {
  throw new Error('Falta el sistema de referencias internas en index.html');
}
if (!html.includes('INICIO TABLA') || !html.includes('FIN TABLA')) throw new Error('Falta el reconocimiento de marcadores de tablas');
if (!html.includes('Promise.allSettled') || !html.includes('Reintentar carga')) {
  throw new Error('Falta la carga tolerante a fallos parciales o el botón de reintento');
}
console.log('OK referencias: ' + uniqueTargets + ' destinos únicos; ' + ambiguousTargets + ' nombres ambiguos excluidos para evitar enlaces incorrectos');
console.log('Validación terminada.');
