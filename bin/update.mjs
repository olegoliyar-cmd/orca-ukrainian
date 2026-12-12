#!/usr/bin/env node
// Після оновлення Orca: знаходить нові й змінені рядки (порівняння з source/strings.snapshot.json — відбиток
// усіх ключів пакета: ru-каталог рендерера + англійський каталог Orca, за яким вона рахує покриття),
// перекладає лише їх, видаляє зниклі, перевіряє (з покриттям), оновлює знімки (strings + en.snapshot.json —
// англійський каталог дослівно) і версію пакета, перевстановлює плагін.
//   node bin/update.mjs              усе разом
//   node bin/update.mjs --dry        лише показати, що змінилось
//   node bin/update.mjs --snapshot   лише записати знімок поточної Orca (після повного перекладу)
//   node bin/update.mjs --no-install не перевстановлювати
//   node bin/update.mjs --no-orca    без CLI orca (сервер: Orca не встановлена, рядки з розпакованого .deb через ORCA_RES)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { P, ROOT, buildSource, orcaVersion, readJson, writeJson } from './lib.mjs';

const has = (f) => process.argv.includes(f);
const run = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' }).status;
// Відбиток рядка: англійська; якщо її нема — російська (тоді переклад робився з неї).
const fingerprint = (src) => Object.fromEntries(src.keys.map((k) => [k, src.en[k] ?? `ru:${src.ru[k]}`]));

const src = buildSource();
const ver = orcaVersion();
const writeSnapshot = () => {
  writeJson(P.strings, { orca: ver, enCatalog: src.enFile, keys: src.keys.length, strings: fingerprint(src) });
  writeJson(P.snapshot, src.enCatalog);
};

if (has('--snapshot')) { writeSnapshot(); console.log(`Знімок Orca ${ver}: ${src.keys.length} ключів → ${path.relative(ROOT, P.strings)}; англійський каталог → ${path.relative(ROOT, P.snapshot)}`); process.exit(0); }

const snap = readJson(P.strings, null);
if (!snap) { console.error('Нема source/strings.snapshot.json — спершу повний переклад (bin/translate.mjs) і node bin/update.mjs --snapshot'); process.exit(1); }
const now = fingerprint(src);
const added = src.keys.filter((k) => snap.strings[k] === undefined);
const changed = src.keys.filter((k) => snap.strings[k] !== undefined && snap.strings[k] !== now[k]);
const removed = Object.keys(snap.strings).filter((k) => now[k] === undefined);
console.log(`Orca ${snap.orca} → ${ver}: нових ${added.length}, змінених ${changed.length}, зниклих ${removed.length}`);
for (const k of [...added, ...changed].slice(0, 20)) console.log(`  ${added.includes(k) ? '+' : '~'} ${k}: ${String(now[k]).slice(0, 80)}`);
if (has('--dry')) process.exit(0);

const force = [...added, ...changed];
fs.mkdirSync(P.work, { recursive: true });
const keysFile = path.join(P.work, 'changed.json');
writeJson(keysFile, force);
// translate.mjs продовжує з місця; кількох запусків вистачає навіть на велике оновлення.
let ok = false;
for (let i = 0; i < 5 && !ok; i++) ok = run('node', ['bin/translate.mjs', ...(i === 0 && force.length ? ['--keys', keysFile] : [])]) === 0;
if (!ok) { console.error('Переклад не завершено — запустіть node bin/update.mjs ще раз'); process.exit(1); }
if (run('node', ['bin/validate.mjs']) !== 0) { console.error('Перевірка не пройшла — плагін не оновлено'); process.exit(1); }

writeSnapshot();
fs.rmSync(keysFile, { force: true });
const manifest = readJson(path.join(ROOT, 'orca-plugin.json'));
manifest.version = /^\d+\.\d+\.\d+$/.test(ver) ? ver : manifest.version;
manifest.description = `Увесь інтерфейс Orca українською, кожна кнопка, меню і підказка. Оновлюється сам щодня: виходить нова версія Orca, і того ж дня переклад уже готовий. Зараз: Orca ${ver}, ${src.keys.length.toLocaleString('uk-UA')} ${{ one: 'рядок', few: 'рядки' }[new Intl.PluralRules('uk').select(src.keys.length)] ?? 'рядків'}, покриття 100 %. Лише переклад: без коду й дозволів. Ukrainian UI language pack, auto-updated with every Orca release.`;
writeJson(path.join(ROOT, 'orca-plugin.json'), manifest);
if (!has('--no-orca') && run('orca', ['plugin', 'validate', '.', '--json']) !== 0) process.exit(1);
if (!has('--no-install') && !has('--no-orca')) {
  // install з теки перезаписує вже встановлений пакет (і запамʼятовує цю теку як джерело).
  if (run('orca', ['plugin', 'install', '.', '--json']) !== 0) process.exit(1);
}
console.log(`Готово: пакет «Українська» ${manifest.version}`);
