// Спільне для translate / validate / update: де лежать рядки Orca, як їх читати і перевіряти.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const P = {
  uk: path.join(ROOT, 'uk.json'),
  glossary: path.join(ROOT, 'glossary.json'),
  snapshot: path.join(ROOT, 'source', 'en.snapshot.json'), // англійський каталог Orca, з яким вона рахує покриття пакета
  strings: path.join(ROOT, 'source', 'strings.snapshot.json'), // відбиток усіх рядків для update.mjs
  work: path.join(ROOT, '.work'),
  progress: path.join(ROOT, '.work', 'progress.json'),
};
export const ORCA_APP = process.env.ORCA_APP || '/Applications/Orca.app';
// ORCA_RES — тека resources напряму (Linux-збірка Orca, розпакована з .deb: <тека>/opt/Orca/resources).
const RES = () => process.env.ORCA_RES || path.join(ORCA_APP, 'Contents/Resources');
const ASSETS = () => path.join(RES(), 'app.asar.unpacked/out/renderer/assets');

// Код Orca, яким вона сама перевіряє мовні пакети (CommonJS у app.asar.unpacked/out/shared):
// покриття, захищені шляхи, правила рядка. Беремо його, а не копію, щоб формула збігалася завжди.
let orcaMods;
export function orcaShared() {
  if (orcaMods) return orcaMods;
  const req = createRequire(path.join(RES(), 'app.asar.unpacked/out/shared/index.js'));
  orcaMods = {
    coverage: req('./plugins/languages/plugin-language-pack-coverage.js'),
    artifact: req('./plugins/artifacts/plugin-language-pack-artifact.js'),
    policy: req('./plugins/languages/plugin-translation-string-policy.js'),
  };
  return orcaMods;
}

// Файл з архіву app.asar: розпакований поруч (app.asar.unpacked) або всередині архіву (формат asar: розмір заголовка, JSON-заголовок, дані).
function readAsarDir(rel) {
  const fd = fs.openSync(path.join(RES(), 'app.asar'), 'r');
  try {
    const b = Buffer.alloc(16); fs.readSync(fd, b, 0, 16, 0);
    const hb = Buffer.alloc(b.readUInt32LE(12)); fs.readSync(fd, hb, 0, hb.length, 16);
    let node = JSON.parse(hb.toString());
    for (const part of rel.split('/')) node = node.files[part];
    const base = 8 + b.readUInt32LE(4);
    return { names: Object.keys(node.files), read: (name) => {
      const e = node.files[name];
      if (e.unpacked) return fs.readFileSync(path.join(RES(), 'app.asar.unpacked', rel, name), 'utf8');
      const buf = Buffer.alloc(e.size); fs.readSync(fd, buf, 0, e.size, base + Number(e.offset)); return buf.toString('utf8');
    } };
  } finally { /* дескриптор потрібен read(); закриє процес */ }
}

// Англійський каталог, з яким Orca рахує покриття пакета: main/index.js → require("./chunks/en-*.js").default.
export const EN_CATALOG_DIR = 'out/main/chunks';
export function loadEnCatalog() {
  const dir = readAsarDir(EN_CATALOG_DIR);
  const file = dir.names.find((n) => /^en-[\w-]+\.js$/.test(n));
  if (!file) throw new Error(`en-*.js не знайдено в app.asar/${EN_CATALOG_DIR}`);
  const mod = { exports: {} };
  new Function('require', 'exports', 'module', dir.read(file))(() => ({}), mod.exports, mod);
  if (!mod.exports.default || typeof mod.exports.default !== 'object') throw new Error(`${file}: нема default-каталогу`);
  return { file: `app.asar/${EN_CATALOG_DIR}/${file}`, catalog: mod.exports.default };
}

// Покриття за формулою Orca: частка англійських шляхів (без захищених і порожніх), що є в пакеті
// після завантаження в «терпимому» режимі (рядки з порушенням правил Orca відкидає й показує англійською).
export function orcaCoverage(ukCatalog, enCatalog) {
  const { coverage, artifact, policy } = orcaShared();
  const english = coverage.translatableCatalogPaths(enCatalog);
  const loaded = artifact.validatePluginLanguagePackCatalog(ukCatalog, 'tolerant', policy.englishSourceLookup(enCatalog));
  if (!loaded.ok) return { percent: 0, error: loaded.error, english: english.size, translated: 0, min: coverage.PLUGIN_LANGUAGE_PACK_MIN_COVERAGE };
  const have = coverage.translatableCatalogPaths(loaded.catalog);
  const lacking = [...english].filter((p) => !have.has(p));
  return { percent: coverage.pluginLanguagePackCoverage(loaded.catalog, english), english: english.size,
    translated: english.size - lacking.length, lacking, min: coverage.PLUGIN_LANGUAGE_PACK_MIN_COVERAGE };
}

