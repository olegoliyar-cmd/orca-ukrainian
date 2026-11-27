# Вибірка якості: 60 випадкових рядків en → uk

Orca 1.4.278, 21785 ключів. Лише рядки, додані з англійського каталогу Orca (app.asar/out/main/chunks/en-CcnXf_tz.js), яких нема в ru-каталозі. Вибірка детермінована (seed 1835), без рядків, що лишились англійською (бренди, команди).
Перевибрати: `node bin/sample.mjs --seed <число> --new`.

| # | Ключ | English | Українська |
| --- | --- | --- | --- |
| 1 | `snooze.inHours_many` | In {{count}} hours | Через {{count}} годин |
| 2 | `snooze.tomorrow` | Tomorrow | Завтра |
| 3 | `dependency-updates.example1` | 1 advisory: http-client 6.19 has a high-severity fix in 6.21. | 1 попередження безпеки: для http-client 6.19 є виправлення вразливості високого рівня у 6.21. |
| 4 | `deploy-watch.firstChat` | Gives you an automation address for your deploy tool to call, then summarizes each deploy from the pull requests it shipped. | Дає адресу автоматизації, яку має викликати ваш інструмент розгортання, а потім підсумовує кожне розгортання за pull request, що увійшли до нього. |
| 5 | `paste.unsupported` | Orca can’t add this server as written: it uses SSE, its own OAuth client, or a value read from the environment. | Orca не може додати цей сервер у такому вигляді: він використовує SSE, власний клієнт OAuth або значення, зчитане із середовища. |
| 6 | `errors.wslCodexHomeUnavailable` | WSL Codex home unavailable for {{distro}} | Домашній каталог Codex у WSL недоступний для {{distro}} |
| 7 | `errors.cliExitedBeforeStatus` | CLI exited before status was available | CLI завершив роботу, перш ніж статус став доступним |
| 8 | `pr-merged.action` | Check it | Перевірити його |
| 9 | `errors.ptyUsageTimeout` | PTY timeout — /usage panel did not render | Минув час очікування PTY — панель /usage не відобразилася |
| 10 | `release-notes.example1` | Draft for 1.5: 4 new, 9 fixed, 2 changed. | Чернетка для 1.5: нового — 4, виправленого — 9, зміненого — 2. |
| 11 | `templates.paletteLine` | Bot template | Шаблон бота |
| 12 | `templates.needsSetup` | Needs setup | Потрібне налаштування |
| 13 | `monthly-list.when` | 1st of each month at 9 AM | 1-го числа щомісяця о 9:00 |
| 14 | `release-notes.reports` | Here, when you ask | Тут, на ваш запит |
| 15 | `memoryHistory.keptMany` | Kept {{count}} lines other chats wrote over | Збережено рядки, поверх яких записали інші чати: {{count}} |
| 16 | `errors.claudeUsageUnavailable` | Claude usage is unavailable right now. | Дані про використання Claude зараз недоступні. |
| 17 | `support.example1` | 3 new questions in #help since 11 AM. Oldest: SSH remote keeps disconnecting, 2 hours. | 3 нові запитання в #help з 11:00. Найдавніше: віддалене SSH-з’єднання постійно розривається, 2 години. |
| 18 | `chat.youChanged` | You changed {{items}} | Ви змінили {{items}} |
| 19 | `meeting-prep.example1` | Mobile sync at 11: ORC-902 needs a decision; #4130 is waiting on you. | Синхронізація щодо мобільного застосунку об 11:00: ORC-902 потребує рішення; #4130 чекає на вас. |
| 20 | `delete.groupRoom` | A group room's chat can't be deleted | Чат групової кімнати не можна видалити |
| 21 | `check-failed.action` | Say whether it’s flaky or real | Визначити, нестабільність це чи справжній збій |
| 22 | `dialog.importKittyConfig` | Import Kitty Config | Імпортувати конфігурацію Kitty |
| 23 | `errors.couldNotParseUsageAnyWorkspace` | Could not parse usage data from any available workspace | Не вдалося розібрати дані про використання з жодного доступного робочого простору |
| 24 | `memoryHistory.aChat` | A chat | Чат |
| 25 | `templates.close` | Close | Закрити |
| 26 | `firstScreen.toolsMany` | {{count}} MCP servers: {{names}} | MCP-серверів: {{count}}: {{names}} |
| 27 | `memoryHistory.forgotMany` | Forgot {{count}} lines | Забуто рядків: {{count}} |
| 28 | `issue-triage.example2` | #2214 has no version or steps. Ask for them? | У #2214 немає версії та кроків. Попросити їх? |
| 29 | `templates.noMatchLine` | Start a blank bot and tell it what it’s for in its first chat. | Створіть порожнього бота й поясніть йому в першому чаті, для чого він. |
| 30 | `bug-investigation.example2` | Cause: the paste end marker goes out before the final chunk. Start a fix? | Причина: маркер кінця вставлення надсилається перед останнім фрагментом. Почати виправлення? |
| 31 | `errors.opencodeNoAuthCookie` | No auth cookie found — paste the full Cookie header from opencode.ai DevTools | Cookie автентифікації не знайдено — вставте повний заголовок Cookie з DevTools на opencode.ai |
| 32 | `errors.rpcProcessExited` | RPC process exited unexpectedly | Процес RPC неочікувано завершився |
| 33 | `oncall-handoff.watches` | Your alert channel and incident issues | Ваш канал оповіщень і задачі щодо інцидентів |
| 34 | `errors.kimiCredentialsMissingToken` | Kimi credentials file is missing an access token | У файлі облікових даних Kimi немає токена доступу |
| 35 | `lines.bug-reproduction` | Write down the exact steps that show the bug before looking for its cause. | Записати точні кроки, які відтворюють помилку, перш ніж шукати її причину. |
| 36 | `status.needsYou` | Needs you | Чекає на вас |
| 37 | `errors.minimaxUsageFetchFailed` | MiniMax usage fetch failed ({{status}}) | Не вдалося отримати дані про використання MiniMax ({{status}}) |
| 38 | `chats.needsYouCount` | {{count}} needs you | Чекають на вас: {{count}} |
| 39 | `errors.claudeWaitingCredentialRotate` | Claude usage refresh is waiting for the live Claude terminal to rotate its credentials. | Оновлення даних про використання Claude чекає, доки активний термінал Claude змінить свої облікові дані. |
| 40 | `errors.grokUsageFailedHttp` | Grok usage request failed (HTTP {{status}}) | Помилка запиту даних про використання Grok (HTTP {{status}}) |
| 41 | `chats.moreMatches_other` | {{count}} more matches. Search for more of a name to narrow it. | Ще {{count}} збігу. Введіть більшу частину назви, щоб звузити пошук. |
| 42 | `firstScreen.linearMore` | Linear: {{count}}+ open issues assigned to you | Linear: відкритих задач, призначених вам: {{count}}+ |
| 43 | `memoryHistory.tidied` | Tidied {{count}} lines | Упорядковано рядків: {{count}} |
| 44 | `chat.anotherAgent` | Another agent | Інший агент |
| 45 | `release.firstChat` | Keeps a short readiness list: failing checks, pull requests waiting for review, open blockers. | Веде короткий список готовності: невдалі перевірки, pull request, що чекають на рецензію, відкриті блокери. |
| 46 | `templates.stateNotConnected` | Not connected | Не підключено |
| 47 | `pr-review.does` | Reviews each one and lists risky changes and missing tests, with file and line. | Рецензує кожен і перелічує ризиковані зміни та відсутні тести із зазначенням файлу й рядка. |
| 48 | `review-requested.action` | Review it and post here | Рецензувати його й опублікувати тут |
| 49 | `memoryHistory.added` | Added: {{fact}} | Додано: {{fact}} |
| 50 | `chat.canceled` | Canceled {{items}} | Скасовано: {{items}} |
| 51 | `dialog.pickAppIcon` | Choose app icon | Виберіть значок програми |
| 52 | `issue-opened.trigger` | When an issue is opened | Коли відкривають задачу |
| 53 | `menu.minimize` | Minimize | Згорнути |
| 54 | `unreviewed-work.does` | Lists workspaces whose agent finished with changes nobody reviewed or opened a pull request for. | Показує робочі простори, де агент завершив роботу, але зміни ніхто не переглянув і не відкрив для них pull request. |
| 55 | `bug-intake.example1` | Drafted: “Terminal freezes after sleep on macOS 27”, steps from the thread. | Чернетка: «Термінал зависає після сну на macOS 27», кроки взято з треду. |
| 56 | `incident-notes.watches` | The incident channel you pick, and its threads | Вибраний вами канал інциденту та його треди |
| 57 | `bug-intake.watches` | The Slack channel where bugs are reported | Канал Slack, де повідомляють про помилки |
| 58 | `weekly-check.when` | Mondays at 9 AM | Щопонеділка о 9:00 |
| 59 | `errors.noCredentials` | No credentials | Немає облікових даних |
| 60 | `lines.dependency-upgrade` | Upgrade one group at a time, read the changelog, run the tests, one pull request each. | Оновлювати по одній групі за раз, читати журнал змін, запускати тести, на кожну групу — окремий pull request. |
