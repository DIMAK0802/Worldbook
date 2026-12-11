# Worldbook — техническая карта и рабочий процесс

Справка для целевого чтения; постоянные правила — в корневом AGENTS.md. Проверено 2026-12-10.

## Архитектура и исходники

- Активное приложение: Tauri 2 + Rust (`Webbook/src-tauri/src/main.rs`: нативные команды/IPC и файловые операции), React 19 + TypeScript 5.9, Vite 8.4.1. Windows WebView2. `Webbook/src.tsx` — приложение/координация экранов, `Webbook/ui/` — компоненты и модели, `Webbook/style.css` — общие стили и темы, `Webbook/public/theme-art/` — иллюстрации. Не редактировать сгенерированный dist.
- UI: Mantine/DesignProvider, Lucide, Floating UI, Radix Dialog, cmdk, Motion; выбор и ссылки — choices.tsx/project-references.tsx; страницы/навигация — page-tabs.tsx/project-navigation.tsx; темы — project-theme.ts/theme-editor.tsx/design-provider.tsx.
- Графы и связи: React Flow 13, flow-model/flow-canvas/graph-gestures/relation-layout/relation-appearance; мир — world-model/world-graph/world-modules; хронология — timeline-model/timeline-workspace; специализированные разделы — specialist-model/specialist-workspace.
- RichEditor — Tiptap 3 + Markdown; PDF — pdf-reader + pdfjs-dist; панели — panel-design/panel-workspace, dnd-kit и React Grid Layout; таблицы — data-table, TanStack Table/Virtual. Шрифты Fontsource поставляются локально.
- Версии/лицензии: Webbook/package.json и package-lock.json, src-tauri/Cargo.toml и Cargo.lock; build генерирует Portable/THIRD_PARTY_NOTICES.txt. Корневой npm-пакет предназначен для Playwright, не для приложения.
- Корневые C# файлы и build.ps1 — прежняя WinForms ветвь; активный build.cmd вызывает build-tauri.ps1. Не путать с основным UI. Portable/Versions/current.txt указывает на установленный проверенный исполняемый файл; постоянный Launcher — Portable/Worldbook.exe.
- Формат проектов .worldbook/XML сохраняется. SQLite — только возможная отдельная миграция с версионированием, резервной копией, проверкой и откатом; не мигрировать данные мимо согласованной задачи.

## Команды (из корня, PowerShell)

| Задача | Команда |
|---|---|
| Типы / локальные тесты | `npm --prefix Webbook run check` / `npm --prefix Webbook test` |
| Быстрый веб-запуск | `npm --prefix Webbook run dev` (loopback) |
| Веб-сборка | `npm --prefix Webbook run build` |
| Реальная браузерная регрессия | После веб-сборки: `node node_modules/@playwright/test/cli.js test -c Webbook/browser-regression/playwright.config.cjs` |
| Целевая регрессия | К предыдущей команде добавить `--project chromium --grep 'имя теста'` (или нужный движок) |
| Нативный выпуск | `.\build.cmd` |
| Storybook | `npm --prefix Webbook run storybook` (127.0.0.1:6006) |
| Storybook типы/сборка | `npm --prefix Webbook run check-storybook`; `npm --prefix Webbook run build-storybook` |
| Storybook автотесты | `npm --prefix Webbook run test-storybook`; добавить `-- --project chromium --grep 'имя'` для цели |

Регрессия Webbook/browser-regression использует production dist, синтетические данные и mock IPC на loopback:48723, Chromium по умолчанию; для целевой кроссбраузерной проверки временно установи `$env:WORLDBOOK_CROSS_BROWSER='1'` (после команды восстанови переменную). Это относится и к Storybook. Корневой tests/example.spec.ts — демонстрация Playwright с внешним playwright.dev, не тест Worldbook; не использовать корневой запуск без явного -c для оценки приложения. Storybook и регрессия закрывают свой сервер автоматически. Для статического Storybook: сначала build-storybook, затем временно `$env:WORLDBOOK_STORYBOOK_STATIC='1'`, выполнить test-storybook, затем удалить именно эту переменную процесса (предыдущую настройку восстановить при необходимости). Статический режим последовательно на одном worker: ранее Firefox падал при параллельном тестировании; каталог открывает отдельный контекст на story.

