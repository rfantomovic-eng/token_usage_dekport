/**
 * Token Usage Dekport — клиентская часть.
 *
 * 1) Виджет: на десктопе — пилюля в правом нижнем углу, на телефоне —
 *    точка оранж/зелёный в шапке диалога, открывающая панель в правом углу.
 * 2) Тяжёлый черновик: текстовое напоминание в чате и компактная кнопка
 *    «в 13:00» у кнопки отправки.
 * 3) В чате после ответа: квитанция о расходе хода.
 */
window.__ModuleLoader__.load({
  id: 'dsh-token-usage-dekport',
  factory(require) {
    const React = require('react');
    const { useCallback, useEffect, useMemo, useRef, useState } = React;
    const h = React.createElement;

    const NS = 'token-usage-dekport';
    const API = '/token-usage-dekport/api';
    const SETTINGS_KEY = 'dsh-token-usage-dekport.settings';
    const SETTINGS_EVENT = 'dsh-token-usage-dekport:settings';
    const WIDGET_OPEN_KEY = 'dsh-token-usage-dekport.open';
    const WIDGET_TAB_KEY = 'dsh-token-usage-dekport.tab';

    /* ------------------------------------------------------------------ */
    /* Тексты                                                              */
    /* ------------------------------------------------------------------ */

    const RU = {
      title: 'Token Usage Dekport',
      peak: 'пик ×2',
      offPeak: 'скидка −50%',
      peakLong: 'Сейчас пик: цена выше в 2 раза',
      offPeakLong: 'Сейчас дешёвое окно: цена ниже в 2 раза',
      untilSwitch: 'до смены тарифа',
      switchAt: 'сменится в {time}',
      cheapFrom: 'Дешевле с {time}',
      cheapNow: 'Сейчас дешевле всего',
      cheapHint: 'Самое длинное дешёвое окно — будни с 13:00 до 04:00 (МСК), все выходные и праздники КНР.',
      weekdaysPeak: 'Пик по Москве: пн–пт 04:00–07:00 и 09:00–13:00',
      prices: 'Цены за 1M токенов — скидка / пик',
      cache: 'кэш',
      input: 'вход',
      output: 'выход',
      cacheWrite: 'запись',
      standard: 'стандарт',
      openaiApi: 'OpenAI API',
      openaiNoSchedule: 'У OpenAI цены не зависят от времени суток — откладывать запуск ради скидки не нужно.',
      openaiPrices: 'OpenAI · Standard — за 1M токенов',
      openaiShortContext: '≤{threshold}',
      openaiLongContext: '>{threshold}',
      openaiLongHint: 'Длинный контекст — свыше {threshold} токенов в запросе; длинные ставки применяются ко всему запросу.',
      openaiCacheHint: 'Запись кэша — 30 минут; 12-часовое хранение — вдвое дороже.',
      openaiModes: 'Batch −50% · фон 2 ч −30% · фон 8 ч −40% · Fast ×2 — отдельные режимы OpenAI API; DSH отправляет обычные Standard-запросы.',
      openaiUltrafast: 'Ultrafast для {models}: ×{before} до {until} ({zone}), затем ×{after}.',
      openaiStandard: 'OpenAI · стандарт',
      openaiLongMode: 'OpenAI · >{threshold}',
      asOfProvider: 'прайс {provider} на {date}',
      rate: 'Курс ЦБ: 1 $ = {rate} ₽',
      rateFallback: 'запасной курс',
      asOf: 'прайс DeepSeek на {date}',
      settings: 'Настройки',
      warnTokens: 'Порог, токенов',
      warnUsd: 'Порог, $',
      expectedOutput: 'Ожидаемый ответ, токенов',
      receipts: 'Квитанции в чате',
      close: 'Закрыть',
      collapse: 'Свернуть',
      expand: 'Развернуть',
      openWidget: 'Token Usage Dekport — тарифы и время',
      localTime: 'время: {zone}',
      noticeTitle: 'Задача израсходует много токенов',
      noticeLine: '≈ {tokens} токенов: контекст {context} + черновик {draft} + ответ ≈ {output}',
      noticeNow: 'Сейчас: {mode} — ≈ {usd} (≈ {rub})',
      noticeOffPeak: 'В {time} дешевле в 2 раза: ≈ {usd} (≈ {rub}), экономия ≈ {save}',
      noticeBestNow: 'Сейчас дешёвое окно — это лучшая цена',
      scheduleAt: 'Запустить в {time}',
      scheduleChip: 'в {time}',
      scheduledChip: '✓ в {time}',
      scheduleFailed: 'не удалось',
      sendNow: 'Отправить сейчас',
      hide: 'Скрыть',
      scheduled: 'Отложено на {time}: сообщение придёт в этот чат',
      scheduling: 'Планирую…',
      planFailed: 'Не удалось запланировать: {error}',
      receiptTitle: 'Расход хода',
      receiptTurn: 'Ход {turn}',
      receiptTokens: '{tokens} токенов',
      receiptCost: '≈ {usd} (≈ {rub})',
      receiptUnpriced: 'часть запросов — вне прайса',
      receiptPeak: 'пик ×2',
      receiptOffPeak: 'скидка −50%',
      receiptMixed: 'смешанный тариф',
      receiptBreakdown: 'вход {input} · кэш {cache} · выход {output}',
      receiptBreakdownWrite: 'вход {input} · кэш {cache} · запись {write} · выход {output}',
      receiptNext: 'Сейчас пик — следующее дешёвое окно в {time}',
      receiptCheap: 'Сейчас дешёвое окно до {time}',
      draftTitle: 'Черновик в поле ввода',
      errorLoad: 'Не удалось загрузить данные плагина',
      retry: 'Повторить',
      noPrice: 'Модель вне прайса',
      perHour: 'ч',
      perMin: 'мин',
      perSec: 'с',
    };

    const EN = {
      title: 'Token Usage Dekport',
      peak: 'peak ×2',
      offPeak: '50% off',
      peakLong: 'Peak time now: price is 2× higher',
      offPeakLong: 'Off-peak now: price is 2× lower',
      untilSwitch: 'until the tariff changes',
      switchAt: 'changes at {time}',
      cheapFrom: 'Cheaper from {time}',
      cheapNow: 'Cheapest right now',
      cheapHint: 'Longest cheap window — weekdays 13:00–04:00 (Moscow), all weekends and Chinese holidays.',
      weekdaysPeak: 'Peak in Moscow: Mon–Fri 04:00–07:00 and 09:00–13:00',
      prices: 'Prices per 1M tokens — off-peak / peak',
      cache: 'cache',
      input: 'input',
      output: 'output',
      cacheWrite: 'write',
      standard: 'standard',
      openaiApi: 'OpenAI API',
      openaiNoSchedule: 'OpenAI prices do not depend on the time of day — delaying for a discount makes no sense.',
      openaiPrices: 'OpenAI · Standard — per 1M tokens',
      openaiShortContext: '≤{threshold}',
      openaiLongContext: '>{threshold}',
      openaiLongHint: 'Long context — above {threshold} tokens per request; the long rates apply to the whole request.',
      openaiCacheHint: 'Cache write covers 30 minutes; 12-hour retention costs twice as much.',
      openaiModes: 'Batch −50% · background 2h −30% · background 8h −40% · Fast ×2 — separate OpenAI API modes; DSH sends ordinary Standard requests.',
      openaiUltrafast: 'Ultrafast for {models}: ×{before} until {until} ({zone}), then ×{after}.',
      openaiStandard: 'OpenAI · standard',
      openaiLongMode: 'OpenAI · >{threshold}',
      asOfProvider: '{provider} prices as of {date}',
      rate: 'CBR rate: 1 $ = {rate} ₽',
      rateFallback: 'fallback rate',
      asOf: 'DeepSeek prices as of {date}',
      settings: 'Settings',
      warnTokens: 'Threshold, tokens',
      warnUsd: 'Threshold, $',
      expectedOutput: 'Expected answer, tokens',
      receipts: 'Receipts in chat',
      close: 'Close',
      collapse: 'Collapse',
      expand: 'Expand',
      openWidget: 'Token Usage Dekport — prices and time',
      localTime: 'time: {zone}',
      noticeTitle: 'This task will spend many tokens',
      noticeLine: '≈ {tokens} tokens: context {context} + draft {draft} + answer ≈ {output}',
      noticeNow: 'Now: {mode} — ≈ {usd} (≈ {rub})',
      noticeOffPeak: 'At {time} it is 2× cheaper: ≈ {usd} (≈ {rub}), saving ≈ {save}',
      noticeBestNow: 'Off-peak now — this is the best price',
      scheduleAt: 'Run at {time}',
      scheduleChip: 'at {time}',
      scheduledChip: '✓ at {time}',
      scheduleFailed: 'failed',
      sendNow: 'Send now',
      hide: 'Hide',
      scheduled: 'Scheduled for {time}: the message will arrive in this chat',
      scheduling: 'Scheduling…',
      planFailed: 'Could not schedule: {error}',
      receiptTitle: 'Turn spend',
      receiptTurn: 'Turn {turn}',
      receiptTokens: '{tokens} tokens',
      receiptCost: '≈ {usd} (≈ {rub})',
      receiptUnpriced: 'some requests are outside the price list',
      receiptPeak: 'peak ×2',
      receiptOffPeak: '50% off',
      receiptMixed: 'mixed tariff',
      receiptBreakdown: 'input {input} · cache {cache} · output {output}',
      receiptBreakdownWrite: 'input {input} · cache {cache} · write {write} · output {output}',
      receiptNext: 'Peak now — next cheap window at {time}',
      receiptCheap: 'Off-peak now until {time}',
      draftTitle: 'Draft in the composer',
      errorLoad: 'Could not load plugin data',
      retry: 'Retry',
      noPrice: 'Model is outside the price list',
      perHour: 'h',
      perMin: 'min',
      perSec: 's',
    };

    /* ------------------------------------------------------------------ */
    /* Утилиты                                                             */
    /* ------------------------------------------------------------------ */

    function currentLang(services) {
      try {
        const snapshot = services.locale?.getSnapshot?.() ?? services.locale?.getLocale?.();
        const id = snapshot?.active ?? snapshot?.locale ?? snapshot?.current;
        return String(id || 'ru');
      } catch {
        return 'ru';
      }
    }

    function translate(services, key, vars) {
      const lang = currentLang(services);
      const dict = lang.toLowerCase().startsWith('ru') ? RU : EN;
      let text = dict[key];
      if (typeof text !== 'string') text = EN[key] ?? RU[key] ?? key;
      if (vars) {
        text = text.replace(/\{(\w+)\}/g, (match, name) => (vars[name] === undefined ? match : String(vars[name])));
      }
      return text;
    }

    function useTranslate(services) {
      const [revision, setRevision] = useState(0);
      useEffect(() => {
        const locale = services.locale;
        if (!locale || typeof locale.subscribe !== 'function') return undefined;
        return locale.subscribe(() => setRevision((value) => value + 1));
      }, [services.locale]);
      return useCallback((key, vars) => translate(services, key, vars), [services, revision]);
    }

    function safeGet(ctx, key) {
      try {
        return ctx.get ? ctx.get(key) : undefined;
      } catch {
        return undefined;
      }
    }

    function readSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    }

    function writeSettings(patch) {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readSettings(), ...patch }));
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
      } catch {
        // приватный режим — настройки не сохранятся
      }
    }

    function useSettings() {
      const [settings, setSettings] = useState(readSettings);
      useEffect(() => {
        const onChange = () => setSettings(readSettings());
        window.addEventListener(SETTINGS_EVENT, onChange);
        return () => window.removeEventListener(SETTINGS_EVENT, onChange);
      }, []);
      return settings;
    }

    /*
     * Виджет открывается из двух мест: пилюли на десктопе и точки в шапке
     * диалога на мобильном. Держим open/tab в одном модульном сторе.
     */
    const widgetUi = { open: null, tab: null, listeners: new Set() };

    function readWidgetOpen() {
      try {
        return window.localStorage.getItem(WIDGET_OPEN_KEY) === '1';
      } catch {
        return false;
      }
    }

    function readWidgetTab() {
      try {
        const saved = window.localStorage.getItem(WIDGET_TAB_KEY);
        return saved === 'openai' || saved === 'deepseek' ? saved : 'deepseek';
      } catch {
        return 'deepseek';
      }
    }

    function widgetUiSnapshot() {
      if (widgetUi.open === null) widgetUi.open = readWidgetOpen();
      if (widgetUi.tab === null) widgetUi.tab = readWidgetTab();
      return { open: widgetUi.open, tab: widgetUi.tab };
    }

    function notifyWidgetUi() {
      for (const listener of Array.from(widgetUi.listeners)) listener();
    }

    function setWidgetOpen(open) {
      if (widgetUi.open === open) return;
      widgetUi.open = open;
      try {
        window.localStorage.setItem(WIDGET_OPEN_KEY, open ? '1' : '0');
      } catch {
        // не сохранилось — не критично
      }
      notifyWidgetUi();
    }

    function setWidgetTab(tab) {
      if (tab !== 'openai' && tab !== 'deepseek') return;
      if (widgetUi.tab === tab) return;
      widgetUi.tab = tab;
      try {
        window.localStorage.setItem(WIDGET_TAB_KEY, tab);
      } catch {
        // не сохранилось — не критично
      }
      notifyWidgetUi();
    }

    function useWidgetUi() {
      const [snapshot, setSnapshot] = useState(widgetUiSnapshot);
      useEffect(() => {
        const listener = () => {
          const next = widgetUiSnapshot();
          setSnapshot((previous) =>
            previous.open === next.open && previous.tab === next.tab ? previous : next,
          );
        };
        widgetUi.listeners.add(listener);
        listener();
        return () => {
          widgetUi.listeners.delete(listener);
        };
      }, []);
      return snapshot;
    }

    function useNow(interval = 1000) {
      const [now, setNow] = useState(() => Date.now());
      useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), interval);
        return () => clearInterval(id);
      }, [interval]);
      return now;
    }

    function formatTokens(value) {
      const number = Number(value) || 0;
      if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(number >= 10_000_000 ? 0 : 1)}M`;
      if (number >= 1000) return `${(number / 1000).toFixed(number >= 100_000 ? 0 : 1)}k`;
      return String(Math.round(number));
    }

    function formatUsd(value) {
      const number = Number(value) || 0;
      if (number === 0) return '$0';
      if (number < 0.01) return `$${number.toFixed(5)}`;
      if (number < 1) return `$${number.toFixed(4)}`;
      return `$${number.toFixed(2)}`;
    }

    function formatRate(value) {
      return Number(value).toFixed(2).replace(/\.00$/, '');
    }

    function formatUsdTable(value) {
      const number = Number(value) || 0;
      if (number === 0) return '$0';
      if (number >= 0.01) return `$${number.toFixed(2)}`;
      return `$${number.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}`;
    }

    function formatUsdCompact(value) {
      const number = Number(value) || 0;
      if (number === 0) return '$0';
      if (number < 1) {
        return `$${number.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}`;
      }
      return `$${number.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}`;
    }

    function formatRub(value) {
      const number = Number(value) || 0;
      if (number < 1) return `${number.toFixed(2)} ₽`;
      if (number < 100) return `${number.toFixed(1)} ₽`;
      return `${number.toFixed(0)} ₽`;
    }

    function formatDuration(ms) {
      const total = Math.max(0, Math.round(ms / 1000));
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      if (hours > 0) return `${hours} ч ${minutes} мин`;
      if (minutes > 0) return `${minutes} мин`;
      return `${seconds} с`;
    }

    function clockOf(timestamp) {
      try {
        return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp));
      } catch {
        return new Date(timestamp).toTimeString().slice(0, 5);
      }
    }

    function dateOf(timestamp) {
      try {
        return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(timestamp));
      } catch {
        return new Date(timestamp).toISOString().slice(0, 10);
      }
    }

    function dateTimeOf(timestamp) {
      try {
        return new Intl.DateTimeFormat('ru-RU', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(timestamp));
      } catch {
        return `${dateOf(timestamp)} ${clockOf(timestamp)}`;
      }
    }

    function timeZoneName() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      } catch {
        return 'UTC';
      }
    }

    const ZONE_LABELS = {
      'Europe/Kaliningrad': 'Калининград',
      'Europe/Moscow': 'Москва',
      'Europe/Samara': 'Самара',
      'Asia/Yekaterinburg': 'Екатеринбург',
      'Asia/Omsk': 'Омск',
      'Asia/Krasnoyarsk': 'Красноярск',
      'Asia/Irkutsk': 'Иркутск',
      'Asia/Yakutsk': 'Якутск',
      'Asia/Vladivostok': 'Владивосток',
      'Asia/Magadan': 'Магадан',
      'Asia/Kamchatka': 'Петропавловск-Камчатский',
    };

    function timeZoneLabel() {
      const zone = timeZoneName();
      return ZONE_LABELS[zone] || zone;
    }

    function peakAt(ranges, timestamp) {
      for (const range of ranges ?? []) {
        if (timestamp >= range.from && timestamp < range.to) return range;
      }
      return null;
    }

    function nextSwitchOf(ranges, now) {
      const inside = peakAt(ranges, now);
      if (inside) return { at: inside.to, to: 'offPeak' };
      let best = null;
      for (const range of ranges ?? []) {
        if (range.from > now && (!best || range.from < best.at)) best = { at: range.from, to: 'peak' };
      }
      return best;
    }

    function nextOffPeakOf(ranges, now) {
      const inside = peakAt(ranges, now);
      return inside ? inside.to : now;
    }

    function resolveModelInfo(catalog, modelId) {
      const models = catalog?.pricing?.models ?? [];
      const wanted = String(modelId ?? '');
      if (!wanted) return null;
      return (
        models.find((model) => model.id === wanted) ??
        models.find((model) => (model.aliases ?? []).includes(wanted)) ??
        null
      );
    }

    const selectDraft = (state) => state?.draft ?? '';

    function pickModel(catalog, modelId, providerRoute) {
      const model = resolveModelInfo(catalog, modelId);
      if (!model) return null;
      if (providerRoute) {
        const officialRoutes = model.officialRoutes ?? [];
        if (!officialRoutes.includes(providerRoute)) return null;
      }
      return model;
    }

    function defaultModel(catalog) {
      return pickModel(catalog, 'deepseek-flash', 'deepseek-official');
    }

    function chooseModelForNext(catalog, { selection, session, turnState }) {
      const route = selection?.provider ?? session?.provider ?? turnState?.provider ?? null;
      const modelId = selection?.model ?? session?.model ?? turnState?.model ?? null;
      if (modelId) return pickModel(catalog, modelId, route);
      return defaultModel(catalog);
    }

    function estimateFor({ draft, contextTokens, outputTokens, model, isPeakNow }) {
      const chars = [...String(draft ?? '')].length;
      const draftTokens = Math.ceil(chars / 3.2);
      const context = Math.max(0, Math.round(Number(contextTokens) || 0));
      const output = Math.max(0, Math.round(Number(outputTokens) || 0));
      if (!model) return null;
      const base = {
        draftTokens,
        contextTokens: context,
        outputTokens: output,
        totalTokens: context + draftTokens + output,
        provider: model.provider,
        longContext: false,
      };
      if (model.provider === 'deepseek') {
        const peak = model.tariffs?.peak;
        const offPeak = model.tariffs?.offPeak;
        if (!peak || !offPeak) return null;
        const cost = (rates) => (context * rates.cacheRead + draftTokens * rates.input + output * rates.output) / 1_000_000;
        const peakUsd = cost(peak);
        const offPeakUsd = cost(offPeak);
        return {
          ...base,
          tariff: 'peak',
          peakUsd,
          offPeakUsd,
          currentUsd: isPeakNow ? peakUsd : offPeakUsd,
          saveUsd: isPeakNow ? peakUsd - offPeakUsd : 0,
        };
      }
      if (model.provider === 'openai') {
        const threshold = model.longContextThreshold ?? 272000;
        const promptTokens = context + draftTokens;
        const longContext = promptTokens > threshold;
        const tariff = longContext ? 'standard-long' : 'standard-short';
        const rates = model.tariffs?.[tariff];
        if (!rates) return null;
        const usd = (context * rates.cacheRead + draftTokens * rates.input + output * rates.output) / 1_000_000;
        return {
          ...base,
          longContext,
          tariff,
          peakUsd: usd,
          offPeakUsd: usd,
          currentUsd: usd,
          saveUsd: 0,
        };
      }
      return null;
    }

    /* ------------------------------------------------------------------ */
    /* Каталог и данные сессии                                             */
    /* ------------------------------------------------------------------ */

    let catalogMemo = { at: 0, data: null, promise: null };

    function fetchCatalog(force = false) {
      if (!force && catalogMemo.data && Date.now() - catalogMemo.at < 60000) {
        return Promise.resolve(catalogMemo.data);
      }
      if (!catalogMemo.promise) {
        catalogMemo.promise = fetch(`${API}/catalog`, { headers: { accept: 'application/json' } })
          .then(async (response) => {
            const payload = await response.json();
            if (!response.ok || !payload.ok) throw new Error(payload.error || `HTTP ${response.status}`);
            catalogMemo = { at: Date.now(), data: payload, promise: null };
            return payload;
          })
          .catch((error) => {
            catalogMemo.promise = null;
            throw error;
          });
      }
      return catalogMemo.promise;
    }

    function useCatalog() {
      const [state, setState] = useState({ data: catalogMemo.data, error: null });
      useEffect(() => {
        let alive = true;
        const load = (force) =>
          fetchCatalog(force)
            .then((data) => alive && setState({ data, error: null }))
            .catch((error) => alive && setState((previous) => ({ ...previous, error: error.message })));
        load(false);
        const id = setInterval(() => load(true), 60000);
        return () => {
          alive = false;
          clearInterval(id);
        };
      }, []);
      return state;
    }

    function useSessionState(sessionId) {
      const [state, setState] = useState(null);
      useEffect(() => {
        if (!sessionId) return undefined;
        let alive = true;
        const load = () =>
          fetch(`${API}/state?sessionId=${encodeURIComponent(sessionId)}`, { headers: { accept: 'application/json' } })
            .then((response) => response.json())
            .then((payload) => {
              if (alive && payload.ok) setState(payload);
            })
            .catch(() => {});
        load();
        const id = setInterval(load, 20000);
        return () => {
          alive = false;
          clearInterval(id);
        };
      }, [sessionId]);
      return state;
    }

    function useTurnState(sessionId, turnNumber) {
      const [state, setState] = useState(null);
      useEffect(() => {
        if (!sessionId || turnNumber === undefined) return undefined;
        let alive = true;
        fetch(`${API}/turn?sessionId=${encodeURIComponent(sessionId)}&turn=${encodeURIComponent(turnNumber)}`, {
          headers: { accept: 'application/json' },
        })
          .then((response) => response.json())
          .then((payload) => {
            if (alive) setState(payload);
          })
          .catch(() => {});
        return () => {
          alive = false;
        };
      }, [sessionId, turnNumber]);
      return state;
    }

    async function schedulePrompt({ sessionId, prompt, at }) {
      const response = await fetch(`${API}/schedule`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sessionId, prompt, at: new Date(at).toISOString() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) throw new Error(payload.error || `HTTP ${response.status}`);
      return payload;
    }

    function settingsWithDefaults(settings, catalog) {
      const defaults = catalog?.defaults ?? {};
      return {
        warnTokens: Number.isFinite(settings.warnTokens) ? settings.warnTokens : defaults.warnTokens ?? 40000,
        warnUsd: Number.isFinite(settings.warnUsd) ? settings.warnUsd : defaults.warnUsd ?? 0.05,
        expectedOutputTokens: Number.isFinite(settings.expectedOutputTokens)
          ? settings.expectedOutputTokens
          : defaults.expectedOutputTokens ?? 8000,
        receipts: settings.receipts !== false,
      };
    }

    /* ------------------------------------------------------------------ */
    /* Значок                                                              */
    /* ------------------------------------------------------------------ */

    function ClockGlyph({ size = 16 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h(
          'defs',
          null,
          h(
            'linearGradient',
            { id: 'tud-g', x1: '7', y1: '29', x2: '29', y2: '7', gradientUnits: 'userSpaceOnUse' },
            h('stop', { stopColor: '#4C7DF0' }),
            h('stop', { offset: '1', stopColor: '#22A46A' }),
          ),
        ),
        h('circle', { cx: '18', cy: '18', r: '11.5', stroke: 'url(#tud-g)', strokeWidth: '2.6' }),
        h('path', { d: 'M18 18V10.6', stroke: '#F0A93B', strokeWidth: '2.4', strokeLinecap: 'round' }),
        h('path', { d: 'M18 18l5.1 3.2', stroke: 'url(#tud-g)', strokeWidth: '2.4', strokeLinecap: 'round' }),
        h('circle', { cx: '18', cy: '18', r: '2.2', fill: 'url(#tud-g)' }),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Тяжёлый черновик: текст напоминания (действие — у отправки)          */
    /* ------------------------------------------------------------------ */

    function HeavyDraftNotice({ t, variant, draft, model, catalog, settings, contextTokens, now }) {
      const ranges = catalog.peakRanges ?? [];
      const isDeepSeek = model?.provider === 'deepseek';
      const isPeakNow = Boolean(peakAt(ranges, now));
      const nextOffPeak = nextOffPeakOf(ranges, now);
      const estimate = estimateFor({
        draft,
        contextTokens,
        outputTokens: settings.expectedOutputTokens,
        model,
        isPeakNow,
      });
      const [hidden, setHidden] = useState(false);

      useEffect(() => {
        setHidden(false);
      }, [draft]);

      if (!estimate || hidden) return null;
      const rate = catalog.usdRub?.rate ?? 80;
      const threshold = model.longContextThreshold ?? 272000;
      const modeLabel = isDeepSeek
        ? isPeakNow
          ? t('peak')
          : t('offPeak')
        : estimate.longContext
          ? t('openaiLongMode', { threshold: formatTokens(threshold) })
          : t('openaiStandard');
      const modeKey = isDeepSeek ? (isPeakNow ? 'peak' : 'offPeak') : 'standard';

      return h(
        'div',
        { className: 'tud-notice', 'data-variant': variant, 'data-mode': modeKey },
        h(
          'div',
          { className: 'tud-notice-head' },
          h(ClockGlyph, { size: 16 }),
          h('strong', null, t('noticeTitle')),
          h('span', { className: 'tud-mode' }, modeLabel),
          variant === 'dock'
            ? h(
                'button',
                { type: 'button', className: 'tud-x', title: t('hide'), onClick: () => setHidden(true) },
                '×',
              )
            : null,
        ),
        h(
          'div',
          { className: 'tud-notice-line' },
          t('noticeLine', {
            tokens: formatTokens(estimate.totalTokens),
            context: formatTokens(estimate.contextTokens),
            draft: formatTokens(estimate.draftTokens),
            output: formatTokens(estimate.outputTokens),
          }),
        ),
        h(
          'div',
          { className: 'tud-notice-line' },
          t('noticeNow', {
            mode: modeLabel,
            usd: formatUsd(estimate.currentUsd),
            rub: formatRub(estimate.currentUsd * rate),
          }),
        ),
        h(
          'div',
          { className: `tud-notice-line${isDeepSeek ? ' tud-strong' : ''}` },
          isDeepSeek
            ? isPeakNow
              ? t('noticeOffPeak', {
                  time: clockOf(nextOffPeak),
                  usd: formatUsd(estimate.offPeakUsd),
                  rub: formatRub(estimate.offPeakUsd * rate),
                  save: formatUsd(estimate.saveUsd),
                })
              : t('noticeBestNow')
            : t('openaiNoSchedule'),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Компактное действие у кнопки отправки: запуск в дешёвое окно         */
    /* ------------------------------------------------------------------ */

    function ScheduleChip({ services, slotProps }) {
      const t = useTranslate(services);
      const catalogState = useCatalog();
      const settingsRaw = useSettings();
      const props = slotProps ?? {};
      const useInput = props.useInput;
      const useProjection = props.useProjection;
      const inputDraft = typeof useInput === 'function' ? useInput(selectDraft) : undefined;
      const pressure = typeof useProjection === 'function' ? useProjection('contextPressure') : undefined;
      const modelSelection = typeof useProjection === 'function' ? useProjection('modelSelection') : undefined;
      const sessionId = props.sessionId;
      const inputActions = props.inputActions;
      const session = useSessionState(sessionId);
      const now = useNow(5000);
      const [busy, setBusy] = useState(false);
      const [scheduledAt, setScheduledAt] = useState(null);
      const [error, setError] = useState(null);

      useEffect(() => {
        if (!scheduledAt) return undefined;
        const timer = setTimeout(() => setScheduledAt(null), 8000);
        return () => clearTimeout(timer);
      }, [scheduledAt]);
      useEffect(() => {
        if (!error) return undefined;
        const timer = setTimeout(() => setError(null), 8000);
        return () => clearTimeout(timer);
      }, [error]);
      const catalog = catalogState.data;
      const draft = inputDraft ?? props.input?.draft ?? '';

      useEffect(() => {
        setError(null);
      }, [draft]);
      const settings = catalog ? settingsWithDefaults(settingsRaw, catalog) : null;
      const ranges = catalog?.peakRanges ?? [];
      const isPeakNow = Boolean(peakAt(ranges, now));
      const nextOffPeak = nextOffPeakOf(ranges, now);
      const selection = modelSelection?.next ?? modelSelection?.lastUsed ?? null;
      const model = catalog ? chooseModelForNext(catalog, { selection, session, turnState: null }) : null;
      const contextTokens =
        pressure?.projectedTokens ??
        pressure?.pressureTokens ??
        session?.context?.projectedTokens ??
        session?.context?.pressureTokens ??
        0;
      const estimate =
        catalog && draft.trim()
          ? estimateFor({
              draft,
              contextTokens,
              outputTokens: settings.expectedOutputTokens,
              model,
              isPeakNow,
            })
          : null;
      const heavy =
        estimate && (estimate.totalTokens >= settings.warnTokens || estimate.currentUsd >= settings.warnUsd);
      const canSchedule =
        Boolean(heavy) &&
        model?.provider === 'deepseek' &&
        isPeakNow &&
        nextOffPeak > now + 5000 &&
        Boolean(sessionId) &&
        Boolean(inputActions) &&
        draft.trim().length > 0;

      const schedule = async () => {
        if (!inputActions || !sessionId || !catalog) return;
        const clickNow = Date.now();
        if (!peakAt(catalog.peakRanges, clickNow)) return;
        setBusy(true);
        setError(null);
        try {
          const at = nextOffPeakOf(catalog.peakRanges, clickNow);
          const payload = await schedulePrompt({ sessionId, prompt: draft, at });
          const scheduled = Date.parse(payload.scheduledAt ?? '') || at;
          setScheduledAt(scheduled);
          if (typeof inputActions.setDraft === 'function') inputActions.setDraft('');
        } catch (failure) {
          setError(failure.message || String(failure));
        } finally {
          setBusy(false);
        }
      };

      if (busy) {
        return h(
          'button',
          { type: 'button', className: 'tud-schedule-chip', 'data-state': 'busy', disabled: true, title: t('scheduling') },
          h(ClockGlyph, { size: 14 }),
          h('span', null, t('scheduling')),
        );
      }
      if (error) {
        return h(
          'button',
          {
            type: 'button',
            className: 'tud-schedule-chip',
            'data-state': 'error',
            title: t('planFailed', { error }),
            onClick: canSchedule ? schedule : undefined,
          },
          h('span', null, t('scheduleFailed')),
        );
      }
      if (canSchedule) {
        const at = clockOf(nextOffPeak);
        return h(
          'button',
          {
            type: 'button',
            className: 'tud-schedule-chip',
            'data-state': 'schedule',
            title: t('scheduleAt', { time: at }),
            onClick: schedule,
          },
          h(ClockGlyph, { size: 14 }),
          h('span', null, t('scheduleChip', { time: at })),
        );
      }
      if (scheduledAt) {
        const at = clockOf(scheduledAt);
        return h(
          'button',
          {
            type: 'button',
            className: 'tud-schedule-chip',
            'data-state': 'ok',
            disabled: true,
            title: t('scheduled', { time: at }),
          },
          h('span', null, t('scheduledChip', { time: at })),
        );
      }
      return null;
    }

    /* ------------------------------------------------------------------ */
    /* Плавающий виджет                                                    */
    /* ------------------------------------------------------------------ */

    function TokenWidget({ services }) {
      const t = useTranslate(services);
      const catalogState = useCatalog();
      const settings = useSettings();
      const now = useNow(1000);
      const { open, tab } = useWidgetUi();
      const [showSettings, setShowSettings] = useState(false);
      const rootRef = useRef(null);

      const catalog = catalogState.data;
      const models = catalog?.pricing?.models ?? [];
      const providerList = catalog?.pricing?.providers ?? [];
      const providersWithModels = providerList.filter((provider) => models.some((model) => model.provider === provider.id));
      const effectiveTab = providersWithModels.some((provider) => provider.id === tab)
        ? tab
        : providersWithModels[0]?.id ?? tab;
      const activeProvider = providerList.find((provider) => provider.id === effectiveTab) ?? null;
      const isOpenAiTab = effectiveTab === 'openai';
      const ranges = catalog?.peakRanges ?? [];
      const isPeakNow = Boolean(peakAt(ranges, now));
      const boundary = nextSwitchOf(ranges, now);
      const nextOffPeak = nextOffPeakOf(ranges, now);
      const rate = catalog?.usdRub?.rate ?? 80;
      const deepseekModels = models.filter((model) => model.provider === 'deepseek');
      const openaiModels = models.filter((model) => model.provider === 'openai');

      const cells = useMemo(() => {
        const dayStart = new Date();
        dayStart.setHours(0, 0, 0, 0);
        const start = dayStart.getTime();
        const list = [];
        for (let index = 0; index < 48; index += 1) {
          const from = start + index * 30 * 60000;
          const mid = from + 15 * 60000;
          list.push({ from, peak: Boolean(peakAt(ranges, mid)), now: now >= from && now < from + 30 * 60000, past: now >= from + 30 * 60000 });
        }
        return list;
      }, [ranges, now]);

      const groups = [];
      const groupIndex = new Map();
      for (const model of openaiModels) {
        const signature = JSON.stringify([model.tariffs ?? {}, model.longContextThreshold ?? null]);
        let group = groupIndex.get(signature);
        if (!group) {
          group = {
            tariffs: model.tariffs ?? {},
            threshold: model.longContextThreshold ?? 272000,
            models: [],
          };
          groupIndex.set(signature, group);
          groups.push(group);
        }
        group.models.push(model);
      }
      const ultraModels = openaiModels.filter((model) => model.modes?.ultrafast);
      const ultraMode = ultraModels[0]?.modes?.ultrafast ?? null;

      const pillProvider = activeProvider?.title ?? (isOpenAiTab ? 'OpenAI' : 'DeepSeek');
      const pillMode = !catalog ? 'loading' : isOpenAiTab ? 'standard' : isPeakNow ? 'peak' : 'offPeak';
      const pillLabel = !catalog ? '…' : isOpenAiTab ? t('standard') : isPeakNow ? t('peak') : t('offPeak');
      const pillTime = catalog && !isOpenAiTab && boundary ? formatDuration(boundary.at - now) : null;

      const pill = h(
        'button',
        {
          type: 'button',
          className: 'tud-pill',
          'data-mode': pillMode,
          title: t('openWidget'),
          'aria-expanded': open,
          onClick: () => setWidgetOpen(!open),
        },
        h('span', { className: 'tud-dot', 'aria-hidden': true }),
        h(ClockGlyph, { size: 15 }),
        h('span', { className: 'tud-pill-provider' }, pillProvider),
        h('span', { className: 'tud-pill-label' }, pillLabel),
        pillTime ? h('span', { className: 'tud-pill-time' }, pillTime) : null,
      );

      const tabs =
        providersWithModels.length > 1
          ? h(
              'div',
              { className: 'tud-tabs', role: 'tablist', 'aria-label': t('title') },
              providersWithModels.map((provider) =>
                h(
                  'button',
                  {
                    key: provider.id,
                    type: 'button',
                    role: 'tab',
                    className: 'tud-tab',
                    'aria-selected': provider.id === effectiveTab,
                    'data-active': provider.id === effectiveTab ? '1' : '0',
                    onClick: () => setWidgetTab(provider.id),
                  },
                  provider.title,
                ),
              ),
            )
          : null;

      const settingsForm = showSettings
        ? h(
            'div',
            { className: 'tud-settings' },
            h(
              'label',
              null,
              h('span', null, t('warnTokens')),
              h('input', {
                type: 'number',
                value: settings.warnTokens ?? catalog?.defaults?.warnTokens ?? 40000,
                min: 1,
                onChange: (event) => writeSettings({ warnTokens: Math.max(1, Number(event.target.value) || 1) }),
              }),
            ),
            h(
              'label',
              null,
              h('span', null, t('warnUsd')),
              h('input', {
                type: 'number',
                step: '0.001',
                value: settings.warnUsd ?? catalog?.defaults?.warnUsd ?? 0.05,
                min: 0.0001,
                onChange: (event) => writeSettings({ warnUsd: Math.max(0.0001, Number(event.target.value) || 0.0001) }),
              }),
            ),
            h(
              'label',
              null,
              h('span', null, t('expectedOutput')),
              h('input', {
                type: 'number',
                value: settings.expectedOutputTokens ?? catalog?.defaults?.expectedOutputTokens ?? 8000,
                min: 100,
                onChange: (event) => writeSettings({ expectedOutputTokens: Math.max(100, Number(event.target.value) || 100) }),
              }),
            ),
            h(
              'label',
              { className: 'tud-check' },
              h('input', {
                type: 'checkbox',
                checked: settings.receipts !== false,
                onChange: (event) => writeSettings({ receipts: event.target.checked }),
              }),
              h('span', null, t('receipts')),
            ),
          )
        : null;

      const deepseekContent = h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'tud-status', 'data-mode': isPeakNow ? 'peak' : 'offPeak' },
          h('span', { className: 'tud-badge' }, isPeakNow ? t('peak') : t('offPeak')),
          h(
            'span',
            { className: 'tud-status-text' },
            isPeakNow ? t('peakLong') : t('offPeakLong'),
            boundary ? ` · ${t('untilSwitch')}: ${formatDuration(boundary.at - now)} (${t('switchAt', { time: clockOf(boundary.at) })})` : '',
          ),
        ),
        h(
          'div',
          { className: 'tud-strip', 'aria-hidden': true },
          cells.map((cell, index) =>
            h('span', {
              key: index,
              className: 'tud-cell',
              'data-peak': cell.peak ? '1' : '0',
              'data-now': cell.now ? '1' : '0',
              'data-past': cell.past ? '1' : '0',
            }),
          ),
        ),
        h(
          'div',
          { className: 'tud-hours', 'aria-hidden': true },
          ['00', '06', '12', '18', '24'].map((label) => h('span', { key: label }, label)),
        ),
        h(
          'div',
          { className: 'tud-next' },
          isPeakNow ? h('div', null, t('cheapFrom', { time: clockOf(nextOffPeak) })) : h('div', null, t('cheapNow')),
          boundary
            ? h(
                'div',
                { className: 'tud-muted' },
                isPeakNow
                  ? `${t('untilSwitch')}: ${formatDuration(boundary.at - now)}`
                  : `${t('switchAt', { time: clockOf(boundary.at) })} · ${formatDuration(boundary.at - now)}`,
              )
            : null,
          h('div', { className: 'tud-hint' }, t('cheapHint')),
          h('div', { className: 'tud-hint tud-hint-soft' }, t('weekdaysPeak')),
        ),
        h(
          'div',
          { className: 'tud-prices' },
          h('div', { className: 'tud-section-title' }, t('prices')),
          h(
            'table',
            { className: 'tud-table' },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                h('th', null, ''),
                h('th', null, t('cache')),
                h('th', null, t('input')),
                h('th', null, t('output')),
              ),
            ),
            h(
              'tbody',
              null,
              deepseekModels.map((model) => {
                const peak = model.tariffs?.peak ?? {};
                const offPeak = model.tariffs?.offPeak ?? {};
                return h(
                  'tr',
                  { key: model.id },
                  h('td', { className: 'tud-model' }, model.title),
                  ['cacheRead', 'input', 'output'].map((key) =>
                    h(
                      'td',
                      { key },
                      h('span', { className: 'tud-usd' }, `${formatUsdCompact(offPeak[key])} / ${formatUsdCompact(peak[key])}`),
                      h('span', { className: 'tud-rub' }, `${formatRub(offPeak[key] * rate)} / ${formatRub(peak[key] * rate)}`),
                    ),
                  ),
                );
              }),
            ),
          ),
        ),
      );

      const openaiContent = h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'tud-status', 'data-mode': 'standard' },
          h('span', { className: 'tud-badge' }, t('openaiApi')),
          h('span', { className: 'tud-status-text' }, t('openaiNoSchedule')),
        ),
        h(
          'div',
          { className: 'tud-prices' },
          h('div', { className: 'tud-section-title' }, t('openaiPrices')),
          groups.map((group, index) => {
            const shortContext = group.tariffs['standard-short'] ?? {};
            const longContext = group.tariffs['standard-long'] ?? {};
            const threshold = formatTokens(group.threshold);
            const rows = [
              { key: 'cacheRead', label: t('cache') },
              { key: 'input', label: t('input') },
              { key: 'cacheWrite', label: t('cacheWrite') },
              { key: 'output', label: t('output') },
            ];
            return h(
              'div',
              { key: index, className: 'tud-oa-group' },
              h('div', { className: 'tud-oa-models' }, group.models.map((model) => model.title).join(' · ')),
              h(
                'table',
                { className: 'tud-table' },
                h(
                  'thead',
                  null,
                  h(
                    'tr',
                    null,
                    h('th', null, ''),
                    h('th', null, t('openaiShortContext', { threshold })),
                    h('th', null, t('openaiLongContext', { threshold })),
                  ),
                ),
                h(
                  'tbody',
                  null,
                  rows.map((row) =>
                    h(
                      'tr',
                      { key: row.key },
                      h('td', { className: 'tud-model' }, row.label),
                      [shortContext, longContext].map((rates, column) =>
                        h(
                          'td',
                          { key: column },
                          h('span', { className: 'tud-usd' }, formatUsdTable(rates[row.key] ?? 0)),
                          h('span', { className: 'tud-rub' }, formatRub((rates[row.key] ?? 0) * rate)),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            );
          }),
          h('div', { className: 'tud-hint' }, t('openaiLongHint', { threshold: formatTokens(groups[0]?.threshold ?? 272000) })),
          h('div', { className: 'tud-hint' }, t('openaiCacheHint')),
          h('div', { className: 'tud-hint tud-hint-soft' }, t('openaiModes')),
          ultraMode
            ? h(
                'div',
                { className: 'tud-hint tud-hint-soft' },
                t('openaiUltrafast', {
                  models: ultraModels.map((model) => model.title).join(' · '),
                  before: ultraMode.multiplier,
                  after: ultraMode.afterMultiplier ?? ultraMode.multiplier,
                  until: ultraMode.promoChangesAt ? dateTimeOf(Date.parse(ultraMode.promoChangesAt)) : '',
                  zone: timeZoneLabel(),
                }),
              )
            : null,
        ),
      );

      const panel = open
        ? h(
            'div',
            { className: 'tud-panel', role: 'dialog', 'aria-label': t('title') },
            h(
              'header',
              { className: 'tud-head' },
              h(ClockGlyph, { size: 20 }),
              h(
                'div',
                { className: 'tud-head-text' },
                h('strong', null, t('title')),
                h('span', null, isOpenAiTab ? t('openaiApi') : t('localTime', { zone: timeZoneLabel() })),
              ),
              h(
                'button',
                { type: 'button', className: 'tud-x', title: t('collapse'), onClick: () => setWidgetOpen(false) },
                '×',
              ),
            ),
            tabs,
            catalogState.error && !catalog
              ? h('div', { className: 'tud-err' }, `${t('errorLoad')}: ${catalogState.error}`)
              : !catalog
                ? h('div', { className: 'tud-muted' }, '…')
                : h(
                    React.Fragment,
                    null,
                    isOpenAiTab ? openaiContent : deepseekContent,
                    h(
                      'div',
                      { className: 'tud-foot' },
                      h(
                        'span',
                        { className: 'tud-muted' },
                        t('asOfProvider', {
                          provider: activeProvider?.title ?? (isOpenAiTab ? 'OpenAI' : 'DeepSeek'),
                          date: activeProvider?.priceAsOf ?? catalog.priceAsOf,
                        }),
                      ),
                      h('span', { className: 'tud-muted' }, t('rate', { rate: formatRate(rate) })),
                      h(
                        'span',
                        { className: 'tud-muted' },
                        catalog.usdRub?.source === 'cbr' ? '' : `(${t('rateFallback')})`,
                      ),
                    ),
                    settingsForm,
                    h(
                      'div',
                      { className: 'tud-foot-actions' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tud-btn tud-btn-ghost',
                          onClick: () => setShowSettings((value) => !value),
                        },
                        t('settings'),
                      ),
                    ),
                  ),
          )
        : null;

      return h('div', { className: 'tud-root', ref: rootRef }, panel, pill);
    }

    /*
     * Мобильный индикатор: одна точка в шапке диалога. Цвет — режим тарифа
     * выбранной вкладки; нажатие открывает тот же виджет, что и пилюля.
     * Видимость переключается через CSS: на десктопе точка display:none,
     * на мобильном скрыта пилюля (см. медиа-запрос ниже).
     */
    function HeaderIndicator({ services }) {
      const t = useTranslate(services);
      const catalogState = useCatalog();
      const { open, tab } = useWidgetUi();
      const now = useNow(5000);
      const catalog = catalogState.data;
      const models = catalog?.pricing?.models ?? [];
      const providerList = catalog?.pricing?.providers ?? [];
      const providersWithModels = providerList.filter((provider) =>
        models.some((model) => model.provider === provider.id),
      );
      const effectiveTab = providersWithModels.some((provider) => provider.id === tab)
        ? tab
        : providersWithModels[0]?.id ?? tab;
      const isOpenAiTab = effectiveTab === 'openai';
      const isPeakNow = Boolean(peakAt(catalog?.peakRanges ?? [], now));
      const mode = !catalog ? 'loading' : isOpenAiTab ? 'standard' : isPeakNow ? 'peak' : 'offPeak';
      const modeLabel = !catalog ? '…' : isOpenAiTab ? t('standard') : isPeakNow ? t('peak') : t('offPeak');
      const label = `${t('title')} · ${modeLabel}`;

      return h(
        'button',
        {
          type: 'button',
          className: 'tud-header-dot',
          'data-mode': mode,
          'data-active': open ? '1' : '0',
          'aria-label': label,
          'aria-expanded': open,
          title: label,
          onClick: () => setWidgetOpen(!open),
        },
        h('span', { className: 'tud-header-dot-core', 'aria-hidden': true }),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Над полем ввода: предупреждение о тяжёлом черновике                  */
    /* ------------------------------------------------------------------ */

    function ComposerEntry({ services, slotProps }) {
      const t = useTranslate(services);
      const catalogState = useCatalog();
      const settingsRaw = useSettings();
      const props = slotProps ?? {};
      const useInput = props.useInput;
      const useProjection = props.useProjection;
      const inputDraft = typeof useInput === 'function' ? useInput(selectDraft) : undefined;
      const pressure = typeof useProjection === 'function' ? useProjection('contextPressure') : undefined;
      const modelSelection = typeof useProjection === 'function' ? useProjection('modelSelection') : undefined;
      const usageProjection = typeof useProjection === 'function' ? useProjection('tokenUsage') : undefined;
      const sessionId = props.sessionId;
      const session = useSessionState(sessionId);
      const now = useNow(5000);

      const catalog = catalogState.data;
      const draft = inputDraft ?? props.input?.draft ?? '';
      if (!catalog || !sessionId || !draft.trim()) return null;

      const settings = settingsWithDefaults(settingsRaw, catalog);
      const ranges = catalog.peakRanges ?? [];
      const isPeakNow = Boolean(peakAt(ranges, now));
      const selection = modelSelection?.next ?? modelSelection?.lastUsed ?? null;
      const model = chooseModelForNext(catalog, { selection, session, turnState: null });
      const contextTokens = pressure?.projectedTokens ?? pressure?.pressureTokens ?? session?.context?.projectedTokens ?? session?.context?.pressureTokens ?? 0;
      const estimate = estimateFor({
        draft,
        contextTokens,
        outputTokens: settings.expectedOutputTokens,
        model,
        isPeakNow,
      });
      if (!estimate) return null;
      const heavy = estimate.totalTokens >= settings.warnTokens || estimate.currentUsd >= settings.warnUsd;
      if (!heavy) return null;

      // После первого оплаченного ответа напоминание уже показывает карточка в чате
      // (TurnTailEntry) — не дублируем его над полем ввода.
      const usedTokens =
        (usageProjection?.uncachedInputTokens ?? 0) +
        (usageProjection?.outputTokens ?? 0) +
        (usageProjection?.cacheReadTokens ?? 0) +
        (usageProjection?.cacheWriteTokens ?? 0);
      if (usedTokens > 0 || (session?.requests ?? 0) > 0) return null;

      return h(HeavyDraftNotice, {
        t,
        variant: 'dock',
        draft,
        model,
        catalog,
        settings,
        contextTokens,
        now,
      });
    }

    /* ------------------------------------------------------------------ */
    /* Квитанция хода в чате                                               */
    /* ------------------------------------------------------------------ */

    const latestTurnBySession = new Map();

    function TurnTailEntry({ services, slotProps }) {
      const t = useTranslate(services);
      const catalogState = useCatalog();
      const settingsRaw = useSettings();
      const props = slotProps ?? {};
      const sessionId = props.sessionId;
      const turnNumber = props.turn?.turn;
      const session = useSessionState(sessionId);
      const turnState = useTurnState(sessionId, turnNumber);
      const useInput = props.useInput;
      const useProjection = props.useProjection;
      const inputDraft = typeof useInput === 'function' ? useInput(selectDraft) : undefined;
      const pressure = typeof useProjection === 'function' ? useProjection('contextPressure') : undefined;
      const modelSelection = typeof useProjection === 'function' ? useProjection('modelSelection') : undefined;
      const now = useNow(5000);

      if (sessionId && turnNumber !== undefined) {
        const known = latestTurnBySession.get(sessionId) ?? -1;
        if (turnNumber > known) latestTurnBySession.set(sessionId, turnNumber);
      }
      if (!sessionId || turnNumber === undefined) return null;
      const isLatest = turnNumber >= (latestTurnBySession.get(sessionId) ?? turnNumber);
      const catalog = catalogState.data;
      if (!catalog) return null;
      const settings = settingsWithDefaults(settingsRaw, catalog);

      const draft = inputDraft ?? props.input?.draft ?? '';
      const selection = modelSelection?.next ?? modelSelection?.lastUsed ?? null;
      const nextModel = chooseModelForNext(catalog, { selection, session, turnState });
      const turnModelInfo = resolveModelInfo(catalog, turnState?.model);
      const isOpenAiTurn = turnModelInfo?.provider === 'openai';
      const contextTokens = pressure?.projectedTokens ?? pressure?.pressureTokens ?? session?.context?.projectedTokens ?? session?.context?.pressureTokens ?? 0;
      const estimate =
        isLatest && draft.trim()
          ? estimateFor({
              draft,
              contextTokens,
              outputTokens: settings.expectedOutputTokens,
              model: nextModel,
              isPeakNow: Boolean(peakAt(catalog.peakRanges, now)),
            })
          : null;
      const heavy =
        estimate && (estimate.totalTokens >= settings.warnTokens || estimate.currentUsd >= settings.warnUsd);

      const showReceipt = settings.receipts !== false && turnState?.ok && (turnState.requests ?? 0) > 0;
      if (!showReceipt && !heavy) return null;

      const rate = catalog.usdRub?.rate ?? 80;
      const isPeakNow = Boolean(peakAt(catalog.peakRanges, now));
      const nextOffPeak = nextOffPeakOf(catalog.peakRanges, now);
      const tariff = !turnState
        ? ''
        : isOpenAiTurn
          ? t('openaiStandard')
          : turnState.unpricedRequests > 0 && turnState.peakRequests > 0 && turnState.offPeakRequests > 0
            ? t('receiptMixed')
            : turnState.peakRequests > 0 && turnState.offPeakRequests === 0
              ? t('receiptPeak')
              : turnState.peakRequests === 0 && turnState.offPeakRequests > 0
                ? t('receiptOffPeak')
                : t('receiptMixed');
      const cardMode = showReceipt
        ? isOpenAiTurn
          ? 'standard'
          : isPeakNow
            ? 'peak'
            : 'offPeak'
        : nextModel?.provider === 'openai'
          ? 'standard'
          : isPeakNow
            ? 'peak'
            : 'offPeak';
      const hasCacheWrites = (turnState?.tokens?.cacheWriteTokens ?? 0) > 0;

      return h(
        'div',
        { className: 'tud-chatcard', 'data-mode': cardMode },
        showReceipt
          ? h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'tud-chatcard-head' },
                h(ClockGlyph, { size: 15 }),
                h('strong', null, t('title')),
                h('span', { className: 'tud-mode' }, tariff),
              ),
              h(
                'div',
                { className: 'tud-receipt-row' },
                h('span', { className: 'tud-receipt-main' }, `${t('receiptTurn', { turn: turnNumber })} · ${t('receiptTokens', { tokens: formatTokens(turnState.totalTokens) })}`),
                h('span', { className: 'tud-receipt-cost' }, t('receiptCost', { usd: formatUsd(turnState.costUsd), rub: formatRub(turnState.costUsd * rate) })),
              ),
              h(
                'div',
                { className: 'tud-receipt-sub' },
                hasCacheWrites
                  ? t('receiptBreakdownWrite', {
                      input: formatTokens(turnState.tokens.inputTokens),
                      cache: formatTokens(turnState.tokens.cacheReadTokens),
                      write: formatTokens(turnState.tokens.cacheWriteTokens),
                      output: formatTokens(turnState.tokens.outputTokens),
                    })
                  : t('receiptBreakdown', {
                      input: formatTokens(turnState.tokens.inputTokens),
                      cache: formatTokens(turnState.tokens.cacheReadTokens),
                      output: formatTokens(turnState.tokens.outputTokens),
                    }),
              ),
              turnState.unpricedRequests > 0 ? h('div', { className: 'tud-muted' }, t('receiptUnpriced')) : null,
              h(
                'div',
                { className: 'tud-receipt-sub' },
                isOpenAiTurn
                  ? t('openaiNoSchedule')
                  : isPeakNow
                    ? t('receiptNext', { time: clockOf(nextOffPeak) })
                    : t('receiptCheap', { time: clockOf(nextOffPeak) }),
              ),
            )
          : null,
        heavy && estimate
          ? h(HeavyDraftNotice, {
              t,
              variant: 'chat',
              draft,
              model: nextModel,
              catalog,
              settings,
              contextTokens,
              now,
            })
          : null,
      );
    }

    /* ------------------------------------------------------------------ */
    /* Стили                                                               */
    /* ------------------------------------------------------------------ */

    const CSS = `
