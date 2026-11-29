#!/usr/bin/env node
// GLOSSARY.md — таблиця термінів з glossary.json для людей (перекладачі, рецензенти). Джерело — glossary.json, цей файл не правити.
import fs from 'node:fs';
import path from 'node:path';
import { P, ROOT, readJson } from './lib.mjs';

const g = readJson(P.glossary, {});
const row = (a, b) => `| ${a} | ${b} |`;
const md = `# Словник перекладу Orca

> Згенеровано з \`glossary.json\` (\`node bin/glossary-md.mjs\`). Правте \`glossary.json\`, не цей файл.
> Перекладач (\`bin/translate.mjs\`) бере словник у кожен запит, а \`bin/validate.mjs\` не пропускає заборонені слова.

## Терміни

| Англійською | Українською |
| --- | --- |
${Object.entries(g.terms || {}).map(([a, b]) => row(a, b)).join('\n')}

## Не перекладати

${(g.keep || []).map((x) => `\`${x}\``).join(', ')}.

## Заборонені слова

Перевірка шукає їх за початком слова. Рядок з таким словом не проходить \`validate.mjs\`.

| Не писати | Писати |
| --- | --- |
${Object.entries(g.avoid || {}).map(([a, b]) => row(`${a}…`, b)).join('\n')}

## Стиль

${(g.style || []).map((s) => `- ${s}`).join('\n')}
`;
fs.writeFileSync(path.join(ROOT, 'GLOSSARY.md'), md);
console.log('GLOSSARY.md оновлено');
