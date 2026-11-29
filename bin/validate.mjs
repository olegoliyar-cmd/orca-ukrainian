#!/usr/bin/env node
// Перевірка uk.json проти рядків встановленої Orca: кожен ключ є, плейсхолдери/теги збігаються,
// множина має _one/_few/_many/_other, нема порожніх і російських літер (ы ъ э ё), рядок проходить правила Orca
// (керівні символи, зайвий перенос, довжина), нема заборонених словником слів (glossary.json → avoid), і покриття за формулою Orca — не менше мінімуму.
// Покриття рахує сам код Orca (app.asar.unpacked/out/shared): частка шляхів її англійського каталогу
// (app.asar/out/main/chunks/en-*.js, без захищених), що є в пакеті після завантаження. Orca дає вибрати
// пакет від 80 %; наша мета — від 95 %. Вихід 0 лише при 0 порушень і покритті ≥ мети.
//   node bin/validate.mjs [--json] [--min 95]
import { P, PLURAL, buildSource, checkPair, flatten, orcaCoverage, orcaVersion, readJson } from './lib.mjs';

const TARGET = Number(process.argv[process.argv.indexOf('--min') + 1]) || 95;
const src = buildSource();
const ukTree = readJson(P.uk, {});
const uk = flatten(ukTree);
const v = { missing: [], extra: [], empty: [], russian: [], placeholders: [], glossary: [], orcaRules: [], plural: [], coverage: [] };

for (const k of src.keys) {
  if (uk[k] === undefined) { v.missing.push(k); continue; }
  for (const e of checkPair(k, src.en[k], src.ru[k], uk[k])) {
    if (e === 'порожній') v.empty.push(k);
    else if (e === 'російські літери') v.russian.push(`${k}: ${uk[k]}`);
    else if (e.startsWith('правило Orca')) v.orcaRules.push(`${k}: ${e}`);
    else if (e.startsWith('словник')) v.glossary.push(`${k}: ${uk[k]} (${e})`);
    else v.placeholders.push(`${k}: ${e}`);
  }
}
const known = new Set(src.keys);
for (const k of Object.keys(uk)) if (!known.has(k)) v.extra.push(k);

// Множина: для кожної основи з формами — усі чотири українські форми.
const bases = new Set(src.keys.filter((k) => PLURAL.test(k)).map((k) => k.replace(PLURAL, '')));
for (const b of bases) {
  const lack = ['one', 'few', 'many', 'other'].filter((f) => uk[`${b}_${f}`] === undefined);
  if (lack.length) v.plural.push(`${b}: нема _${lack.join(', _')}`);
}

const cov = orcaCoverage(ukTree, src.enCatalog);
if (cov.error) v.coverage.push(`Orca не завантажує пакет: ${cov.error}`);
else if (cov.percent < TARGET) v.coverage.push(`${cov.percent}% < ${TARGET}% (мінімум Orca ${cov.min}%); бракує: ${cov.lacking.slice(0, 10).join(', ')}`);

const same = src.keys.filter((k) => uk[k] !== undefined && uk[k] === src.en[k] && /[a-z]{3}/i.test(uk[k])).length;
const total = Object.values(v).reduce((a, x) => a + x.length, 0);
const report = {
  orca: orcaVersion(), keys: src.keys.length, enCatalog: src.enFile,
  coverage: { percent: cov.percent, translated: cov.translated, english: cov.english, orcaMin: cov.min, target: TARGET }, translated: src.keys.length - v.missing.length, pluralGroups: bases.size,
  violations: total, ...Object.fromEntries(Object.entries(v).filter(([n]) => n !== 'coverage').map(([n, x]) => [n, x.length])), coverageFail: v.coverage.length, sameAsEnglish: same,
};
if (process.argv.includes('--json')) console.log(JSON.stringify({ ...report, details: v }, null, 2));
else {
  console.log(`Orca ${report.orca}: ключів ${report.keys}, у uk.json ${report.translated}, груп множини ${report.pluralGroups}`);
  console.log(`Покриття за формулою Orca: ${cov.percent}% (${cov.translated} з ${cov.english} рядків англійського каталогу ${src.enFile}; Orca дає вибрати від ${cov.min}%, мета ${TARGET}%)`);
  console.log(`Порушення: ${total} (нема ключа ${v.missing.length} · зайві ${v.extra.length} · порожні ${v.empty.length} · російські літери ${v.russian.length} · плейсхолдери ${v.placeholders.length} · словник ${v.glossary.length} · правила Orca ${v.orcaRules.length} · множина ${v.plural.length} · покриття ${v.coverage.length})`);
  console.log(`Довідково: рядків, що лишились як в англійській (назви, команди, бренди): ${same}`);
  for (const [n, x] of Object.entries(v)) for (const s of x.slice(0, 15)) console.log(`  ✗ ${n}: ${s}`);
}
process.exit(total ? 1 : 0);
