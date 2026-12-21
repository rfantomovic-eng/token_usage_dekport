<p align="center">
  <img src="docs/logo-mark-dark.png" width="76" alt="Dekport">
</p>

<h1 align="center">Token Usage Dekport</h1>

<p align="center"><b>Знай, когда токены дешевле. Тяжёлое — запускай в скидку.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/DeepSeek_Harness-0.2.x_%7C_0.3.x-1A3C63?style=for-the-badge" alt="DeepSeek Harness 0.2.x | 0.3.x">
  <img src="https://img.shields.io/badge/tests-8_passed-21B24B?style=for-the-badge" alt="8 tests passed">
  <img src="https://img.shields.io/badge/license-proprietary-6B7C8C?style=for-the-badge" alt="Proprietary">
</p>

<p align="center">
  <img src="docs/screenshots/hero.png" alt="Token Usage Dekport — тарифные окна DeepSeek в DeepSeek Harness" width="100%">
</p>

Плагин DeepSeek Harness: виджет **внизу справа** показывает, когда DeepSeek
дешевле, сколько стоят модели и сколько токенов уходит; над полем ввода и в
чате предупреждает о тяжёлой задаче и по кнопке откладывает её запуск до
дешёвого окна.

## Что внутри

- **Плавающий виджет** (правый нижний угол, поверх всего): статус тарифа
  «скидка −50%» / «пик ×2» с обратным отсчётом, суточная шкала по местному
  времени, ближайшее дешёвое окно, цены `deepseek-flash` и `deepseek-v4-pro`
  за 1M токенов (скидка / пик) в долларах и рублях по курсу ЦБ.
- **Над полем ввода** — оценка черновика: контекст + черновик + ожидаемый
  ответ → токены и стоимость. Если задача тяжёлая (порог в настройках), а
  сейчас пик — кнопка «Запустить в 13:00» ставит одноразовое расписание DSH
  на этот же чат и очищает черновик; есть «Отправить сейчас».
- **В чате после хода** — квитанция: токены входа/кэша/выхода и стоимость
  хода (каждый запрос считается по своему времени: пик или скидка). Внизу
  чата — напоминание о черновике с той же кнопкой отложенного запуска.
- Настройки (в панели виджета): порог по токенам и долларам, ожидаемый ответ,
  квитанции в чате.

## Скриншоты

<p align="center">
  <img src="docs/screenshots/widget.png" width="356" alt="Панель Token Usage Dekport: сейчас пик, дешевле с 13:00">
  <img src="docs/screenshots/widget-offpeak.png" width="356" alt="Панель Token Usage Dekport: сейчас дешёвое окно">
</p>
<p align="center"><sub>Панель виджета: пик ×2 с обратным отсчётом и дешёвое окно (−50%).</sub></p>

<p align="center">
  <img src="docs/screenshots/app.png" width="100%" alt="Token Usage Dekport в правом нижнем углу интерфейса DeepSeek Harness">
</p>
<p align="center"><sub>Виджет закреплён в правом нижнем углу; панель «Контекст» остаётся на месте.</sub></p>

<p align="center">
  <img src="docs/screenshots/reminder.png" width="860" alt="Напоминание о тяжёлой задаче и квитанция хода в чате">
</p>
<p align="center"><sub>Квитанция хода в чате, напоминание о тяжёлом черновике и кнопка «Запустить в 13:00».</sub></p>

Скриншоты собраны из настоящих компонентов плагина в макете интерфейса DSH;
сцены и сборка — в `docs/preview/` (`node docs/preview/build.mjs`).

## Бренд

- `docs/logo-mark.svg` / `docs/logo-mark.png` — знак Dekport для тёмного фона;
- `docs/logo-mark-dark.svg` / `docs/logo-mark-dark.png` — знак на тёмной плашке;
- `icon.svg` / `docs/icon-256.png` — иконка плагина.

## Цены и окна

Снимок официальной страницы
[Models & Pricing](https://api-docs.deepseek.com/quick_start/pricing) на
21.12.2026. Скидка — половина цены пика. Пик — по будням 01:00–04:00 и
06:00–10:00 UTC (по Пекину 09:00–12:00 и 14:00–18:00), кроме праздников
Китая; всё остальное время, выходные и праздники КНР — скидка.

По Москве пик: **04:00–07:00** и **09:00–13:00** по будням; дешевле всего —
будни с 13:00 до 04:00 следующего дня и все выходные. Российские праздники
на тариф DeepSeek не влияют.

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
dsh plugin --profile web add https://raw.githubusercontent.com/rfantomovic-eng/token_usage_dekport/main/dist/dsh-token-usage-dekport-0.1.0.tgz
# git-ссылка
dsh plugin --profile web add https://github.com/rfantomovic-eng/token_usage_dekport
# tarball из dist/
dsh plugin --profile web add ./dist/dsh-token-usage-dekport-0.1.0.tgz
```

После установки обновите страницу (F5): клиентская часть подхватывается при
загрузке GUI. Плагин работает только при наличии сервиса `schedule` (Web-профиль
DSH) — без него остаются виджет и оценка, а кнопка отложенного запуска скрыта.

## API

`/token-usage-dekport/api/*` — только same-origin:

| Метод | Что делает |
|-------|------------|
| `GET /catalog` | цены, окна пика на 14 дней, праздники, курс, пороги |
| `GET /state?sessionId=` | модель, токены и стоимость сессии, давление контекста |
| `GET /turn?sessionId=&turn=` | токены и стоимость одного хода |
| `POST /schedule` | `{sessionId, prompt, at?}` — отложенный запуск (без `at` — на ближайшее дешёвое окно) |

Расписание создаётся штатным сервисом DSH (`ctx.schedule`), без собственных
таймеров и без отправки сообщений в обход интерфейса.

## Ограничения

- Цены считаются только для официального DeepSeek API (`deepseek-official`,
  `deepseek`, `deepseek-account`); для других провайдеров стоимость не
  показывается.
- Оценка черновика приблизительная: токены ≈ символы / 3.2, контекст
  считается попадающим в кэш (верхняя оценка — без кэша).
- Список праздников Китая зашит в плагин (2026–2027) и обновляется с версией.
- Время суток в виджете — местное время браузера.

## Проверки

```bash
node test/run-all.mjs
```