build.cmd выполняет проверку типов, npm test, Vite build, генерацию лицензий, Cargo release и проверку кандидата перед переключением current.txt. Не повторять эти же стадии вручную перед ним без диагностической причины. Для desktop-smoke запускать изолированную копию с отдельными Projects и WEBVIEW2_USER_DATA_FOLDER; проверить запуск/интерактивность, закрыть. Не тестировать запись в реальных проектах. После каждого изменения приложения обновлять EXE через build.cmd; запускать нативный интерфейс только по условиям AGENTS.md.

## Инструменты

| Средство | Назначение и состояние |
|---|---|
| Playwright CLI 0.1.25 | Быстрый интерактивный QA, snapshot, eval, скриншот. Skill: .agents/skills/playwright-cli/SKILL.md; именованные сессии и close. Проверен на локальном data URL. |
| Playwright MCP | Сложные интерактивные проверки: DOM, консоль, сеть, скриншоты. Проверен на data URL; закрывать свою сессию. |
| Playwright Test 1.65.2 | Регрессия и CI: локальные Chromium, Firefox, WebKit, все запустились и отработали DOM smoke. Не дублировать CLI/MCP-сценарии, если автоматический тест достаточен. |
| Storybook 11.0.3 | Webbook devDependencies, CSF4; 9 компонентов/17 сценариев и docs/a11y, конфигурация .storybook/, stories/, storybook-tests/. Версия проверена. |
| Penpot MCP | Сервер отвечает, но сейчас нет подключённого сеанса. Для крупного дизайна потребуется открытый Penpot MCP Plugin; не препятствует работе с кодом. Перед действиями прочитать overview и нужный API, ограничивать выборку. |
| Context7 MCP | Подключён в проектном `.codex/config.toml` по HTTPS (`https://mcp.context7.com/mcp`), без локального процесса и ключа. `codex mcp get context7` подтверждает включение; MCP initialize, tools/list, resolve-library-id и query-docs проверены 2026-12-10. Запросы Storybook 11.0.3 и Mantine 9.9.0 вернули документацию с первичными ссылками примерно за 0,9–1,0 с каждый. Без ключа лимиты ниже. |
| Локальные инструменты | Node 24.20.0/npm 11.19.0, Rust/Cargo 1.100.1, ripgrep 15.2.0 доступны. MSVC Build Tools найдены через vswhere; Windows SDK нужен для build-tauri.ps1 (предыдущая нативная сборка подтверждена). Git не в PATH и корневого .git нет; .NET SDK не установлен и не нужен для Tauri. Для Windows desktop QA — Computer Use при необходимости; для UI веб — Playwright. |

Есть два каталога навыка Playwright CLI (.agents и .claude); для Codex читать только .agents, второй не трогать (может обслуживать другой клиент). Не устанавливать вторые копии Storybook/Playwright, альтернативные тестовые раннеры или инструменты только ради их наличия. Встроенные средства Codex/PowerShell подходят для файлов и нативных проверок. В пределах задачи не менять глобальные установки.

## Context7: правила применения

