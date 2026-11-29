# Orca українською — мовний пакет-плагін

**Автор: Олег Оліяр ([@olegoliyar-cmd](https://github.com/olegoliyar-cmd)).** Ліцензія MIT.

Повний переклад інтерфейсу [Orca](https://github.com/stablyai/orca) українською. Пакет оновлюється сам після кожного релізу Orca: версія пакета = версія Orca, під яку він перекладений (див. `orca-plugin.json`). Терміни тримає словник [`GLOSSARY.md`](GLOSSARY.md).

## Встановити

```sh
orca plugin install https://github.com/olegoliyar-cmd/orca-ukrainian
```

або склонувати репо і `orca plugin install .` у його теці. Потім Orca → Settings → Appearance → Language → More languages… → **українська**.

## English

Ukrainian (uk) UI language pack for Orca, data-only plugin (runs no code). Updated automatically after every Orca release (pack version = Orca version); terminology is fixed in [`GLOSSARY.md`](GLOSSARY.md) and enforced by `bin/validate.mjs`. Contributions: see [`CONTRIBUTING.md`](CONTRIBUTING.md).
Author: Oleh Oliyar. Install: `orca plugin install https://github.com/olegoliyar-cmd/orca-ukrainian`.

## Автоматичне оновлення

Щоночі сервер перевіряє останній реліз Orca. Якщо вийшла нова версія, `bin/nightly.sh` розпаковує з Linux-збірки лише файли з рядками,
перекладає тільки нові й змінені рядки за словником, проганяє `bin/validate.mjs` і викладає коміт з тегом `v<версія Orca>`.
Каталог Orca підхоплює новий тег сам, а встановлений пакет оновлюється командою `orca plugin update olegoliyar-cmd.oliyar-uk`.
Тег версії ніколи не переставляється. Велике оновлення (понад 6 000 рядків) і повторна помилка перевірки чекають людини.

## Як це влаштовано

Пакет «Українська» для Orca: переклад усіх рядків інтерфейсу (Orca 1.4.278 — 21 785 ключів, покриття за формулою Orca 100 %) і скрипти, що
дотягують нові рядки після кожного оновлення Orca. Плагін типу `data`: лише переклад, коду не запускає, схвалення не потребує.

## Звідки рядки

- **Англійський каталог Orca** — `app.asar/out/main/chunks/en-*.js` (у 1.4.278 `en-CcnXf_tz.js`, лежить розпакованим в `app.asar.unpacked`),
  його `default`-обʼєкт: 1 114 рядків, з них 978 не захищені. **За ним Orca рахує покриття пакета** (`main/index.js` → `require("./chunks/en-*.js")`)
  і не дає вибрати пакет з покриттям нижче 80 % («Incomplete»). Дослівна копія — `source/en.snapshot.json`.
- **Рядки рендерера** — ключі `app.asar.unpacked/out/renderer/assets/ru-*.json` (21 253), англійська до них — з `i18n-*.js` і з викликів `t(ключ, "English")`.
- Ключі пакета = обидва набори (+ форми `_few/_many` для множини з англійського каталогу). Деталі — `docs/RESEARCH.md`.

## Увімкнути (один раз)

Orca → Settings (⌘,) → Appearance → Language → More languages… → **українська**. Мова має змінитися одразу (Orca перемикає мову на льоту); якщо ні — перезапустіть Orca.
Пункт «System» сюди не веде: він обирає лише з 11 вбудованих мов Orca, тож українську треба вибрати явно.

## Після оновлення Orca

```sh
cd orca-ukrainian
node bin/update.mjs --dry   # що нового чи зміненого в рядках Orca
node bin/update.mjs         # перекласти лише нове/змінене → перевірити → оновити знімок і версію → перевстановити
```

`update.mjs` порівнює рядки встановленої Orca (ru-каталог + англійський каталог) зі знімком `source/strings.snapshot.json`,
перекладає тільки нові й змінені ключі, прибирає зниклі, запускає `validate.mjs` (з покриттям), оновлює обидва знімки,
ставить у `orca-plugin.json` версію Orca і робить `orca plugin install .`. Запускайте з тієї ж теки, з якої ставили пакет: Orca запамʼятовує її як джерело.
Обірвався переклад — запустіть ще раз, продовжить з місця. Після цього закомітьте `uk.json`, `source/`, `orca-plugin.json`.

## Файли

| Файл | Що це |
| --- | --- |
| `orca-plugin.json` | маніфест: `execution: data`, `languagePacks: [{locale: "uk", path: "uk.json", displayName: "Українська"}]` |
| `uk.json` | переклад, вкладені ключі як у каталогах Orca, множина `_one/_few/_many/_other` |
| `glossary.json` | словник термінів і правила стилю, які перекладач бере в кожен шматок |
| `source/en.snapshot.json` | англійський каталог Orca дослівно (`app.asar/out/main/chunks/en-*.js`), з яким вона рахує покриття |
| `source/strings.snapshot.json` | відбиток усіх ключів пакета з їхньою англійською (база для `update.mjs`) |
| `bin/translate.mjs` | переклад через `claude -p` (модель sonnet), шматки по 300 ключів, ≤3 паралельно, прогрес у `.work/` |
| `bin/validate.mjs` | перевірка: кожен ключ, плейсхолдери, множина, порожні, російські літери, правила рядка Orca, **покриття за формулою Orca** (кодом самої Orca; мета ≥ 95 %, Orca вимагає ≥ 80 %); 0 порушень = вихід 0 |
| `bin/update.mjs` | оновлення після нової версії Orca (див. вище) |
| `bin/sample.mjs` | `docs/SAMPLE.md` — 60 випадкових рядків en → uk для перевірки якості очима (`--new` — лише з англійського каталогу) |
| `docs/coverage-check.txt` | живий знімок діалогу More languages після встановлення пакета |
| `docs/RESEARCH.md` | звідки Orca бере рядки і як працює вибір мови |

## Перевірка

```sh
node bin/validate.mjs && orca plugin validate . --json && orca plugin list --json | grep -i uk
```

Виправити окремий рядок: правите `uk.json` руками → `node bin/validate.mjs` → `orca plugin install . --json`.
Переперекласти окремі ключі: покладіть їх масивом у файл і `node bin/translate.mjs --keys <файл>`.
