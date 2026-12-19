# CS2 SERVER

Независимый русскоязычный community hub для игроков Counter-Strike 2.

## Возможности
- Главная страница и демо-профиль.
- Каталог пользовательских карт: Winter Mirage, Bunnyhop, Random Cheats (последнее — только название пользовательского режима).
- Скин-чейнджер с визуальным предпросмотром в браузере.
- Демо-магазин привилегий: Разбан, Bronze, Gold, Diamond, Admin, Sponsor.
- Два бесплатных кейса с анимацией открытия, открытыми шансами и таймерами 24/48 часов.
- Профиль, сообщения, коллекция, избранное, локальная ссылка на публичный Steam-профиль.
- Оригинальная фоновая мелодия на Web Audio API, включается пользователем.
- Демо-магазин привилегий с покупкой за виртуальные ₽ DEMO.
- Сезонная тема: новогодняя с декабря по февраль; чёрно-белая с марта по ноябрь. Автоматический и ручной режимы.

## Запуск
Откройте \`index.html\` в современном браузере. Сборка не требуется.

## GitHub Pages
Workflow \`.github/workflows/pages.yml\` публикует статические файлы из корня репозитория при каждом push в \`main\`.
Адрес: https://cs2-server-club.github.io/

Если GitHub Pages ещё не включён, откройте **Settings → Pages** и выберите GitHub Actions как источник публикации.

## Ограничения демо
- Steam OpenID пока не подключён; сайт не запрашивает пароль Steam.
- Скин-чейнджер — только веб-предпросмотр. Он не изменяет файлы игры, процесс CS2 или инвентарь Steam.
- Магазин списывает только демонстрационные ₽ DEMO из локального баланса; реальные платежи, пополнение, вывод и передача средств отсутствуют.
- Привязка Steam сохраняет только публичную ссылку на этом устройстве и не подтверждает владение профилем. Для настоящей авторизации требуется серверная проверка Steam OpenID.
- Кейсы бесплатные. Игровые жетоны и косметические предметы не имеют денежной стоимости, не передаются, не продаются и не выводятся.
- Это неофициальный фан-проект, не связанный с Valve.


## Исправления
- Баланс отображается в виртуальных рублях (₽ DEMO), только для покупок внутри демонстрации.
- При переходе на новую версию сбрасываются старые таймеры кейсов; остальной локальный прогресс сохраняется.
- Добавлена более заметная кнопка фоновой музыки в шапке и на главной.
- Исправлена ошибка скрипта, которая останавливала начальную отрисовку приложения.
- Steam OpenID пока недоступен без серверной проверки. Ссылка на профиль не является подтверждением авторизации.


## Visual refresh
- Added original anime-style character artwork for privilege cards.
- Added map-environment screenshots to the map catalogue.
- Skin previews use abstract finish textures only; no weapon photos are included.
- Replaced chance-based case odds with a free, guaranteed cosmetic showcase and a rolling-card reveal animation. Each case's reward is shown in advance; there are no money prizes or paid random openings.
- Reworked click handling through event delegation so navigation, map favorites, shop purchase demos, and case buttons share one reliable handler.
- Bumped browser storage version once to clear previously stuck demo case timers while retaining profile data.


## Вход через Steam (Cloudflare Workers)

Авторизация выполняется через официальный Steam OpenID 2.0. Сайт никогда не запрашивает пароль или Steam Guard. Для работы нужен отдельный Cloudflare Worker.

1. В Cloudflare открой **Workers & Pages → Create → Worker**, назови его, например, `cs2-steam-auth`.
2. Открой редактор Worker, замени стартовый код содержимым файла `cloudflare/steam-auth.js` из этого репозитория и нажми **Deploy**.
3. В **Settings → Variables and Secrets** добавь:
   - `SITE_ORIGIN` = `https://cs2-server-club.github.io`
   - `SESSION_SECRET` = случайная секретная строка минимум 32 символа. Создай её в менеджере паролей; не публикуй в GitHub и не отправляй в чат.
4. Сохрани переменные и повторно нажми **Deploy**. Скопируй адрес Worker вида `https://имя.аккаунт.workers.dev`.
5. В `app.js` укажи этот адрес в константе `STEAM_AUTH_URL` вместо значения-заглушки.

После этого кнопка «Войти через Steam» перенаправляет на Steam, а после успешной проверки возвращает на сайт. SteamID подтверждается сервером; демо-баланс и предметы пока остаются локальными данными браузера и не становятся общей учётной записью.
