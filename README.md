<p align="center">
  <img src="docs/logo-mark-dark.png" width="76" alt="Dekport">
</p>

<h1 align="center">Token Usage Dekport</h1>

<p align="center"><b>Знай, когда токены дешевле. Тяжёлое — запускай в скидку.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/DeepSeek_Harness-0.2.x_%7C_0.3.x-1A3C63?style=for-the-badge" alt="DeepSeek Harness 0.2.x | 0.3.x">
  <img src="https://img.shields.io/badge/tests-10_passed-21B24B?style=for-the-badge" alt="10 tests passed">
  <img src="https://img.shields.io/badge/license-proprietary-6B7C8C?style=for-the-badge" alt="Proprietary">
</p>

<p align="center">
  <img src="docs/screenshots/hero.png" alt="Token Usage Dekport — тарифные окна DeepSeek в DeepSeek Harness" width="100%">
</p>

Плагин DeepSeek Harness: виджет **внизу справа** показывает, когда DeepSeek
дешевле, сколько стоят модели DeepSeek и OpenAI и сколько токенов уходит;
предупреждает о тяжёлой задаче в чате (а до первого ответа — над полем ввода) и
по компактной кнопке у отправки откладывает её запуск до дешёвого окна DeepSeek.

## Что внутри

- **Плавающий виджет** (правый нижний угол, поверх всего): статус тарифа
  «скидка −50%» / «пик ×2» с обратным отсчётом, суточная шкала по местному
  времени, ближайшее дешёвое окно, цены `deepseek-flash` и `deepseek-v4-pro`
  за 1M токенов (скидка / пик) в долларах и рублях по курсу ЦБ.
- **Напоминание о тяжёлой задаче** — одна текстовая карточка, без дубля.
  В новой сессии до первого ответа она появляется над полем ввода; после
  первого завершённого хода — в чате под последним ответом. В ней есть оценка:
  контекст + черновик + ожидаемый ответ → токены и стоимость. Кнопок в самой
  карточке нет.
- **Запуск в дешёвое окно** — если задача тяжёлая (порог в настройках) и сейчас
  пик DeepSeek, рядом с кнопкой отправки появляется компактная кнопка
  «в 13:00». Она ставит одноразовое расписание DSH на этот же чат и очищает
  черновик; обычная отправка при этом остаётся обычной кнопкой композера.
- **В чате после хода** — квитанция: токены входа/кэша/выхода и стоимость
  хода (у DeepSeek каждый запрос считается по своему времени: пик или скидка).
  Там же показывается текстовое напоминание о черновике.
- **OpenAI (GPT-6.2 Astra и GPT-6.3 Astra).** В панели появилась вкладка
  OpenAI: Standard-цены short/long, кэш, запись кэша и режимы API. Оценки,
  квитанции и напоминания в GPT-сессиях считаются по прайсу OpenAI. У OpenAI
  нет почасовых скидок, поэтому кнопка «Запустить в 13:00» для GPT-сессий
  скрыта — откладывать запуск ради цены там нечего.
- Настройки (в панели виджета): порог по токенам и долларам, ожидаемый ответ,
  квитанции в чате.

## Скриншоты

<p align="center">
  <img src="docs/screenshots/widget.png" width="356" alt="Панель Token Usage Dekport: вкладка DeepSeek, сейчас пик, дешевле с 13:00">
  <img src="docs/screenshots/widget-offpeak.png" width="356" alt="Панель Token Usage Dekport: вкладка DeepSeek, сейчас дешёвое окно">
</p>
<p align="center"><sub>DeepSeek: пик ×2 с обратным отсчётом и дешёвое окно (−50%).</sub></p>

<p align="center">
  <img src="docs/screenshots/openai.png" width="356" alt="Панель Token Usage Dekport: вкладка OpenAI, Standard-цены GPT-6.2 Astra и GPT-6.3 Astra">
</p>
<p align="center"><sub>OpenAI: вкладка с ценами GPT-6.2 Astra и GPT-6.3 Astra, short/long-контекст, запись кэша и режимы API.</sub></p>

<p align="center">
  <img src="docs/screenshots/app.png" width="100%" alt="Token Usage Dekport в правом нижнем углу интерфейса DeepSeek Harness">
</p>
<p align="center"><sub>Виджет закреплён в правом нижнем углу; панель «Контекст» остаётся на месте.</sub></p>

<p align="center">
  <img src="docs/screenshots/reminder.png" width="860" alt="Напоминание о тяжёлой задаче и квитанция хода в чате">
</p>
<p align="center"><sub>DeepSeek: квитанция хода и текстовое напоминание в чате; компактная кнопка «в 13:00» — у кнопки отправки.</sub></p>

<p align="center">
  <img src="docs/screenshots/openai-chat.png" width="860" alt="GPT-сессия: квитанция и напоминание считаются по OpenAI Standard">
</p>
<p align="center"><sub>OpenAI: та же квитанция и напоминание считаются по Standard-прайсу GPT-6.3 Astra; кнопки «в 13:00» нет — цена не зависит от времени.</sub></p>

