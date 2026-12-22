/* Рендер сцен для скриншотов: настоящие компоненты client.js в макете DSH. */
(function () {
  const data = window.__PREVIEW__;
  const root = document.getElementById('root');
  if (!data || !window.__TUD_DEF__ || !window.React || !window.ReactDOM) {
    root.textContent = 'preview: данные или React не загружены';
    return;
  }

  const React = window.React;
  const ReactDOM = window.ReactDOM;
  const h = React.createElement;

  const services = {
    locale: {
      getSnapshot: () => ({ active: 'ru' }),
      subscribe: () => () => {},
    },
  };

  const plugin = window.__TUD_DEF__.factory((name) => (name === 'react' ? React : undefined));
  const components = plugin.__components || {};

  const fakeCtx = {
    get(key) {
      return key === 'locale' ? services.locale : undefined;
    },
    effect(fn) {
      try {
        fn();
      } catch {
        // стили уже вставлены
      }
    },
    slots: {
      inject(_name, callback) {
        try {
          callback();
        } catch {
          // слоты в макете не нужны
        }
        return () => {};
      },
      register() {
        return () => {};
      },
    },
  };
  plugin.apply(fakeCtx);

  const logo = '../logo-mark.png';

  const sidebar = `
    <aside class="app-side">
      <div class="side-head">
        <div class="brand-badge"><img src="${logo}" alt="Dekport"></div>
        <div class="side-brand">DeepSeek Harness<small>Web · code1.dekport.ru</small></div>
      </div>
      <div class="new-chat"><span>＋</span> Новый чат</div>
      <div class="side-section">Рабочие пространства</div>
      <div class="side-item"><span class="glyph">◈</span><span>dekport-hub</span></div>
      <div class="side-item active"><span class="glyph">◈</span><span>token-usage-dekport</span><span class="live"></span></div>
      <div class="side-section">Сессии</div>
      <div class="side-item"><span class="glyph">◌</span><span>Проверка веток хаба</span></div>
      <div class="side-item"><span class="glyph">◌</span><span>План на неделю</span></div>
      <div class="side-item"><span class="glyph">◌</span><span>Отчёт по рискам</span></div>
      <div class="side-spacer"></div>
      <div class="side-user"><span class="avatar">BR</span><span>Bazhukov Roman</span></div>
    </aside>`;

  function topbar() {
    return `
    <header class="topbar">
      <span class="topbar-title">${escapeHtml(data.mockTitle || 'Проверка веток хаба')}</span>
      <span class="pill-chip"><span class="mono">${escapeHtml(data.modelId || 'deepseek-v4-pro')}</span></span>
      <span class="pill-chip accent">Рабочая копия</span>
      <span class="topbar-spacer"></span>
      <span class="pill-chip"><span class="mono">${escapeHtml(data.contextLabel || '624.5k / 1.0M')}</span></span>
    </header>`;
  }

  const bars = [26, 34, 30, 22, 38, 44, 28, 36, 52, 34, 30, 42, 48, 36, 26, 32, 44, 58, 40, 36, 48, 54, 34, 46]
    .map((height, index) => `<i class="${index < 7 ? 'hot' : ''}" style="height:${height}px"></i>`)
    .join('');

  const rightSidebar = `
    <aside class="app-right">
      <div class="right-tabs">
        <span class="right-tab active">Контекст</span>
        <span class="right-tab">Файлы</span>
        <span class="right-tab">Git</span>
      </div>
      <div class="ctx-card">
        <h3>Контекст</h3>
        <div class="ctx-big">624.5k <small>/ 1.0M токенов</small></div>
        <div class="ctx-progress"><i></i></div>
        <div class="ctx-facts"><span>59.6%</span><span>окно 1.0M</span></div>
      </div>
      <div class="ctx-stat"><span>Дельта</span><b>+4.2k</b></div>
      <div class="ctx-stat"><span>Запросов</span><b>128</b></div>
      <div class="ctx-card">
        <h3>Хронология</h3>
        <div class="ctx-bars">${bars}</div>
        <div class="ctx-facts"><span>12:00</span><span>сейчас</span></div>
      </div>
      <div class="ctx-card">
        <h3>Инструменты</h3>
        <div class="ctx-stat" style="border:0;padding:4px 0;background:transparent"><span>bash</span><b>42</b></div>
        <div class="ctx-stat" style="border:0;padding:4px 0;background:transparent"><span>read</span><b>31</b></div>
        <div class="ctx-stat" style="border:0;padding:4px 0;background:transparent"><span>grep</span><b>12</b></div>
      </div>
    </aside>`;

  const deepseekMessages = `
    <div class="msg-user">Проверь ветки хаба и собери отчёт по статусам на неделю.</div>
    <div class="msg-ai">
      <h4>Отчёт по веткам готов</h4>
      <p>В хабе 14 веток: 8 в работе, 2 с незакоммиченными изменениями, 4 готовы к ревью. Риск — <code>sout-karta</code> и <code>sout-full</code> расходятся по факторам шума.</p>
      <div class="tool-row"><span class="tick"></span>Прочитан реестр веток</div>
      <div class="tool-row"><span class="tick"></span>Проверен git status 14 веток</div>
      <div class="msg-meta">отчёт · 512k токенов контекста</div>
    </div>
    <div class="msg-user">Когда дешевле запускать такие тяжёлые проверки?</div>
    <div class="msg-ai">
      <h4>Сейчас пик — с 09:00 до 13:00 по Москве</h4>
      <p>Токены стоят вдвое дороже. Крупные запуски лучше планировать после 13:00; виджет внизу справа подскажет ближайшее дешёвое окно и предложит отложить задачу.</p>
      <div class="msg-meta">контекст 624.5k · окно 1.0M</div>
    </div>`;

  const openaiMessages = `
    <div class="msg-user">Сделай ревью последнего PR и проверь, что тесты проходят.</div>
    <div class="msg-ai">
      <h4>Ревью готово</h4>
      <p>Два замечания в <code>src/usage.mjs</code>, одно блокирующее: нет проверки на пустой ответ. Тесты проходят — 14/14.</p>
      <div class="tool-row"><span class="tick"></span>Прочитан diff PR #482</div>
      <div class="tool-row"><span class="tick"></span>Запущены тесты 14 файлов</div>
      <div class="msg-meta">ревью · gpt-6.3-astra</div>
    </div>
    <div class="msg-user">Что важнее исправить до релиза?</div>
    <div class="msg-ai">
      <h4>Блокирующее — проверка пустого ответа</h4>
      <p>Остальное — по желанию. После фикса предлагаю прогнать тесты ещё раз и проверить миграцию.</p>
      <div class="msg-meta">контекст 180k · окно 272K</div>
    </div>`;

  function messages() {
    return data.mockChat === 'openai' ? openaiMessages : deepseekMessages;
  }

  function composer({ text, mount = '' }) {
    return `
      <div class="composer-zone">
        ${mount}
        <div class="composer-box">
          <div class="composer-text">${escapeHtml(text)}</div>
          <div class="composer-row">
            <span class="icon-btn">＋</span>
            <span class="pill-chip"><span class="mono">${escapeHtml(data.modelId || 'deepseek-v4-pro')}</span></span>
            <span class="icon-btn">◫</span>
            <span class="grow"></span>
            <span id="schedule-mount"></span>
            <span class="ctx-ring"><span>60</span></span>
            <span class="send-btn">↑</span>
          </div>
        </div>
      </div>`;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  function buildSlotProps() {
    const inputState = {
      draft: data.draft,
      attachmentIds: [],
      draftRev: 2,
      phase: 'plain',
      occurrences: [],
      queue: [],
    };
    return {
      sessionId: 'preview-session',
      input: inputState,
      useInput: (selector) => (typeof selector === 'function' ? selector(inputState) : inputState),
      useProjection: (key) => {
        if (key === 'contextPressure') return data.pressure;
        if (key === 'tokenUsage') return data.usage;
        return undefined;
      },
      inputActions: {
        setDraft() {},
        submit() {},
      },
      turn: {
        turn: data.turnNumber,
        status: 'closed',
        start: undefined,
        end: undefined,
        steps: [],
      },
      seq: 77,
      openFile() {},
    };
  }

  function mount(selector, component, props) {
    const host = document.querySelector(selector);
    if (!host || !component) return;
    ReactDOM.createRoot(host).render(h(component, props));
  }

  function renderWidgetScene({ right }) {
    root.innerHTML = `
      <div class="app">
        ${sidebar}
        <main class="app-main">
          ${topbar()}
          <div class="chat-area">
            <div class="chat-scroll"><div class="chat-col">${messages()}</div></div>
            ${composer({ text: 'Подготовь план на неделю по веткам хаба.' })}
          </div>
        </main>
        ${right ? rightSidebar : ''}
        <div class="help-fab" aria-hidden="true">?</div>
      </div>`;
    const widgetHost = document.createElement('div');
    widgetHost.id = 'widget-mount';
    document.body.appendChild(widgetHost);
    mount('#widget-mount', components.Widget, { services });
    mount('#schedule-mount', components.Schedule, { services, slotProps: buildSlotProps() });
  }

  function renderChatScene() {
    const slotProps = buildSlotProps();
    root.innerHTML = `
      <div class="chat-only">
        ${topbar()}
        <div class="chat-area">
          <div class="chat-scroll">
            <div class="chat-col">
              ${messages()}
              <div id="turn-mount"></div>
            </div>
          </div>
          ${composer({ text: data.draft, mount: '<div id="composer-mount"></div>' })}
        </div>
      </div>`;
    mount('#composer-mount', components.Composer, { services, slotProps });
    mount('#turn-mount', components.TurnTail, { services, slotProps });
    mount('#schedule-mount', components.Schedule, { services, slotProps });
  }

  function renderHeroScene() {
    root.innerHTML = `
      <div class="hero">
        <div class="hero-left">
          <img class="hero-logo" src="${logo}" alt="Dekport">
          <div class="hero-brand">DEKPORT</div>
          <h1 class="hero-title">Token Usage</h1>
          <p class="hero-sub">Знай, когда токены дешевле.<br><b>Тяжёлое — запускай в скидку.</b></p>
          <div class="hero-spacer"></div>
          <div class="hero-rule"></div>
          <div class="hero-foot">
            <span>Тарифные окна DeepSeek · виджет и напоминания в DeepSeek Harness</span>
            <span>dekport.ru</span>
          </div>
        </div>
        <div class="hero-visual">
          <div class="hero-widget" id="hero-widget"></div>
        </div>
      </div>`;
    mount('#hero-widget', components.Widget, { services });
  }

  function renderIconScene() {
    root.innerHTML = `<div class="icon-stage"><img src="/icon.svg" alt="Token Usage Dekport"></div>`;
    document.documentElement.dataset.theme = 'dark';
  }

  document.documentElement.dataset.theme = data.theme || 'dark';
  if (data.scene === 'widget') renderWidgetScene({ right: true });
  else if (data.scene === 'chat') renderChatScene();
  else if (data.scene === 'hero') renderHeroScene();
  else if (data.scene === 'icon') renderIconScene();
  else root.textContent = `неизвестная сцена: ${data.scene}`;
})();
