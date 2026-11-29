#!/usr/bin/env node
// Перекладає рядки інтерфейсу Orca українською через `claude -p`.
// Основа сенсу — англійська, російська — підказка (там уже є форми множини _few/_many).
// Шматки по ~300 ключів, не більше 3 викликів моделі одночасно; після кожного шматка прогрес
// пишеться в .work/progress.json, тож після обриву просто запустіть ще раз — продовжить з місця.
//
//   node bin/translate.mjs                      усе, чого ще нема в uk.json
//   node bin/translate.mjs --keys .work/changed.json   примусово перекласти ці ключі (їх дає update.mjs)
//   опції: --chunk 300 --par 3 --model sonnet --limit <N ключів, для проби> --budget <сек>
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { P, PLURAL, buildSource, checkPair, flatten, readJson, unflatten, writeJson } from './lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const CHUNK = Number(arg('chunk', 300));
const PAR = Math.min(3, Number(arg('par', 3))); // межа тікета: не більше 3 паралельно
const MODEL = arg('model', 'sonnet');
const LIMIT = Number(arg('limit', 0));
const BUDGET = Number(arg('budget', 0)) * 1000; // сек: після них нові шматки не стартують (для запуску частинами)
const T0 = Date.now();
const overBudget = () => BUDGET && Date.now() - T0 > BUDGET;
const FORCE = arg('keys') ? readJson(arg('keys'), []) : [];

const src = buildSource();
const uk = flatten(readJson(P.uk, {}));
const progress = readJson(P.progress, {});
for (const k of FORCE) { delete uk[k]; delete progress[k]; }
writeJson(P.progress, progress);

let todo = src.keys.filter((k) => uk[k] === undefined && progress[k] === undefined);
if (LIMIT) todo = todo.slice(0, LIMIT);
const glossary = readJson(P.glossary, {});
console.log(`Orca: ${src.stats.total} ключів; уже є ${src.keys.length - todo.length}; перекласти ${todo.length} (шматок ${CHUNK}, паралельно ${PAR}, модель ${MODEL})`);

const FORMS = {
  one: 'форма one: 1, 21, 31… («файл»)',
  few: 'форма few: 2–4, 22–24… («файли»)',
  many: 'форма many: 0, 5–20, 25–30… («файлів»)',
  other: 'форма other: дробові числа («файлу»)',
};

function prompt(items, note = '') {
  return `Ти перекладаєш інтерфейс програми Orca (десктопний застосунок для роботи з AI-агентами, Git і терміналами) українською.

Правила:
- Основа сенсу — поле "en". Поле "ru" — готовий російський переклад, лише підказка (як зрозуміли контекст і як побудовано форми множини). Не калькуй з російської.
- ${glossary.style?.join('\n- ')}
- Не перекладати назви й бренди: ${glossary.keep?.join(', ')}.
- Терміни (тримай однаково): ${Object.entries(glossary.terms || {}).map(([a, b]) => `${a} → ${b}`).join('; ')}.
- Заборонені слова (замість них — як справа): ${Object.entries(glossary.avoid || {}).map(([a, b]) => `${a}… → ${b}`).join('; ')}.
- Плейсхолдери {{…}}, $t(…), теги <0>…</0>, <1/>, <strong>…</strong>, %s лишити ТОЧНО як в оригіналі (той самий набір, будь-який порядок за змістом). Назви всередині {{ }} не перекладати.
- Ключ із суфіксом _one/_few/_many/_other — форма множини (українські правила: ${Object.values(FORMS).join('; ')}). Узгоджуй слово з числом саме для цієї форми.
- Ніяких літер ы, ъ, э, ё. Переноси рядків \\n і пробіли на краях — як в оригіналі.
- Якщо "en" нема (null) — перекладай з "ru".
- "key" — шлях ключа, підказує, де в інтерфейсі рядок (кнопка, заголовок, підказка).
${note}
Відповідь: ЛИШЕ JSON-обʼєкт {"<id>": "<український текст>", …} для кожного id нижче, без пояснень і без \`\`\`.

${JSON.stringify(items)}`;
}

