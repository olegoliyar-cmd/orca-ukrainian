# Як допомогти з перекладом

Дякуємо, що хочете покращити українську Orca. Головне правило: **одне поняття — одне слово всюди.**

## Терміни

- Усі терміни — у [`GLOSSARY.md`](GLOSSARY.md). Джерело — `glossary.json`; після правки запустіть `node bin/glossary-md.mjs`.
- Хочете змінити термін (наприклад, «сеанс» → інше слово)? Відкрийте issue з причиною. Термін міняємо одразу в усіх рядках, не в одному.
- Нове заборонене слово додається в `avoid` у `glossary.json`: ключ — погане слово (початок слова), значення — як треба.

## Виправити рядок

1. Знайдіть ключ у `uk.json` і виправте текст.
2. `node bin/validate.mjs` має завершитися з 0 порушень. Він перевіряє плейсхолдери `{{…}}`, теги `<0>…</0>`, форми множини
   `_one/_few/_many/_other`, російські літери, заборонені словником слова і покриття за формулою Orca.
3. Pull request з коротким описом: що було, що стало, чому.

## Нова версія Orca

Нові рядки перекладаються автоматично щоночі (`bin/nightly.sh`), руками це робити не треба.
Якщо бачите англійський рядок в інтерфейсі — найімовірніше, Orca вийшла кілька годин тому; перевірте наступного дня
або відкрийте issue з назвою екрана і текстом рядка.

## English

Terminology lives in `GLOSSARY.md` (generated from `glossary.json`). One concept, one word everywhere; propose term changes in an issue.
Fix a string in `uk.json`, run `node bin/validate.mjs` (must report 0 violations), open a pull request. New Orca strings are translated automatically every night.
