#!/usr/bin/env node
// docs/SAMPLE.md: 60 випадкових рядків en → uk для перевірки якості людиною.
//   node bin/sample.mjs [--seed 1833] [--n 60] [--new]   --new: лише ключі англійського каталогу Orca, яких нема в ru
import fs from 'node:fs';
import path from 'node:path';
import { P, ROOT, buildSource, flatten, orcaVersion, readJson } from './lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const SEED = arg('seed', 1833), N = arg('n', 60);
const NEW = process.argv.includes('--new');
const s = buildSource();
const uk = flatten(readJson(P.uk, {}));
let x = SEED;
const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
const pool = (NEW ? s.keys.filter((k) => s.ru[k] === undefined) : s.keys).filter((k) => s.en[k] && /[a-z]{3}/i.test(s.en[k]) && uk[k] !== undefined && uk[k] !== s.en[k]);
const pick = new Set();
while (pick.size < Math.min(N, pool.length)) pick.add(pool[Math.floor(rnd() * pool.length)]);
const esc = (t) => String(t).replace(/\|/g, '\\|').replace(/\n/g, '⏎ ');
let o = `# Вибірка якості: ${pick.size} випадкових рядків en → uk\n\nOrca ${orcaVersion()}, ${s.keys.length} ключів. ${NEW ? `Лише рядки, додані з англійського каталогу Orca (${s.enFile}), яких нема в ru-каталозі. ` : ''}Вибірка детермінована (seed ${SEED}), без рядків, що лишились англійською (бренди, команди).\nПеревибрати: \`node bin/sample.mjs --seed <число>${NEW ? ' --new' : ''}\`.\n\n| # | Ключ | English | Українська |\n| --- | --- | --- | --- |\n`;
[...pick].forEach((k, i) => { o += `| ${i + 1} | \`${k.split('.').slice(-2).join('.')}\` | ${esc(s.en[k])} | ${esc(uk[k])} |\n`; });
fs.writeFileSync(path.join(ROOT, 'docs', 'SAMPLE.md'), o);
console.log(`docs/SAMPLE.md: ${pick.size} рядків`);