function callModel(text) {
  return new Promise((resolve, reject) => {
    const p = spawn('claude', ['-p', '--model', MODEL, '--strict-mcp-config', '--setting-sources', '', '--tools', '', '--no-session-persistence'],
      { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    const timer = setTimeout(() => p.kill('SIGTERM'), 20 * 60 * 1000);
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => { clearTimeout(timer); code === 0 ? resolve(out) : reject(new Error(`claude exit ${code}: ${(err || out).slice(0, 300)}`)); });
    p.stdin.end(text);
  });
}

function parse(out) {
  const s = out.indexOf('{'), e = out.lastIndexOf('}');
  if (s < 0 || e < s) throw new Error(`нема JSON у відповіді: ${out.slice(0, 200)}`);
  return JSON.parse(out.slice(s, e + 1));
}

function itemsFor(keys) {
  return keys.map((k, i) => {
    const it = { id: String(i), key: k, en: src.en[k], ru: src.ru[k] };
    const f = k.match(PLURAL)?.[1];
    if (f && FORMS[f]) it.form = FORMS[f];
    return it;
  });
}

let saving = Promise.resolve();
const save = () => (saving = saving.then(() => {
  const tmp = `${P.progress}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(progress));
  fs.renameSync(tmp, P.progress);
}));

async function runChunk(keys, label, note = '') {
  const items = itemsFor(keys);
  const t0 = Date.now();
  let res;
  try { res = parse(await callModel(prompt(items, note))); }
  catch (e) { console.log(`✗ ${label}: ${e.message}`); return keys; }
  const bad = [];
  for (const it of items) {
    const v = res[it.id];
    const errs = checkPair(it.key, src.en[it.key], src.ru[it.key], v);
    if (errs.length) bad.push(it.key); else progress[it.key] = v;
  }
  await save();
  console.log(`✓ ${label}: ${keys.length - bad.length}/${keys.length} за ${Math.round((Date.now() - t0) / 1000)} с; усього готово ${Object.keys(progress).length}`);
  return bad;
}

async function pool(chunks, note) {
  const failed = [];
  let next = 0;
  const worker = async () => {
    while (next < chunks.length) {
      if (overBudget()) return;
      const i = next++;
      failed.push(...(await runChunk(chunks[i], `шматок ${i + 1}/${chunks.length}`, note)));
    }
  };
  await Promise.all(Array.from({ length: Math.min(PAR, chunks.length) }, worker));
  return failed;
}

const split = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

let left = todo.length ? await pool(split(todo, CHUNK)) : [];
for (let round = 1; left.length && round <= 3 && !overBudget(); round++) {
  console.log(`Повтор ${round}: ${left.length} ключів не пройшли перевірку або шматок упав`);
  left = await pool(split(left, Math.max(20, Math.floor(CHUNK / 4))),
    'Увага: попередня спроба для цих рядків мала помилку — пропущений рядок, змінені плейсхолдери/теги, російські літери або заборонене словником слово. Перевір кожен рядок.');
}

// Збираємо uk.json: лише ключі, що є в Orca зараз, у порядку каталогу.
const merged = { ...uk, ...progress };
const done = src.keys.filter((k) => merged[k] !== undefined).length;
writeJson(P.uk, unflatten(merged, src.keys));
const rest = src.keys.length - done;
console.log(`uk.json: ${done}/${src.keys.length} ключів${rest ? `; лишилось ${rest} — запустіть ще раз, продовжить з місця` : ''}${left.length ? `; не пройшли перевірку: ${left.slice(0, 10).join(', ')}` : ''}`);
if (!rest) fs.rmSync(P.progress, { force: true });
process.exit(rest ? 1 : 0);