.tud-root{position:fixed;right:16px;bottom:78px;z-index:1200;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;font-family:inherit}
.tud-root>*{pointer-events:auto}
.tud-pill{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 13px 0 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px) saturate(140%);box-shadow:0 10px 28px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.tud-pill:hover{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 40%,var(--dsw-alias-border-l2))}
.tud-pill-provider{font-size:9px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary)}
.tud-pill-provider::after{content:'·';margin-left:6px}
.tud-pill-label{font-weight:600}
.tud-pill-time{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.tud-pill[data-mode="offPeak"] .tud-dot{background:var(--dsw-alias-state-success-primary);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-success-primary) 20%,transparent)}
.tud-pill[data-mode="standard"] .tud-dot{background:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent)}
.tud-pill[data-mode="loading"] .tud-dot{background:var(--dsw-alias-label-tertiary)}
.tud-pill[data-mode="peak"] .tud-dot{background:var(--dsw-alias-state-warn-primary);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 22%,transparent)}
.tud-dot{width:8px;height:8px;border-radius:50%;flex:none}
.tud-header-dot{display:none;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;flex:none;-webkit-tap-highlight-color:transparent}
.tud-header-dot-core{display:block;width:9px;height:9px;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 transparent;transition:box-shadow .15s ease,transform .15s ease,background .15s ease}
.tud-header-dot[data-mode="peak"]{color:var(--dsw-alias-state-warn-primary)}
.tud-header-dot[data-mode="offPeak"]{color:var(--dsw-alias-state-success-primary)}
.tud-header-dot[data-mode="standard"]{color:var(--dsw-alias-state-success-primary)}
.tud-header-dot[data-mode="loading"]{color:var(--dsw-alias-label-tertiary)}
.tud-header-dot:hover{background:color-mix(in srgb,currentColor 12%,transparent)}
.tud-header-dot:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.tud-header-dot:active .tud-header-dot-core{transform:scale(.9)}
.tud-header-dot[data-active="1"]{background:color-mix(in srgb,currentColor 14%,transparent)}
.tud-header-dot[data-active="1"] .tud-header-dot-core{transform:scale(1.15);box-shadow:0 0 0 5px color-mix(in srgb,currentColor 30%,transparent)}
.tud-panel{width:380px;max-width:calc(100vw - 32px);border-radius:18px;border:1px solid var(--dsw-alias-border-l2);padding:14px 14px 12px;background:radial-gradient(420px 160px at 0% 0%,color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent),transparent 70%),radial-gradient(420px 180px at 100% 0%,color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 94%,transparent);backdrop-filter:blur(18px) saturate(140%);-webkit-backdrop-filter:blur(18px) saturate(140%);box-shadow:0 24px 64px color-mix(in srgb,var(--dsw-alias-label-primary) 22%,transparent);color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.4}
.tud-head{display:flex;align-items:center;gap:9px;margin-bottom:10px}
.tud-head-text{display:flex;flex-direction:column;min-width:0;line-height:1.25}
.tud-head-text strong{font-size:13.5px}
.tud-head-text span{font-size:10px;color:var(--dsw-alias-label-tertiary)}
.tud-x{margin-left:auto;width:24px;height:24px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;font-size:12px;line-height:1}
.tud-x:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.tud-tabs{display:flex;gap:4px;padding:3px;margin-bottom:11px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-base)}
.tud-tab{flex:1;height:27px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:10.5px;font-weight:500;cursor:pointer}
.tud-tab:hover{color:var(--dsw-alias-label-primary)}
.tud-tab[data-active="1"]{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:650;box-shadow:0 2px 8px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent)}
.tud-status{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.tud-badge{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:999px;font-size:10.5px;font-weight:600;letter-spacing:.02em}
.tud-status[data-mode="peak"] .tud-badge{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 18%,transparent);color:var(--dsw-alias-state-warn-primary)}
.tud-status[data-mode="offPeak"] .tud-badge{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 16%,transparent);color:var(--dsw-alias-state-success-primary)}
.tud-status[data-mode="standard"] .tud-badge{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 16%,transparent);color:var(--dsw-alias-state-business-primary)}
.tud-status-text{font-size:10.5px;color:var(--dsw-alias-label-secondary);flex:1;min-width:140px}
.tud-strip{display:grid;grid-template-columns:repeat(48,1fr);gap:1px;height:18px;border-radius:7px;overflow:hidden;background:var(--dsw-alias-bg-base);padding:2px;box-sizing:border-box}
.tud-cell{border-radius:2px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 62%,transparent)}
.tud-cell[data-peak="1"]{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 78%,transparent)}
.tud-cell[data-past="1"]{opacity:.38}
.tud-cell[data-now="1"]{outline:1.5px solid var(--dsw-alias-label-primary);outline-offset:-1px}
.tud-hours{display:flex;justify-content:space-between;font-size:9px;color:var(--dsw-alias-label-tertiary);margin:3px 2px 10px;font-variant-numeric:tabular-nums}
.tud-next{display:flex;flex-direction:column;gap:2px;font-size:11px;margin-bottom:9px}
.tud-next>div:first-child{font-weight:600;font-size:11.5px}
.tud-muted{color:var(--dsw-alias-label-tertiary);font-size:10px}
.tud-hint{font-size:10px;color:var(--dsw-alias-label-secondary);line-height:1.4;margin-top:4px}
.tud-hint-soft{color:var(--dsw-alias-label-tertiary)}
.tud-prices{border-top:1px solid var(--dsw-alias-border-l1);padding-top:9px;margin-bottom:8px}
.tud-section-title{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary);margin-bottom:6px}
.tud-table{width:100%;border-collapse:collapse;font-size:10px}
.tud-table th{font-weight:500;color:var(--dsw-alias-label-tertiary);text-align:right;padding:2px 3px;font-size:9px}
.tud-table th:first-child{text-align:left}
.tud-table td{padding:4px 3px;text-align:right;vertical-align:top;border-top:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 70%,transparent);font-variant-numeric:tabular-nums}
.tud-table td:first-child{text-align:left}
.tud-model{font-size:10px;color:var(--dsw-alias-label-primary);white-space:nowrap}
.tud-usd{display:block;font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);font-size:9px;color:var(--dsw-alias-label-primary);white-space:nowrap}
.tud-rub{display:block;font-size:8.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.tud-oa-group{margin-top:2px}
.tud-oa-group + .tud-oa-group{margin-top:9px;padding-top:9px;border-top:1px solid var(--dsw-alias-border-l1)}
.tud-oa-models{margin-bottom:5px;font-size:10.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.tud-foot{display:flex;flex-wrap:wrap;gap:4px 8px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:7px;font-size:9.5px}
.tud-foot-actions{display:flex;justify-content:flex-end;margin-top:4px}
.tud-settings{display:grid;grid-template-columns:1fr 1fr;gap:7px;border-top:1px solid var(--dsw-alias-border-l1);margin-top:8px;padding-top:9px}
.tud-settings label{display:flex;flex-direction:column;gap:3px;font-size:9.5px;color:var(--dsw-alias-label-secondary)}
.tud-settings input[type="number"]{height:26px;padding:0 6px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;min-width:0}
.tud-settings .tud-check{flex-direction:row;align-items:center;gap:6px;grid-column:1 / -1}
.tud-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 70%,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}
.tud-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.tud-btn:disabled{opacity:.55;cursor:default}
.tud-btn-primary{background:#f4f7fa;color:#0f1115;border-color:rgba(15,17,21,.14);font-weight:600}
.tud-btn-primary:hover{background:#ffffff;filter:none}
.tud-btn-ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary);height:24px;padding:0 8px}
.tud-schedule-chip{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:8px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;font-weight:600;line-height:1;cursor:pointer;white-space:nowrap}
.tud-schedule-chip:hover{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 26%,transparent)}
.tud-schedule-chip:disabled{opacity:.65;cursor:default}
.tud-schedule-chip[data-state="ok"]{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 58%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 16%,transparent)}
.tud-schedule-chip[data-state="error"]{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);color:var(--dsw-alias-state-error-primary)}
.tud-notice{position:relative;display:flex;flex-direction:column;gap:5px;padding:10px 12px;margin:0 0 8px;border-radius:14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,var(--dsw-alias-border-l1));background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-state-warn-primary) 11%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);backdrop-filter:blur(10px);color:var(--dsw-alias-label-primary);font-size:11.5px;line-height:1.4}
.tud-notice[data-mode="offPeak"]{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%,var(--dsw-alias-border-l1));background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent)}
.tud-notice[data-mode="standard"]{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 30%,var(--dsw-alias-border-l1));background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-state-business-primary) 9%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent)}
.tud-notice-head{display:flex;align-items:center;gap:7px;font-size:11px}
.tud-notice-head strong{font-size:12px}
.tud-mode{font-size:9.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent);border-radius:999px;padding:2px 7px;margin-left:auto}
.tud-notice[data-mode="offPeak"] .tud-mode,.tud-chatcard[data-mode="offPeak"] .tud-mode{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent)}
.tud-notice[data-mode="standard"] .tud-mode,.tud-chatcard[data-mode="standard"] .tud-mode{color:var(--dsw-alias-state-business-primary);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent)}
.tud-notice-line{font-size:11px;color:var(--dsw-alias-label-secondary)}
.tud-strong{color:var(--dsw-alias-label-primary);font-weight:600}
.tud-notice-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.tud-ok{color:var(--dsw-alias-state-success-primary);font-size:11px;font-weight:600}
.tud-err{color:var(--dsw-alias-state-error-primary);font-size:10.5px}
.tud-chatcard{display:flex;flex-direction:column;gap:5px;margin:6px 0 4px;padding:10px 12px;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent),transparent 55%),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 78%,transparent);color:var(--dsw-alias-label-primary);font-size:11px;line-height:1.4}
.tud-chatcard[data-mode="standard"]{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 24%,var(--dsw-alias-border-l1))}
.tud-chatcard-head{display:flex;align-items:center;gap:7px;font-size:11px}
.tud-receipt-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
.tud-receipt-main{font-size:12px;font-weight:600}
.tud-receipt-cost{font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);font-size:10.5px;color:var(--dsw-alias-label-primary)}
.tud-receipt-sub{font-size:10px;color:var(--dsw-alias-label-tertiary)}
.tud-chatcard .tud-notice{margin:4px 0 0}
@media (max-width:768px),(max-height:520px),(pointer:coarse){.tud-header-dot{display:inline-flex}.tud-pill{display:none}.tud-root{right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px))}.tud-panel{box-sizing:border-box;width:min(380px,calc(100vw - 16px));max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}}
`;

    /* ------------------------------------------------------------------ */
    /* Точка монтирования                                                  */
    /* ------------------------------------------------------------------ */

    return {
      inject: ['slots'],
      __components: { Widget: TokenWidget, Composer: ComposerEntry, TurnTail: TurnTailEntry, Schedule: ScheduleChip, Indicator: HeaderIndicator },
      apply(ctx) {
        const services = {
          get locale() {
            return safeGet(ctx, 'locale');
          },
        };

        if (services.locale && typeof services.locale.register === 'function') {
          try {
            const dispose = services.locale.register(NS, { ru: RU, en: EN });
            if (typeof ctx.effect === 'function' && typeof dispose === 'function') {
              ctx.effect(() => dispose, 'token-usage-dekport: locale');
            }
          } catch {
            // словари уже могли быть зарегистрированы
          }
        }

        const style = document.createElement('style');
        style.dataset.dshPlugin = NS;
        style.textContent = CSS;
        document.head.appendChild(style);
        if (typeof ctx.effect === 'function') {
          ctx.effect(() => () => style.remove(), 'token-usage-dekport: styles');
        }

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'token-usage-dekport:widget', order: 55 }, (props) =>
            h(TokenWidget, { services, slotProps: props }),
          ),
        );
        ctx.slots.inject('conversation.input.dock', () =>
          ctx.slots.register(
            { name: 'conversation.input.dock', id: 'token-usage-dekport:composer', order: 70 },
            (props) => h(ComposerEntry, { services, slotProps: props }),
          ),
        );
        ctx.slots.inject('conversation.chat.turnTail', () =>
          ctx.slots.register(
            { name: 'conversation.chat.turnTail', id: 'token-usage-dekport:receipt', order: 40 },
            (props) => h(TurnTailEntry, { services, slotProps: props }),
          ),
        );
        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register(
            { name: 'conversation.input.right', id: 'token-usage-dekport:schedule', order: 20 },
            (props) => h(ScheduleChip, { services, slotProps: props }),
          ),
        );
        ctx.slots.inject('conversation.session.header.utilities', () =>
          ctx.slots.register(
            { name: 'conversation.session.header.utilities', id: 'token-usage-dekport:indicator', order: 5, label: 'Token Usage Dekport' },
            (props) => h(HeaderIndicator, { services }),
          ),
        );
      },
    };
  },
});