- Использовать для незнакомых, сложных и меняющихся API, перед реализацией по новой библиотеке, при миграции или спорной совместимости. Известные локальные решения и простые правки не требуют запроса.
- Сначала взять установленную версию из lock-файла; `resolve-library-id` только если ID неизвестен, затем `query-docs` с точным `version`, языком и одним конкретным вопросом. Проверенные ID: `/storybookjs/storybook`, `/mantinedev/mantine`. Не пересылать исходники приложения, проекты, персональные данные или секреты.
- Индекс не гарантирует точную версию: запрос Storybook 11.0.3 вернул материалы 11.0.2; Mantine 9.9.0 — текущую документацию с явным предупреждением. Сверять исходную ссылку, локальные типы и API, при расхождении читать официальную документацию нужной версии. Не считать отсутствие ошибки доказательством точного соответствия.
- Не ставить параллельно CLI/плагин Context7: удалённый MCP достаточен. После изменения конфигурации уже открытый чат может не увидеть инструменты до нового сеанса Codex. При лимите или недоступности переходить к официальной документации; ключ/OAuth — только если бесплатного анонимного доступа реально не хватает.
- Источники: [Context7 для Codex](https://github.com/upstash/context7/blob/master/docs/clients/codex.mdx), [MCP в Codex](https://developers.openai.com/codex/mcp).

## Оформление карточек досье
- panel-design.tsx: варианты — Архивный индекс (Lora), Реликварий (Cormorant Garamond), Астролябия (Unbounded Variable 5.3.1, OFL-1.1, локально, кириллица). Единый список из 12 стилей в «Оформление проекта → Карточки» с миниатюрами; в «Дизайн карточки» единый список форм для локального переопределения. Задаёт форму, шрифт и наследуемый орнамент, сохраняет остальные настройки и содержимое. PanelDesignPreview разделяет оформление между редактором и Storybook; стили общие с реальными карточками чтения и редактирования.
- Storybook: PanelDesign / Collection и Editor. Браузерные проверки: signature dossier cards.

## Карты мира
- MapWorkspace/map-viewport/map-model: Leaflet 1.9.4 (BSD-2-Clause), CRS.Simple без сетевых тайлов/API. Изображения PNG/JPEG/WebP локально, сжатие до 4096 px; координаты нормализованы относительно изображения. Данные в worldModules.maps (старые проекты без карт совместимы). Метки с иконками, заметки, подписи, зоны из прямоугольников/эллипсов/многоугольников, маршруты, слои, связи с записями и картами, компас/сетка/легенда, линейка с настраиваемой единицей. Сохранение через существующий XML/IPC.
- Storybook Maps (Atlas, Empty); браузерные проверки в browser-regression/maps.spec.cjs, синтетическая карта в stories/fixtures/atlas-map.png. Не использовать реальные пользовательские проекты для записи.

## Карта отношений
- Atlas-карточки используют Cormorant Garamond, фиксированную геометрию 200 × 84, портрет/инициалы, счётчик связей, прямые действия досье и связи. Контекстная панель показывается при выборе карточки. Storybook: RelationAtlas; браузерные сценарии atlas card actions.

## Ограничения Storybook и источники диагностики

- Storybook только в Webbook, статический каталог Webbook/storybook-static отдельно от dist и Portable. Собственный Vite config; CSS должен оставаться на уровне theme-art/ (относительные URL токенов). Использовать style.css/DesignProvider, тёмный default и переключение светлой темы.
- Версии storybook, @storybook/react-vite, addon-docs и addon-a11y согласовывать. Генератор 11.0.3 здесь падал EPERM из-за NFD-нормализации пути с «й» в modern-tar; ручная конфигурация npm без force/legacy-peer-deps работает. Логи исходной диагностики в Storybook-Setup-20261210-081040 (не читать без необходимости).
- Последняя полная проверка интеграции до этой оптимизации: 12/12 dev, 12/12 static, 18/18 browser regression, build.cmd и нативный старт; в static проверена загрузка всех восьми изображений. Веб-тесты не заменяют проверку нативного IPC.
- При проблеме сначала искать локальный символ/версию/лог; затем читать официальную документацию нужного API. Для повторной проверки не нужен полный просмотр архивов. `.ignore` ограничивает стандартный поиск rg без удаления файлов, явно обращайся к исключённым путям при диагностике. Для обычного поиска использовать `rg -n "символ" Webbook/ui Webbook/src.tsx Webbook/style.css` и расширять область по необходимости. Для скрытой конфигурации, например .storybook, указать путь явно или использовать rg --hidden.

### Atlas precision and workflow
- Two-point scale calibration, area and multi-segment distance measurements, draggable vertices, midpoint insertion and vertex removal, undo/redo (30 session snapshots), object search/focus and duplication.
- Searchable built-in icon catalog (59 entries), custom icons, region labels and invisible interactive areas, linked-record previews and collapsible legend.
- Offline map image import supports exported Inkarnate images; no live external synchronization. Existing map records are normalized compatibly.

- Прямоугольники и эллипсы создаются перетаскиванием с живым контуром, Shift ограничивает пропорции до квадрата или окружности; Escape отменяет незавершённую фигуру. Многоугольники и маршруты сохраняют режим вершин с предпросмотром сегмента до курсора.

## Рукописи
- ManuscriptWorkspace: независимые рукописи и упорядоченные главы, создание, переименование, перестановка, подтверждение удаления, скрываемая структура. Вкладки главы и поиск по её тексту встроены в проект.
- WorldData.manuscripts сохраняется в существующем worldModules; старые проекты без поля читаются с пустым списком. RichEditor использует установленный Tiptap 3 + Markdown, в режиме writing отключены встроенные подсказки орфографии и автокоррекция. Новых зависимостей нет.
- Storybook: Manuscripts / Writing, Empty, RichFormatting; browser-regression/manuscripts.spec.cjs проверяет редактор, форматирование, навигацию, сохранение и поиск в обеих темах.
- Режим писателя расширен: официальный Tiptap FindAndReplace и CharacterCount 3.35.2 (MIT, совместимы с текущим стеком), локальный поиск/замена с подсветкой, оглавление по заголовкам, режим чтения, концентрации и печатной машинки. Оформление (гарнитура, размер, интервал, ширина, выравнивание, абзац) сохраняется на уровне рукописи, не меняя Markdown и не нарушая старые проекты.
- Планирование: карточки глав, ручные статусы, цель главы/рукописи, заметки и выделенные фрагменты с локальными комментариями, перестановка перетаскиванием/кнопками, ручная и автоматическая история до 12 контрольных версий на главу. Восстановление сохраняет прежний текст. Комментарии привязаны к цитате, при неоднозначности или изменении цитаты не выбирают произвольное место.
- Поддерживаются локальный UTF-8 TXT/Markdown импорт, компиляция всей рукописи/главы в Markdown, ручные ссылки на записи проекта. Не реализованы облачная совместная работа, автоматическая расстановка тегов, DOCX/EPUB импорт и издательский PDF/EPUB-компилятор. Проверка правописания и автокоррекция остаются отключены.
- В рукописях вид документа по умолчанию A4 (210×297 мм; поля 25,4 мм, пересчёт через CSS 96 px/дюйм) с независимым масштабом 40–200%, 100%, подгонкой ширины и Ctrl+колесо / Ctrl+0. Редактор непрерывный: минимальная высота листа A4, без печатной пагинации длинного текста. Прежняя свободная ширина доступна в настройках. Режим концентрации занимает всю область окна; типографика текста и Markdown от масштабирования не меняются.
- ManuscriptRibbon группирует команды «Главная», «Вставка», «Макет» в собственном стиле Worldbook. Использует официальные Tiptap 3.35.2 TextStyleKit, TextAlign, Highlight, Subscript, Superscript, TableKit, Image (MIT) и небольшое расширение ParagraphLayout. Поддерживаются шрифты/кегль/цвет/подчёркивание, индексы, интервал/отступы, стили, списки, таблицы, локальные изображения, ссылки, символы, ориентация и поля А4, HTML-экспорт главы. Markdown остаётся совместимым текстовым представлением, а WorldData.manuscripts.chapters[].document хранит дерево редактора только при расширенном оформлении; копирование и версии главы сохраняют это дерево. Изменение исходного Markdown явно сбрасывает расширенное оформление, простой просмотр Markdown — нет. Системная проверка правописания не включена.