export const PLURAL = /_(zero|one|two|few|many|other)$/;

export function flatten(o, p = '', r = {}) {
  for (const k of Object.keys(o)) {
    const kk = p ? `${p}.${k}` : k;
    if (o[k] && typeof o[k] === 'object') flatten(o[k], kk, r); else r[kk] = o[k];
  }
  return r;
}

// Ключі Orca вкладені (a.b.c); розгортаємо в тому ж порядку, що й ru-каталог.
export function unflatten(flat, order) {
  const out = {};
  for (const k of order) {
    if (flat[k] === undefined) continue;
    const parts = k.split('.');
    let o = out;
    for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]] ??= {};
    o[parts.at(-1)] = flat[k];
  }
  return out;
}

export const readJson = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
export const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n'); };

export function orcaVersion() {
  if (process.env.ORCA_VERSION) return process.env.ORCA_VERSION;
  try { const pkg = JSON.parse(readAsarDir('').read('package.json')); if (pkg.version) return pkg.version; } catch { /* нема в архіві */ }
  try { return execFileSync('defaults', ['read', path.join(ORCA_APP, 'Contents/Info.plist'), 'CFBundleShortVersionString']).toString().trim(); }
  catch { return 'unknown'; }
}

// Повний перелік ключів: російський каталог (він перекладений повністю й має форми _few/_many).
export function loadRu() {
  const f = fs.readdirSync(ASSETS()).find((n) => /^ru-.*\.json$/.test(n));
  if (!f) throw new Error('ru-*.json не знайдено в Orca.app');
  return flatten(JSON.parse(fs.readFileSync(path.join(ASSETS(), f), 'utf8')));
}

// Англійська в Orca: (1) вбудований каталог englishResources у i18n-*.js,
// (2) запасний текст у виклику t(`ключ`, `English`) по всіх JS-файлах.
export function loadEnRaw(ruKeys) {
  const dir = ASSETS();
  const files = fs.readdirSync(dir);
  const i18n = fs.readFileSync(path.join(dir, files.find((n) => /^i18n-.*\.js$/.test(n))), 'utf8');
  const name = i18n.match(/englishResources:([A-Za-z_$][\w$]*)/)?.[1];
  if (!name) throw new Error('englishResources не знайдено в i18n-*.js');
  const start = i18n.search(new RegExp(`[,;\\s]${name.replace('$', '\\$')}=\\{`)) + name.length + 2;
  const end = i18n.indexOf('=new URL(`', start);
  const literalEnd = i18n.lastIndexOf(',', end);
  const bundled = flatten(new Function(`return (${i18n.slice(start, literalEnd)})`)());
  const en = { ...bundled };
  const known = (k) => ruKeys.has(k) || ruKeys.has(`${k}_one`) || ruKeys.has(`${k}_other`);
  const re = /[`"']([A-Za-z0-9_.-]+)[`"']\s*,\s*(`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
  for (const f of files) {
    if (!f.endsWith('.js')) continue;
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    let m;
    while ((m = re.exec(t))) {
      if (!known(m[1]) || en[m[1]] !== undefined) continue;
      if (m[2].startsWith('`') && m[2].includes('${')) continue; // не літерал
      try { en[m[1]] = new Function(`return ${m[2]}`)(); } catch { /* не рядок */ }
    }
  }
  return { en, bundledCount: Object.keys(bundled).length };
}

// Ключі пакета = ключі ru-каталогу (рендерер) + шляхи англійського каталогу Orca (за ним рахується покриття;
// захищені Orca не бере з пакета — їх пропускаємо). Для множини з англійського — усі чотири українські форми.
// Для кожного ключа — англійська основа сенсу. Для _few/_many (в англійській їх нема) — _other.
export function buildSource() {
  const ru = loadRu();
  const { catalog: enCatalog, file: enFile } = loadEnCatalog();
  const enCat = flatten(enCatalog);
  const isProtected = orcaShared().artifact.isProtectedPluginTranslationPath;
  const keys = Object.keys(ru);
  const seen = new Set(keys);
  const add = (k) => { if (!seen.has(k)) { seen.add(k); keys.push(k); } };
  for (const k of Object.keys(enCat)) {
    if (isProtected(k) || enCat[k] === '') continue;
    if (PLURAL.test(k)) { const b = k.replace(PLURAL, ''); for (const f of ['one', 'few', 'many', 'other']) add(`${b}_${f}`); }
    else add(k);
  }
  const { en: enRaw, bundledCount } = loadEnRaw(new Set(keys));
  const en = { ...enRaw };
  for (const [k, v] of Object.entries(enCat)) if (typeof v === 'string' && en[k] === undefined) en[k] = v;
  const base = {};
  let direct = 0, plural = 0, ruOnly = 0;
  for (const k of keys) {
    let v = en[k];
    if (typeof v === 'string') direct++;
    else if (PLURAL.test(k)) {
      const b = k.replace(PLURAL, '');
      v = en[`${b}_other`] ?? en[b] ?? en[`${b}_one`];
      if (typeof v === 'string') plural++;
    }
    if (typeof v !== 'string') { v = null; ruOnly++; }
    base[k] = v;
  }
  return { keys, ru, en: base, enCatalog, enFile,
    stats: { total: keys.length, fromRu: Object.keys(ru).length, fromEnCatalog: keys.length - Object.keys(ru).length, bundledCount, direct, pluralFromOther: plural, ruOnly } };
}

// Невидимі для перекладача частини рядка, які мусять лишитися як є.
export function tokens(s) {
  const out = [];
  for (const re of [/\{\{[^}]+\}\}/g, /\$t\([^)]*\)/g, /<\/?[A-Za-z0-9]+\s*\/?>/g, /%[sdif]/g]) out.push(...(String(s).match(re) || []));
  return out.sort();
}

