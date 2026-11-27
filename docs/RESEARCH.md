# Як Orca 1.4.278 бере рядки інтерфейсу (дослідження, 26.11.2026)

Тека: `/Applications/Orca.app/Contents/Resources/app.asar.unpacked/out/renderer/assets/` (лише читали).

## Каталоги
- **Перекладені мови** — окремі JSON: `ru-*.json`, `de-*.json`, … (11 мов: en, zh, zh-Hant, ko, ja, es, fr, pt, ru, tr, de).
  `ru-*.json` — 21 253 ключі (вкладені обʼєкти, множина i18next `_one/_few/_many/_other`). Він і є повним переліком ключів для `uk.json`.
- **Англійської окремим файлом нема.** `defaultLocale-*.js` — це не мова, а d3-format (формат чисел). Англійська береться з двох місць:
  1. `i18n-*.js`: обʼєкт `englishResources` (у збірці — змінна поруч з `new URL(\`de-….json\`)`) — 2 911 ключів, переважно множина;
  2. запасний текст прямо у виклику перекладу в коді: ``t(`auto.components.skills…replaceMovesFolderOnHost`, `Replacing moves the whole folder…`, {…})``
     по всіх JS-файлах. `bin/lib.mjs` (`loadEnRaw`) збирає обидва.
- Покриття для 21 253 ключів ru: англійська знайдена для 20 036; для 840 форм `_few/_many` (в англійській їх нема) основою
  взято `_other`; 377 ключів не мають англійського тексту в збірці (динамічні ключі) — для них перекладач бере сенс з ru.

## Вибір мови
- Налаштування `uiLanguage` (Settings → General → Language) лежить у профілі Orca (`~/Library/Application Support/orca/profiles/local-default/orca-data.json`).
- `system` зіставляє мови macOS (`uk-UA` перша) лише з 11 вбудованими → англійська. Пакети з плагінів підхоплюються лише явним вибором:
  у списку зʼявляється пункт з `displayName` пакета («Українська»).
- Перемкнути без кліків нема чим: у `orca` CLI команд для налаштувань нема, а правити файл профілю, поки Orca працює, небезпечно (Orca сама його переписує).
- Мовний пакет: плагін `execution: "data"`, `contributes.languagePacks[{locale, path, displayName}]`, без схвалення; межі 2 000 файлів / 50 MiB на плагін — `uk.json` ~2,2 МБ проходить.
- `orca plugin validate` попереджає: «1670 protected strings are ignored» — рядки діалогів безпеки Orca завжди показує своєю мовою; це не помилка.

## Покриття пакета і поріг 80 % (26.11.2026)
- Пакет з плагіна показується в Settings → Appearance → Language → More languages… з відсотком; нижче **80 %** — «Incomplete», вибрати не можна
  (`app.asar.unpacked/out/shared/plugins/languages/plugin-language-pack-coverage.js`, `PLUGIN_LANGUAGE_PACK_MIN_COVERAGE = 80`).
- Відсоток = частка шляхів **англійського каталогу Orca**, що є в пакеті: `floor(|translatable(pack) ∩ english| / |english| · 100)`.
- Цей каталог — не `ru-*.json` і не рендерер: `app.asar/out/main/index.js` робить `require("./chunks/en-*.js").default` (у 1.4.278 —
  `out/main/chunks/en-CcnXf_tz.js`, файл розпакований у `app.asar.unpacked`). 1 114 рядків, з них 136 захищених
  (`isProtectedPluginTranslationPath`: тексти безпеки й `auto.components.settings.plugin*`) → у знаменнику **978**.
  Це переважно рядки головного процесу й ботів (`bots.*`, `auto.lib.rateLimits.*`, `settings.bots.*`, `menu.*`), яких у ru-каталозі нема.
- Пакет з ключами з `ru` покривав 452 з 978 → **46 %**. Тепер ключі пакета = ru + цей каталог (+ форми `_few/_many` для його множини) → **100 %**.
- Перед підрахунком Orca завантажує пакет «терпимо» (`validatePluginLanguagePackCatalog(..., 'tolerant', englishSourceLookup(en))`):
  відкидає захищені шляхи і рядки, що порушують правила (керівні символи, перенос рядка, якого нема в англійському, довжина > max(64, 4× англійського)).
  `validate.mjs` викликає цей самий код Orca (`createRequire` у `app.asar.unpacked/out/shared`), тож його відсоток = відсоток у діалозі.