Скриншоты собраны из настоящих компонентов плагина в макете интерфейса DSH;
сцены и сборка — в `docs/preview/` (`node docs/preview/build.mjs`).

## Бренд

- `docs/logo-mark.svg` / `docs/logo-mark.png` — знак Dekport для тёмного фона;
- `docs/logo-mark-dark.svg` / `docs/logo-mark-dark.png` — знак на тёмной плашке;
- `icon.svg` / `docs/icon-256.png` — иконка плагина.

## Цены и окна

**DeepSeek.** Снимок официальной страницы
[Models & Pricing](https://api-docs.deepseek.com/quick_start/pricing) на
21.12.2026. Скидка — половина цены пика. Пик — по будням 01:00–04:00 и
06:00–10:00 UTC (по Пекину 09:00–12:00 и 14:00–18:00), кроме праздников
Китая; всё остальное время, выходные и праздники КНР — скидка.

По Москве пик: **04:00–07:00** и **09:00–13:00** по будням; дешевле всего —
будни с 13:00 до 04:00 следующего дня и все выходные. Российские праздники
на тариф DeepSeek не влияют.

**OpenAI.** [Pricing](https://developers.openai.com/api/docs/pricing) на
22.12.2026, модели `gpt-6.2-astra` и `gpt-6.3-astra`, Standard, за 1M токенов:

| Контекст запроса | вход | кэш | запись кэша (30 мин) | выход |
|---|---:|---:|---:|---:|
| до 272K токенов | $8.00 | $0.40 | $10.00 | $40.00 |
| свыше 272K токенов | $16.00 | $0.80 | $20.00 | $60.00 |

- Long-ставки применяются ко всему запросу, если вход (включая кэш и запись
  кэша) превышает 272K токенов. В текущем профиле DSH окно GPT — 272K.
- Запись кэша — 30 минут; 12-часовое хранение стоит вдвое дороже.
- У OpenAI нет почасовых скидок: кнопка «Запустить в 13:00» показывается
  только для DeepSeek-сессий. Для GPT-сессий плагин считает Standard-стоимость
  и показывает, что откладывать запуск ради цены не нужно.
- Batch −50%, фон 2 ч −30%, фон 8 ч −40%, Fast ×2 — отдельные режимы OpenAI
  API; DSH отправляет обычные Standard-запросы. Ultrafast (только GPT-6.2
  Astra) — ×3 до 1 марта 2027 (11:00 МСК), затем ×6.
- Провайдер OpenAI в DSH — маршрут `openai` (конфиг `llm-pi-ai`); цены других
  маршрутов (Azure, OpenRouter и т. п.) не подставляются.

Курс доллара к рублю берётся с cbr.ru (кэш 6 часов); если сеть недоступна,
используется запасной курс из конфига (`usdRub`).

## Установка

Из npm (после публикации):

```bash
dsh plugin --profile web add dsh-token-usage-dekport
```

Без npm:

```bash
# локальная копия
dsh plugin --profile web add file:/path/to/token-usage-dekport
# tarball с GitHub
dsh plugin --profile web add https://raw.githubusercontent.com/rfantomovic-eng/token_usage_dekport/main/dist/dsh-token-usage-dekport-0.2.3.tgz
# git-ссылка
dsh plugin --profile web add https://github.com/rfantomovic-eng/token_usage_dekport
# tarball из dist/
dsh plugin --profile web add ./dist/dsh-token-usage-dekport-0.2.3.tgz
```

После установки обновите страницу (F5): клиентская часть подхватывается при
загрузке GUI. Плагин работает только при наличии сервиса `schedule` (Web-профиль
DSH) — без него остаются виджет и оценка, а кнопка отложенного запуска скрыта.

## API

`/token-usage-dekport/api/*` — только same-origin:

| Метод | Что делает |
|-------|------------|
| `GET /catalog` | цены DeepSeek и OpenAI, окна пика на 14 дней, праздники, курс, пороги |
| `GET /state?sessionId=` | модель, токены и стоимость сессии, давление контекста |
| `GET /turn?sessionId=&turn=` | токены и стоимость одного хода |
| `POST /schedule` | `{sessionId, prompt, at?}` — отложенный запуск (без `at` — на ближайшее дешёвое окно) |

Расписание создаётся штатным сервисом DSH (`ctx.schedule`), без собственных
таймеров и без отправки сообщений в обход интерфейса.

## Ограничения

- Цены считаются для официального DeepSeek API (`deepseek-official`,
  `deepseek`, `deepseek-account`) и официального OpenAI (`openai`); для других
  провайдеров стоимость не показывается.
- Оценка черновика приблизительная: токены ≈ символы / 3.2, контекст
  считается попадающим в кэш. У OpenAI расходы на запись кэша включаются в
  квитанцию, только если провайдер вернул `cacheWriteTokens` в usage.
- OpenAI-тарифы — Standard, срок хранения кэша 30 минут; Batch, фон 2 ч/8 ч,
  Fast и Ultrafast в DSH не используются и показаны только для справки.
- Праздники Китая (2026–2027) зашиты в плагин и обновляются с версией.
- Время суток в виджете — местное время браузера.

## Проверки

```bash
node test/run-all.mjs
```