export const RUSSIAN = /[ыъэё]/i;

// Правила рядка самої Orca (керівні символи, новий перенос рядка, довжина ≤ 4× англійської): такий рядок
// Orca при завантаженні відкидає й показує англійською. en — англійський текст цього ключа (для _few/_many — _other).
// Англійську для правил Orca бере лише зі свого каталогу (en-*.js), тож і ми — звідти ж.
let enLookup;
export function orcaPolicyProblem(key, uk) {
  const { policy } = orcaShared();
  enLookup ??= policy.englishSourceLookup(loadEnCatalog().catalog);
  return policy.pluginTranslationStringProblem(key, uk, enLookup);
}

// Словник: заборонені варіанти термінів (glossary.json → avoid: {"погане слово": "як треба"}).
// Шукаємо за початком слова без урахування регістру: «підказк» ловить «підказка», «підказки».
let avoidList;
export function glossaryProblem(uk) {
  avoidList ??= Object.entries(readJson(P.glossary, {}).avoid || {}).map(([bad, good]) => ({ re: new RegExp(`(^|[^\\p{L}])${bad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu'), bad, good }));
  const hit = avoidList.find((a) => a.re.test(String(uk)));
  return hit ? `словник: «${hit.bad}» → ${hit.good}` : null;
}

// Еталон — англійський текст; якщо в ru інший набір (форми множини, ключі без en) — годиться будь-який з двох.
export function checkPair(key, en, ru, uk) {
  const errs = [];
  const src = en ?? ru;
  if (typeof uk !== 'string' || !uk.trim()) { if (String(src ?? '').trim()) errs.push('порожній'); return errs; }
  if (RUSSIAN.test(uk)) errs.push('російські літери');
  const gl = glossaryProblem(uk);
  if (gl) errs.push(gl);
  // Рядок, що дослівно як англійський (шлях до файлу, команда), Orca може відкинути — на екрані те саме.
  const pol = uk === en ? null : orcaPolicyProblem(key, uk);
  if (pol) errs.push(`правило Orca: ${pol}`);
  const b = tokens(uk).join('|');
  const ok = [en, ru].filter((x) => typeof x === 'string').map((x) => tokens(x).join('|'));
  if (!ok.includes(b)) errs.push(`плейсхолдери: ${ok[0] || '∅'} ≠ ${b || '∅'}`);
  return errs;
}
