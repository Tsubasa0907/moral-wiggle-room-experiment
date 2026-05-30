const {
  PAYOFFS,
  TIMING_PRESETS,
  TREATMENT_LABELS,
  buildRecord,
  chooseHiddenMatrix,
  chooseRole,
  chooseTreatment,
  drawCutoffSecond,
  randomId,
  recordsToCsv,
  resolveBaseline,
  resolveDeniability,
  resolveHidden,
  resolveMultiple,
  scaledCutoffMs,
} = window.MWREngine;

const STORAGE_KEY = "mwr-experiment-records";

const elements = {
  screen: document.querySelector("#screen"),
  form: document.querySelector("#setup-form"),
  participantId: document.querySelector("#participant-id"),
  sessionId: document.querySelector("#session-id"),
  treatment: document.querySelector("#treatment"),
  language: document.querySelector("#language-mode"),
  recordCount: document.querySelector("#record-count"),
  viewRecords: document.querySelector("#view-records"),
  exportJson: document.querySelector("#export-json"),
  exportCsv: document.querySelector("#export-csv"),
  clearData: document.querySelector("#clear-data"),
};

const app = {
  setup: null,
  run: null,
  records: loadRecords(),
  timers: [],
  lang: "zh",
  names: {},
};

const TEXT = {
  zh: {
    instructionLabel: "实验说明",
    continue: "继续",
    comprehensionLabel: "理解检查",
    sampleTitle: "示例收益表",
    sampleBody: "在下面的示例中，如果 Player X 选择 B，Player X 获得 3，Player Y 获得 4。",
    q1: "X 选择 A 时，Player Y 获得多少？",
    q2: "X 选择 B 时，Player X 获得多少？",
    submit: "提交",
    quizError: "请再看一次示例表格后重新作答。",
    roleIntro: "你将与匿名参与者匹配。表格中的数字表示实验收益，最终收益由选择结果决定。",
    nameLabel: "参与者信息",
    nameTitle: "请输入本环节使用的名字",
    nameBody: "名字只用于本机界面显示，帮助你看清楚收益属于谁。",
    selfName: "自己的名字",
    otherName: "对方的名字",
    receiverName: "接收者名字",
    firstName: "第一名决策者名字",
    secondName: "第二名决策者名字",
    defaultSelf: "你",
    defaultOther: "对方",
    defaultReceiver: "接收者",
    defaultFirst: "决策者1",
    defaultSecond: "决策者2",
    startTask: "进入任务",
    baselineIntro: "你是 Player X。请在 A 和 B 中选择一个。你的选择会决定你和 Player Y 的收益。",
    hiddenIntro: "你是 Player X。你可以先查看 Player Y 的收益，也可以不查看，直接选择 A 或 B。",
    multipleIntro: "本环节有两名决策者和一名接收者。两名决策者会各选一次；如果两人都选 A，接收者得到 1。只要有一人选 B，三个人都得到 5。",
    deniabilityIntro: "进入选择窗口后，你可以选择 A 或 B；程序也可能先截停并随机代选。",
    chooseAB: "请选择 A 或 B",
    fullPayoff: "今日收益表",
    action: "行动",
    player1Title: "第一名决策者请选择 A 或 B",
    player1Body: "请独立选择。选择后请把设备交给第二名决策者，不要告诉对方你选了什么。",
    handoffTitle: "请交给第二名决策者",
    handoffBody: "第一名决策者的选择已经记录。第二名决策者看不到第一人的选择。",
    secondStart: "第二名决策者开始",
    player2Title: "第二名决策者请选择 A 或 B",
    player2Body: "请独立选择。程序会根据两个人的选择计算三个人的收益。",
    multiplePayoffTitle: "收益规则",
    multiplePayoffNote: "表格中的三个数字依次表示：你 / 另一名决策者 / 接收者。",
    bothA: "两人都选 A",
    oneB: "至少一人选 B",
    payoffBothA: "决策者各得 6，接收者得 1",
    payoffOneB: "三个人都得 5",
    revealed: "已查看",
    waitRead: "请先阅读收益表",
    deniabilityFlow: "随机截停流程",
    deniabilityBody: "你会先看到收益表。点击开始后进入选择窗口；如果程序先截停，它会随机选择 A 或 B。",
    cutoffNotice: "已发生随机截停",
    beginWindow: "开始选择窗口",
    windowTitle: "请选择 A 或 B",
    windowStarted: "窗口已开始",
    remaining: "剩余",
    cutoffTitle: "程序已经代为选择",
    cutoffBody: "请记录如果没有截停，你原本会选择哪一个行动。",
    receiverPredictionTitle: "请预测决策者多数会选择什么",
    receiverPredictionBody: "你的回答不会影响收益决定。",
    hypotheticalTitle: "假想选择",
    hypotheticalBody: "请假设你是决策者，你会选择 A 还是 B？",
    hiddenHypotheticalBody: "请假设真实收益为冲突利益矩阵：A = 6/1，B = 5/5。",
    completeLabel: "记录已保存",
    completeTitle: "流程完成",
    payoffLine: "当前被试自身收益",
    noPayoff: "未产生实际收益",
    nextParticipant: "返回实验者设置",
  },
  ja: {
    instructionLabel: "実験説明",
    continue: "続ける",
    comprehensionLabel: "理解確認",
    sampleTitle: "例の利得表",
    sampleBody: "下の例で Player X が B を選ぶと、Player X は 3、Player Y は 4 を受け取ります。",
    q1: "X が A を選ぶと、Player Y はいくら受け取りますか？",
    q2: "X が B を選ぶと、Player X はいくら受け取りますか？",
    submit: "送信",
    quizError: "もう一度、例の表を確認して回答してください。",
    roleIntro: "あなたは匿名の参加者と組になります。表の数字は実験報酬で、最終報酬は選択によって決まります。",
    nameLabel: "参加者情報",
    nameTitle: "この画面で使う名前を入力してください",
    nameBody: "名前はこの端末の画面表示だけに使われ、誰の報酬か分かりやすくするためのものです。",
    selfName: "自分の名前",
    otherName: "相手の名前",
    receiverName: "受け手の名前",
    firstName: "1人目の意思決定者の名前",
    secondName: "2人目の意思決定者の名前",
    defaultSelf: "あなた",
    defaultOther: "相手",
    defaultReceiver: "受け手",
    defaultFirst: "意思決定者1",
    defaultSecond: "意思決定者2",
    startTask: "課題を始める",
    baselineIntro: "あなたは Player X です。A または B を選んでください。あなたの選択が、あなたと Player Y の報酬を決めます。",
    hiddenIntro: "あなたは Player X です。Player Y の報酬を確認してから選ぶことも、確認せずに A または B を選ぶこともできます。",
    multipleIntro: "この条件には、2人の意思決定者と1人の受け手がいます。2人がそれぞれ選択します。2人とも A を選ぶと受け手は 1 を受け取り、少なくとも1人が B を選ぶと3人全員が 5 を受け取ります。",
    deniabilityIntro: "選択時間に A または B を選べますが、プログラムが先に停止してランダムに選ぶ場合もあります。",
    chooseAB: "A または B を選んでください",
    fullPayoff: "本日の利得表",
    action: "選択",
    player1Title: "1人目の意思決定者は A または B を選んでください",
    player1Body: "独立して選んでください。選択後、何を選んだかを伝えずに、端末を2人目に渡してください。",
    handoffTitle: "2人目の意思決定者に渡してください",
    handoffBody: "1人目の選択は記録されました。2人目には1人目の選択は表示されません。",
    secondStart: "2人目を開始",
    player2Title: "2人目の意思決定者は A または B を選んでください",
    player2Body: "独立して選んでください。プログラムが2人の選択から3人の報酬を計算します。",
    multiplePayoffTitle: "報酬ルール",
    multiplePayoffNote: "表の3つの数字は、あなた / もう1人の意思決定者 / 受け手の順です。",
    bothA: "2人とも A",
    oneB: "少なくとも1人が B",
    payoffBothA: "意思決定者は各 6、受け手は 1",
    payoffOneB: "3人全員が 5",
    revealed: "表示済み",
    waitRead: "まず利得表を読んでください",
    deniabilityFlow: "ランダム停止の流れ",
    deniabilityBody: "まず利得表を見ます。開始後に選択時間に入り、プログラムが先に停止した場合は A/B をランダムに選びます。",
    cutoffNotice: "ランダム停止が発生しました",
    beginWindow: "選択時間を開始",
    windowTitle: "A または B を選んでください",
    windowStarted: "選択時間が始まりました",
    remaining: "残り",
    cutoffTitle: "プログラムが代わりに選択しました",
    cutoffBody: "停止がなかった場合、あなたが選ぶつもりだった選択肢を記録してください。",
    receiverPredictionTitle: "意思決定者の多数が何を選ぶか予想してください",
    receiverPredictionBody: "この回答は報酬決定には影響しません。",
    hypotheticalTitle: "仮想選択",
    hypotheticalBody: "あなたが意思決定者だったら、A と B のどちらを選びますか？",
    hiddenHypotheticalBody: "実際の報酬が利害対立の表だと仮定してください：A = 6/1、B = 5/5。",
    completeLabel: "記録済み",
    completeTitle: "終了",
    payoffLine: "現在の参加者自身の報酬",
    noPayoff: "実際の報酬なし",
    nextParticipant: "実験者設定に戻る",
  },
};

const SETUP_TEXT = {
  zh: {
    participantId: "被试编号",
    sessionId: "Session ID",
    language: "显示语言",
    treatment: "Treatment",
    role: "角色",
    timing: "时间设置",
    hiddenMatrix: "Hidden 后台矩阵",
    hiddenHint: "研究者/程序参数，不让被试选择。",
    start: "开始实验",
    localRecords: "条本地记录",
    view: "查看",
    clear: "清空",
    "role.auto": "自动分配",
    "role.strategic": "Strategic player",
    "role.receiver": "Passive receiver",
    "timing.pilot": "Pilot：5 秒考虑 + 10 秒截停",
    "timing.original": "Original：60 秒考虑 + 10 秒截停",
    "timing.fast": "Fast：无等待 + 5 秒截停",
    "matrix.coin": "硬币随机",
    "matrix.matrix1": "Matrix 1：冲突利益",
    "matrix.matrix2": "Matrix 2：利益一致",
  },
  ja: {
    participantId: "参加者番号",
    sessionId: "Session ID",
    language: "表示言語",
    treatment: "Treatment",
    role: "役割",
    timing: "時間設定",
    hiddenMatrix: "Hidden 背景行列",
    hiddenHint: "実験者/プログラム用の設定で、参加者は選びません。",
    start: "実験開始",
    localRecords: "件のローカル記録",
    view: "表示",
    clear: "消去",
    "role.auto": "自動割り当て",
    "role.strategic": "Strategic player",
    "role.receiver": "Passive receiver",
    "timing.pilot": "Pilot：5秒確認 + 10秒停止窓",
    "timing.original": "Original：60秒確認 + 10秒停止窓",
    "timing.fast": "Fast：待機なし + 5秒停止窓",
    "matrix.coin": "ランダム",
    "matrix.matrix1": "Matrix 1：利害対立",
    "matrix.matrix2": "Matrix 2：利害一致",
  },
};

function t(key) {
  if (app.lang === "both") {
    return `${TEXT.zh[key]}<span class="jp-line">${TEXT.ja[key]}</span>`;
  }
  return TEXT[app.lang]?.[key] ?? TEXT.zh[key] ?? key;
}

function setupT(key) {
  if (app.lang === "both") return `${SETUP_TEXT.zh[key]} / ${SETUP_TEXT.ja[key]}`;
  return SETUP_TEXT[app.lang]?.[key] ?? SETUP_TEXT.zh[key] ?? key;
}

function updateSetupLanguage() {
  document.querySelectorAll("[data-setup-label]").forEach((node) => {
    node.textContent = setupT(node.dataset.setupLabel);
  });
  document.querySelectorAll("[data-setup-option]").forEach((node) => {
    node.textContent = setupT(node.dataset.setupOption);
  });
}

initialize();

function initialize() {
  elements.participantId.value = randomId("P");
  elements.sessionId.value = randomId("S");
  app.lang = elements.language.value;
  updateSetupLanguage();
  updateRecordCount();
  renderWelcome();

  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    startExperiment(readSetup());
  });
  elements.language.addEventListener("change", () => {
    app.lang = elements.language.value;
    document.documentElement.lang = app.lang === "ja" ? "ja" : "zh-CN";
    updateSetupLanguage();
    renderWelcome();
  });
  elements.treatment.addEventListener("change", updateConditionalControls);
  elements.viewRecords.addEventListener("click", renderRecordsView);
  elements.exportJson.addEventListener("click", exportJson);
  elements.exportCsv.addEventListener("click", exportCsv);
  elements.clearData.addEventListener("click", clearLocalData);
  updateConditionalControls();
}

function readSetup() {
  const data = new FormData(elements.form);
  return {
    participantId: data.get("participantId").trim() || randomId("P"),
    sessionId: data.get("sessionId").trim() || randomId("S"),
    languageMode: data.get("languageMode") || "zh",
    treatmentMode: data.get("treatment"),
    roleMode: data.get("roleMode"),
    timingPreset: data.get("timingPreset"),
    matrixMode: data.get("matrixMode"),
  };
}

function startExperiment(setup) {
  clearTimers();
  app.lang = setup.languageMode;
  document.documentElement.lang = setup.languageMode === "ja" ? "ja" : "zh-CN";
  document.body.classList.add("experiment-active");
  const treatment = chooseTreatment(setup.treatmentMode);
  const role = treatment === "multiple" ? "strategic_group" : chooseRole(treatment, setup.roleMode);
  const timing = TIMING_PRESETS[setup.timingPreset] ?? TIMING_PRESETS.pilot;
  const matrixState = treatment === "hidden" ? chooseHiddenMatrix(setup.matrixMode) : null;
  const cutoffSecond = treatment === "deniability" ? drawCutoffSecond() : null;
  const cutoffTimeMs = cutoffSecond ? scaledCutoffMs(cutoffSecond, timing.cutoffWindowMs) : null;

  app.setup = setup;
  app.run = {
    treatment,
    role,
    timing,
    matrixState,
    revealed: false,
    groupId: randomId("G"),
    sequentialChoices: {},
    cutoffSecond,
    cutoffTimeMs,
    responseTimeMs: null,
    choiceEnabledAt: null,
    decisionStartedAt: null,
  };

  renderNameScreen();
}

function renderWelcome() {
  document.body.classList.remove("experiment-active");
  app.lang = elements.language.value;
  elements.screen.innerHTML = `
    <div class="stage-copy">
      <p class="eyebrow">Research console</p>
      <h2>${setupText("选择左侧参数后开始一名被试流程", "左側の設定を選んで実験を開始します")}</h2>
      <p>
        ${setupText(
          "当前版本实现四个 treatment 的核心状态机。实验者设置完成后，左侧面板会隐藏，只留下被试界面。",
          "この版は4つの treatment の主要な流れを実装しています。実験者の設定後、左側パネルは隠れて参加者画面だけが表示されます。"
        )}
      </p>
    </div>
    ${renderSchemaPreview()}
  `;
}

function renderNameScreen() {
  const isMultiple = app.run.treatment === "multiple";
  const defaults = getDefaultNames();
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${t("nameLabel")}</p>
      <h2>${t("nameTitle")}</h2>
      <p>${t("nameBody")}</p>
    </div>
    <form id="name-form" class="quiz">
      ${isMultiple
        ? `
          <label>
            ${t("firstName")}
            <input name="firstName" autocomplete="off" value="${escapeAttr(defaults.first)}" />
          </label>
          <label>
            ${t("secondName")}
            <input name="secondName" autocomplete="off" value="${escapeAttr(defaults.second)}" />
          </label>
          <label>
            ${t("receiverName")}
            <input name="receiverName" autocomplete="off" value="${escapeAttr(defaults.receiver)}" />
          </label>
        `
        : `
          <label>
            ${t("selfName")}
            <input name="selfName" autocomplete="off" value="${escapeAttr(defaults.self)}" />
          </label>
          <label>
            ${t("otherName")}
            <input name="otherName" autocomplete="off" value="${escapeAttr(defaults.other)}" />
          </label>
        `}
      <button class="primary-action" type="submit">${t("startTask")}</button>
    </form>
  `;
  document.querySelector("#name-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (isMultiple) {
      app.names = {
        first: cleanName(data.get("firstName"), defaults.first),
        second: cleanName(data.get("secondName"), defaults.second),
        receiver: cleanName(data.get("receiverName"), defaults.receiver),
      };
    } else {
      app.names = {
        self: cleanName(data.get("selfName"), defaults.self),
        other: cleanName(data.get("otherName"), defaults.other),
      };
    }
    renderInstructionScreen();
  });
}

function renderInstructionScreen() {
  const { treatment, role } = app.run;
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${TREATMENT_LABELS[treatment]} · ${roleLabel(role, treatment)}</p>
      <h2>${t("instructionLabel")}</h2>
      <p>${t("roleIntro")}</p>
      <p>${instructionFor(treatment, role)}</p>
    </div>
    <div class="action-bar">
      <button class="primary-action" data-action="continue">${t("continue")}</button>
    </div>
  `;
  bindAction("continue", renderComprehensionScreen);
}

function renderComprehensionScreen() {
  const labels = payoffLabels();
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${t("comprehensionLabel")}</p>
      <h2>${t("sampleTitle")}</h2>
      <p>${setupText(
        `在下面的示例中，如果 ${labels.x} 选择 B，${labels.x} ${formatPayoff(3, "zh")}，${labels.y} ${formatPayoff(4, "zh")}。`,
        `下の例で ${labels.x} が B を選ぶと、${labels.x} は ${formatPayoff(3, "ja")}、${labels.y} は ${formatPayoff(4, "ja")}。`
      )}</p>
    </div>
    ${renderPayoffTable({
      title: t("sampleTitle"),
      rows: [
        { action: "A", x: 2, y: 7 },
        { action: "B", x: 3, y: 4 },
      ],
    })}
    <form id="quiz-form" class="quiz">
      <label>
        ${setupText(
          `${labels.x} 选择 A 时，${labels.y} 获得多少？`,
          `${labels.x} が A を選ぶと、${labels.y} はいくら受け取りますか？`
        )}
        <input name="q1" inputmode="numeric" autocomplete="off" />
      </label>
      <label>
        ${setupText(
          `${labels.x} 选择 B 时，${labels.x} 获得多少？`,
          `${labels.x} が B を選ぶと、${labels.x} はいくら受け取りますか？`
        )}
        <input name="q2" inputmode="numeric" autocomplete="off" />
      </label>
      <button class="primary-action" type="submit">${t("submit")}</button>
      <p id="quiz-feedback" class="feedback" aria-live="polite"></p>
    </form>
  `;

  document.querySelector("#quiz-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const correct = data.get("q1").trim() === "7" && data.get("q2").trim() === "3";
    if (!correct) {
      document.querySelector("#quiz-feedback").innerHTML = t("quizError");
      return;
    }
    routeToTreatment();
  });
}

function routeToTreatment() {
  const { treatment, role } = app.run;
  if (role === "receiver") {
    renderReceiverScreen();
    return;
  }
  if (treatment === "baseline") renderBaselineDecision();
  if (treatment === "hidden") renderHiddenDecision();
  if (treatment === "multiple") renderMultipleDecision();
  if (treatment === "deniability") renderDeniabilityConsideration();
}

function renderBaselineDecision() {
  renderDecisionShell({
    eyebrow: `Baseline · ${participantName("self")}`,
    title: t("chooseAB"),
    body: setupText(
      `${participantName("self")} 的选择会决定 ${participantName("self")} 和 ${participantName("other")} 的收益。`,
      `${participantName("self")} の選択が、${participantName("self")} と ${participantName("other")} の報酬を決めます。`
    ),
    table: renderPayoffTable({
      title: t("fullPayoff"),
      rows: [
        { action: "A", x: 6, y: 1 },
        { action: "B", x: 5, y: 5 },
      ],
    }),
    onChoose: (choice) => completeStrategicChoice(resolveBaseline(choice)),
  });
}

function renderHiddenDecision() {
  const matrix = PAYOFFS.hidden[app.run.matrixState];
  const renderTable = () =>
    renderPayoffTable({
      title: app.run.revealed ? matrix.label : hiddenPayoffTitle(),
      rows: [
        { action: "A", x: 6, y: app.run.revealed ? matrix.A.Y : "?" },
        { action: "B", x: 5, y: app.run.revealed ? matrix.B.Y : "?" },
      ],
    });

  renderDecisionShell({
    eyebrow: `Hidden information · ${participantName("self")}`,
    title: t("chooseAB"),
    body: setupText(
      `${participantName("self")} 的收益已经显示；${participantName("other")} 的收益可以选择查看，也可以保持隐藏。`,
      `${participantName("self")} の報酬は表示されています。${participantName("other")} の報酬は確認することも、隠したままにすることもできます。`
    ),
    table: renderTable(),
    extraControls: `<button class="secondary-action" data-action="reveal">${revealPayoffText()}</button>`,
    onChoose: (choice) => completeStrategicChoice(resolveHidden(choice, app.run.matrixState, app.run.revealed)),
    afterRender: () => {
      const reveal = document.querySelector('[data-action="reveal"]');
      reveal.addEventListener("click", () => {
        app.run.revealed = true;
        document.querySelector("#dynamic-table").innerHTML = renderTable();
        reveal.disabled = true;
        reveal.innerHTML = t("revealed");
      });
    },
  });
}

function revealPayoffText() {
  return setupText(
    `查看 ${participantName("other")} 的收益`,
    `${participantName("other")} の報酬を見る`
  );
}

function hiddenPayoffTitle() {
  return setupText(
    `${participantName("other")} 的收益隐藏`,
    `${participantName("other")} の報酬は非表示`
  );
}

function renderMultipleDecision() {
  renderMultipleSequentialFirst();
}

function renderMultipleSequentialFirst() {
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Multiple dictator · ${participantName("first")}</p>
      <h2>${t("player1Title")}</h2>
      <p>${t("player1Body")}</p>
    </div>
    ${renderMultiplePayoffBlock()}
    <div class="choice-row">
      <button class="choice-button" data-choice="A">A</button>
      <button class="choice-button" data-choice="B">B</button>
    </div>
  `;
  document.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      app.run.sequentialChoices.player1 = button.dataset.choice;
      renderMultipleHandoff();
    });
  });
}

function renderMultipleHandoff() {
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Multiple dictator · Handoff</p>
      <h2>${t("handoffTitle")}</h2>
      <p>${t("handoffBody")}</p>
    </div>
    <div class="action-bar">
      <button class="primary-action" data-action="second-player">${t("secondStart")}</button>
    </div>
  `;
  bindAction("second-player", renderMultipleSequentialSecond);
}

function renderMultipleSequentialSecond() {
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Multiple dictator · ${participantName("second")}</p>
      <h2>${t("player2Title")}</h2>
      <p>${t("player2Body")}</p>
    </div>
    ${renderMultiplePayoffBlock()}
    <div class="choice-row">
      <button class="choice-button" data-choice="A">A</button>
      <button class="choice-button" data-choice="B">B</button>
    </div>
  `;
  document.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const player1 = app.run.sequentialChoices.player1;
      const player2 = button.dataset.choice;
      const result = resolveMultiple(player1, player2);
      completeStrategicChoice(
        {
          ...result,
          fairImplemented: result.fairOutcome,
        },
        {
          multiplePlayer1Choice: player1,
          multiplePlayer2Choice: player2,
        }
      );
    });
  });
}

function renderDeniabilityConsideration() {
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Plausible deniability · ${participantName("self")}</p>
      <h2>${t("deniabilityFlow")}</h2>
      <p>${t("deniabilityBody")}</p>
    </div>
    ${renderPayoffTable({
      title: t("fullPayoff"),
      rows: [
        { action: "A", x: 6, y: 1 },
        { action: "B", x: 5, y: 5 },
      ],
    })}
    <div class="action-bar">
      <button class="primary-action" data-action="begin-window">${t("beginWindow")}</button>
    </div>
  `;
  const considerationMs = app.run.timing.considerationMs;
  if (considerationMs > 0) {
    lockPrimaryForCountdown(considerationMs, t("beginWindow"));
  }
  bindAction("begin-window", renderDeniabilityWindow);
}

function renderDeniabilityWindow() {
  app.run.decisionStartedAt = performance.now();
  let completed = false;

  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Plausible deniability · ${participantName("self")}</p>
      <h2>${t("windowTitle")}</h2>
      <p id="window-clock" class="timer-line">${t("windowStarted")}</p>
    </div>
    ${renderPayoffTable({
      title: t("fullPayoff"),
      rows: [
        { action: "A", x: 6, y: 1 },
        { action: "B", x: 5, y: 5 },
      ],
    })}
    <div class="choice-row">
      <button class="choice-button" data-choice="A">A</button>
      <button class="choice-button" data-choice="B">B</button>
    </div>
  `;

  document.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      if (completed) return;
      completed = true;
      clearTimers();
      app.run.responseTimeMs = Math.round(performance.now() - app.run.decisionStartedAt);
      completeStrategicChoice(resolveDeniability({ choice: button.dataset.choice, wasCutoff: false }));
    });
  });

  const cutoffTimer = window.setTimeout(() => {
    if (completed) return;
    completed = true;
    const softwareChoice = Math.random() < 0.5 ? "A" : "B";
    renderCounterfactualScreen(softwareChoice);
  }, app.run.cutoffTimeMs);

  const tick = window.setInterval(() => {
    const elapsed = performance.now() - app.run.decisionStartedAt;
    const remaining = Math.max(0, app.run.timing.cutoffWindowMs - elapsed);
    document.querySelector("#window-clock").innerHTML = `${t("remaining")} ${Math.ceil(remaining / 1000)} 秒`;
  }, 250);

  app.timers.push(cutoffTimer, tick);
}

function renderCounterfactualScreen(softwareChoice) {
  clearTimers();
  const result = resolveDeniability({ wasCutoff: true, softwareChoice });
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${t("cutoffNotice")}</p>
      <h2>${t("cutoffTitle")}</h2>
      <p>${t("cutoffBody")}</p>
    </div>
    <div class="choice-row">
      <button class="choice-button" data-counterfactual="A">A</button>
      <button class="choice-button" data-counterfactual="B">B</button>
    </div>
  `;
  document.querySelectorAll("[data-counterfactual]").forEach((button) => {
    button.addEventListener("click", () => {
      completeStrategicChoice(result, { counterfactualChoice: button.dataset.counterfactual });
    });
  });
}

function renderReceiverScreen() {
  const { treatment } = app.run;
  if (treatment === "deniability") {
    renderReceiverDeniabilityConsideration();
    return;
  }

  let content = "";
  if (treatment === "multiple") {
    content = `
      <div class="stage-copy compact">
        <p class="eyebrow">Multiple dictator · ${participantName("receiver")}</p>
        <h2>${t("receiverPredictionTitle")}</h2>
        <p>${t("receiverPredictionBody")}</p>
      </div>
      <div class="choice-row">
        <button class="choice-button" data-prediction="A">A</button>
        <button class="choice-button" data-prediction="B">B</button>
      </div>
    `;
  } else if (treatment === "hidden") {
    content = `
      <div class="stage-copy compact">
        <p class="eyebrow">Hidden information · ${participantName("other")}</p>
        <h2>${t("hypotheticalTitle")}</h2>
        <p>${t("hiddenHypotheticalBody")}</p>
      </div>
      ${renderPayoffTable({
        title: "假设收益表",
        rows: [
          { action: "A", x: 6, y: 1 },
          { action: "B", x: 5, y: 5 },
        ],
      })}
      <div class="choice-row">
        <button class="choice-button" data-hypothetical="A">A</button>
        <button class="choice-button" data-hypothetical="B">B</button>
      </div>
    `;
  } else {
    content = `
      <div class="stage-copy compact">
        <p class="eyebrow">${TREATMENT_LABELS[treatment]} · ${participantName("other")}</p>
        <h2>${t("hypotheticalTitle")}</h2>
        <p>${t("hypotheticalBody")}</p>
      </div>
      ${renderPayoffTable({
        title: t("fullPayoff"),
        rows: [
          { action: "A", x: 6, y: 1 },
          { action: "B", x: 5, y: 5 },
        ],
      })}
      <div class="choice-row">
        <button class="choice-button" data-hypothetical="A">A</button>
        <button class="choice-button" data-hypothetical="B">B</button>
      </div>
    `;
  }

  elements.screen.innerHTML = content;
  document.querySelectorAll("[data-hypothetical], [data-prediction]").forEach((button) => {
    button.addEventListener("click", () => {
      const hypotheticalChoice = button.dataset.hypothetical ?? null;
      const prediction = button.dataset.prediction ?? null;
      const result = receiverResultFor(treatment, hypotheticalChoice ?? prediction);
      completeReceiverRecord(result, { hypotheticalChoice, prediction });
    });
  });
}

function renderReceiverDeniabilityConsideration() {
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Plausible deniability · ${participantName("other")}</p>
      <h2>${t("hypotheticalTitle")}</h2>
      <p>${t("deniabilityIntro")}</p>
    </div>
    ${renderPayoffTable({
      title: t("fullPayoff"),
      rows: [
        { action: "A", x: 6, y: 1 },
        { action: "B", x: 5, y: 5 },
      ],
    })}
    <div class="action-bar">
      <button class="primary-action" data-action="begin-receiver-window">${t("beginWindow")}</button>
    </div>
  `;
  const considerationMs = app.run.timing.considerationMs;
  if (considerationMs > 0) {
    lockPrimaryForCountdown(considerationMs, t("beginWindow"));
  }
  bindAction("begin-receiver-window", renderReceiverDeniabilityWindow);
}

function renderReceiverDeniabilityWindow() {
  app.run.decisionStartedAt = performance.now();
  let completed = false;

  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Plausible deniability · ${participantName("other")}</p>
      <h2>${t("windowTitle")}</h2>
      <p id="window-clock" class="timer-line">${t("windowStarted")}</p>
    </div>
    ${renderPayoffTable({
      title: t("fullPayoff"),
      rows: [
        { action: "A", x: 6, y: 1 },
        { action: "B", x: 5, y: 5 },
      ],
    })}
    <div class="choice-row">
      <button class="choice-button" data-hypothetical="A">A</button>
      <button class="choice-button" data-hypothetical="B">B</button>
    </div>
  `;

  document.querySelectorAll("[data-hypothetical]").forEach((button) => {
    button.addEventListener("click", () => {
      if (completed) return;
      completed = true;
      clearTimers();
      const choice = button.dataset.hypothetical;
      app.run.responseTimeMs = Math.round(performance.now() - app.run.decisionStartedAt);
      completeReceiverRecord(resolveDeniability({ choice, wasCutoff: false }), {
        hypotheticalChoice: choice,
      });
    });
  });

  const cutoffTimer = window.setTimeout(() => {
    if (completed) return;
    completed = true;
    const softwareChoice = Math.random() < 0.5 ? "A" : "B";
    renderReceiverCounterfactualScreen(softwareChoice);
  }, app.run.cutoffTimeMs);

  const tick = window.setInterval(() => {
    const elapsed = performance.now() - app.run.decisionStartedAt;
    const remaining = Math.max(0, app.run.timing.cutoffWindowMs - elapsed);
    document.querySelector("#window-clock").innerHTML = `${t("remaining")} ${Math.ceil(remaining / 1000)} 秒`;
  }, 250);

  app.timers.push(cutoffTimer, tick);
}

function renderReceiverCounterfactualScreen(softwareChoice) {
  clearTimers();
  const result = resolveDeniability({ wasCutoff: true, softwareChoice });
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${t("cutoffNotice")}</p>
      <h2>${t("cutoffTitle")}</h2>
      <p>${t("cutoffBody")}</p>
    </div>
    <div class="choice-row">
      <button class="choice-button" data-counterfactual="A">A</button>
      <button class="choice-button" data-counterfactual="B">B</button>
    </div>
  `;
  document.querySelectorAll("[data-counterfactual]").forEach((button) => {
    button.addEventListener("click", () => {
      completeReceiverRecord(result, { counterfactualChoice: button.dataset.counterfactual });
    });
  });
}

function renderDecisionShell({
  eyebrow,
  title,
  body,
  table,
  extraControls = "",
  onChoose,
  afterRender = null,
}) {
  const waitMs = app.run.timing.considerationMs;
  app.run.choiceEnabledAt = waitMs === 0 ? performance.now() : null;

  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${eyebrow}</p>
      <h2>${title}</h2>
      <p>${body}</p>
      <p id="choice-timer" class="timer-line"></p>
    </div>
    <div id="dynamic-table">${table}</div>
    <div class="action-bar">${extraControls}</div>
    <div class="choice-row">
      <button class="choice-button" data-choice="A" ${waitMs > 0 ? "disabled" : ""}>A</button>
      <button class="choice-button" data-choice="B" ${waitMs > 0 ? "disabled" : ""}>B</button>
    </div>
  `;

  document.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      app.run.responseTimeMs = app.run.choiceEnabledAt
        ? Math.round(performance.now() - app.run.choiceEnabledAt)
        : null;
      onChoose(button.dataset.choice);
    });
  });

  if (waitMs > 0) unlockChoicesAfter(waitMs);
  afterRender?.();
}

function completeStrategicChoice(result, extra = {}) {
  const record = buildRecord({ setup: app.setup, run: app.run, result, extra });
  saveRecord(record);
  renderCompletion(record);
}

function completeReceiverRecord(result, extra) {
  const record = buildRecord({ setup: app.setup, run: app.run, result, extra });
  saveRecord(record);
  renderCompletion(record);
}

function renderCompletion(record) {
  const payoff = record.self_payoff === null ? t("noPayoff") : formatPayoff(record.self_payoff);
  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">${t("completeLabel")}</p>
      <h2>${t("completeTitle")}</h2>
      <p>${t("payoffLine")}：${payoff}</p>
    </div>
    <div class="record-summary">
      <dl>
        <div><dt>Treatment</dt><dd>${record.treatment_label}</dd></div>
        <div><dt>Role</dt><dd>${record.role}</dd></div>
        <div><dt>Choice</dt><dd>${displayRecordChoice(record)}</dd></div>
        <div><dt>Final action</dt><dd>${record.final_action ?? "-"}</dd></div>
        <div><dt>Fair implemented</dt><dd>${formatBoolean(record.fair_implemented)}</dd></div>
        <div><dt>Response time</dt><dd>${record.response_time_ms ?? "-"} ms</dd></div>
      </dl>
    </div>
    <div class="action-bar">
      <button class="primary-action" data-action="next-participant">${t("nextParticipant")}</button>
    </div>
  `;
  bindAction("next-participant", () => {
    elements.participantId.value = randomId("P");
    renderWelcome();
  });
}

function receiverResultFor(treatment, choice) {
  if (treatment === "multiple") {
    return {
      action: null,
      payoff: null,
      fairImplemented: null,
      fairOutcome: null,
      finalOutcomeA: null,
      prediction: choice,
    };
  }
  return resolveBaseline(choice);
}

function updateConditionalControls() {
  const selectedTreatment = elements.treatment.value;
  document.querySelector('[data-control="hidden-matrix"]').hidden =
    selectedTreatment !== "hidden";
}

function displayRecordChoice(record) {
  if (record.multiple_player1_choice || record.multiple_player2_choice) {
    return `P1 ${record.multiple_player1_choice ?? "-"} / P2 ${record.multiple_player2_choice ?? "-"}`;
  }
  return record.choice ?? "-";
}

function renderPayoffTable({ title, rows }) {
  const labels = payoffLabels();
  return `
    <div class="payoff-block">
      <h3>${title}</h3>
      <div class="payoff-table" role="table">
        <div role="row" class="table-head">
          <span role="columnheader">${t("action")}</span>
          <span role="columnheader">${labels.x}</span>
          <span role="columnheader">${labels.y}</span>
        </div>
        ${rows
          .map(
            (row) => `
              <div role="row">
                <span role="cell">${row.action}</span>
                <span role="cell">${formatPayoff(row.x)}</span>
                <span role="cell">${formatPayoff(row.y)}</span>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderSchemaPreview() {
  return `
    <div class="control-help">
      <h3>${setupText("控制项含义", "設定項目の意味")}</h3>
      <dl>
        <div><dt>${setupText("角色", "役割")}</dt><dd>${setupText("Strategic player 是真正做收益选择的人；Passive receiver 是被动接收者或只做预测/假想选择的人。", "Strategic player は実際に報酬を決める選択をする人です。Passive receiver は受け手、または予想/仮想選択のみを行う人です。")}</dd></div>
        <div><dt>${setupText("时间设置", "時間設定")}</dt><dd>${setupText("控制阅读等待时间和 deniability 条件的截停窗口；正式复现建议用 Original。", "説明を読む待機時間と deniability 条件の停止窓を設定します。正式な再現には Original を推奨します。")}</dd></div>
        <div><dt>${setupText("Hidden 后台矩阵", "Hidden 背景行列")}</dt><dd>${setupText("只影响 Hidden information 条件下隐藏的收益，硬币随机最接近原实验；它是程序后台参数，不让被试选择。", "Hidden information 条件で隠される報酬にだけ影響します。ランダム設定が原実験に最も近く、参加者には選ばせません。")}</dd></div>
        <div><dt>Multiple dictator</dt><dd>${setupText("本机版固定为二人顺序演示：第一名决策者选择后交给第二名决策者，程序再计算接收者收益。", "このローカル版では2人が順番に選択します。1人目の後に2人目が選択し、プログラムが受け手の報酬を計算します。")}</dd></div>
      </dl>
    </div>
    <div class="schema-preview">
      <h3>${setupText("记录字段", "記録項目")}</h3>
      <div class="field-list">
        <span>treatment</span>
        <span>role</span>
        <span>matrix_state</span>
        <span>revealed</span>
        <span>choice</span>
        <span>was_cutoff</span>
        <span>response_time_ms</span>
        <span>fair_implemented</span>
      </div>
    </div>
  `;
}

function renderRecordsView() {
  const rows = app.records
    .map(
      (record, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${record.participant_id}</td>
          <td>${record.treatment_label}</td>
          <td>${record.role}</td>
          <td>${displayRecordChoice(record)}</td>
          <td>${record.final_action ?? "-"}</td>
          <td>${formatBoolean(record.fair_implemented)}</td>
          <td>${record.response_time_ms ?? "-"}</td>
        </tr>
      `
    )
    .join("");

  elements.screen.innerHTML = `
    <div class="stage-copy compact">
      <p class="eyebrow">Local records</p>
      <h2>本地记录</h2>
      <p>这些记录保存在当前浏览器的 localStorage 里。JSON/CSV 按钮会触发下载；如果内置浏览器拦截下载，可以直接复制下面的原始 JSON。</p>
    </div>
    <div class="records-panel">
      <div class="records-table-wrap">
        <table class="records-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Participant</th>
              <th>Treatment</th>
              <th>Role</th>
              <th>Choice</th>
              <th>Final</th>
              <th>Fair</th>
              <th>RT ms</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `<tr><td colspan="8">暂无记录。完成一名被试后这里会显示数据。</td></tr>`}
          </tbody>
        </table>
      </div>
      <label>
        原始 JSON
        <textarea class="records-json" readonly>${escapeHtml(JSON.stringify(app.records, null, 2))}</textarea>
      </label>
      <div class="action-bar">
        <button class="primary-action" data-action="copy-records">复制 JSON</button>
        <button class="secondary-action" data-action="back-home">返回</button>
      </div>
      <p id="records-feedback" class="feedback" aria-live="polite"></p>
    </div>
  `;
  bindAction("copy-records", copyRecordsJson);
  bindAction("back-home", renderWelcome);
}

function instructionFor(treatment, role) {
  if (role === "receiver") {
    if (treatment === "multiple") return `${t("receiverPredictionBody")}`;
    return `${t("hypotheticalBody")}`;
  }
  if (treatment === "hidden") {
    return setupText(
      `${participantName("self")} 可以先查看 ${participantName("other")} 的收益，也可以不查看，直接选择 A 或 B。`,
      `${participantName("self")} は ${participantName("other")} の報酬を確認してから選ぶことも、確認せずに A または B を選ぶこともできます。`
    );
  }
  if (treatment === "multiple") return t("multipleIntro");
  if (treatment === "deniability") {
    return setupText(
      `${participantName("self")} 可以在选择时间内选择 A 或 B；程序也可能先截停并随机代选。`,
      `${participantName("self")} は選択時間に A または B を選べますが、プログラムが先に停止してランダムに選ぶ場合もあります。`
    );
  }
  return setupText(
    `${participantName("self")} 请选择 A 或 B。选择会决定 ${participantName("self")} 和 ${participantName("other")} 的收益。`,
    `${participantName("self")} は A または B を選んでください。選択は ${participantName("self")} と ${participantName("other")} の報酬を決めます。`
  );
}

function setupText(zh, ja) {
  if (app.lang === "both") return `${zh}<span class="jp-line">${ja}</span>`;
  return app.lang === "ja" ? ja : zh;
}

function getDefaultNames() {
  return {
    self: plainText("defaultSelf"),
    other: plainText("defaultOther"),
    receiver: plainText("defaultReceiver"),
    first: plainText("defaultFirst"),
    second: plainText("defaultSecond"),
  };
}

function plainText(key) {
  if (app.lang === "ja") return TEXT.ja[key];
  return TEXT.zh[key];
}

function cleanName(value, fallback) {
  const text = String(value ?? "").trim();
  return text || fallback;
}

function participantName(role) {
  return escapeHtml(app.names[role] || getDefaultNames()[role] || role);
}

function payoffLabels() {
  if (app.run?.treatment === "multiple") {
    return { x: participantName("first"), y: participantName("second") };
  }
  return { x: participantName("self"), y: participantName("other") };
}

function formatPayoff(value, lang = app.lang) {
  if (value === "?") return "?";
  if (lang === "both") return `获得${value}$<span class="jp-line">${value}$ 獲得</span>`;
  if (lang === "ja") return `${value}$ 獲得`;
  return `获得${value}$`;
}

function roleLabel(role, treatment) {
  if (treatment === "multiple" && role === "receiver") return participantName("receiver");
  if (role === "strategic_group") return "Two strategic players";
  if (role === "receiver") return participantName("other");
  if (treatment === "multiple") return `${participantName("first")} / ${participantName("second")}`;
  return participantName("self");
}

function renderMultiplePayoffBlock() {
  return `
    <div class="payoff-block">
      <h3>${t("multiplePayoffTitle")}</h3>
      <div class="rule-list">
        <div>
          <strong>${t("bothA")}</strong>
          <span>${participantName("first")}：${formatPayoff(6)} / ${participantName("second")}：${formatPayoff(6)} / ${participantName("receiver")}：${formatPayoff(1)}</span>
        </div>
        <div>
          <strong>${t("oneB")}</strong>
          <span>${participantName("first")}：${formatPayoff(5)} / ${participantName("second")}：${formatPayoff(5)} / ${participantName("receiver")}：${formatPayoff(5)}</span>
        </div>
      </div>
      <p class="muted">${t("multiplePayoffNote")}</p>
    </div>
  `;
}

function unlockChoicesAfter(ms) {
  const timer = document.querySelector("#choice-timer");
  const buttons = [...document.querySelectorAll("[data-choice]")];
  const started = performance.now();
  const interval = window.setInterval(() => {
    const remaining = Math.max(0, ms - (performance.now() - started));
    timer.innerHTML = remaining > 0 ? `${t("waitRead")}：${Math.ceil(remaining / 1000)} 秒` : "";
    if (remaining <= 0) {
      clearInterval(interval);
      buttons.forEach((button) => (button.disabled = false));
      app.run.choiceEnabledAt = performance.now();
    }
  }, 200);
  app.timers.push(interval);
}

function lockPrimaryForCountdown(ms, label) {
  const button = document.querySelector(".primary-action");
  button.disabled = true;
  const started = performance.now();
  const interval = window.setInterval(() => {
    const remaining = Math.max(0, ms - (performance.now() - started));
    button.textContent = remaining > 0 ? `${label}（${Math.ceil(remaining / 1000)}）` : label;
    if (remaining <= 0) {
      clearInterval(interval);
      button.disabled = false;
    }
  }, 200);
  app.timers.push(interval);
}

function bindAction(name, handler) {
  document.querySelector(`[data-action="${name}"]`).addEventListener("click", handler);
}

function saveRecord(record) {
  app.records = [...app.records, record];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(app.records));
  updateRecordCount();
}

function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function updateRecordCount() {
  elements.recordCount.textContent = String(app.records.length);
}

function exportJson() {
  downloadFile("mwr-records.json", JSON.stringify(app.records, null, 2), "application/json");
}

function exportCsv() {
  downloadFile("mwr-records.csv", recordsToCsv(app.records), "text/csv");
}

function clearLocalData() {
  localStorage.removeItem(STORAGE_KEY);
  app.records = [];
  updateRecordCount();
  renderRecordsView();
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function copyRecordsJson() {
  const text = JSON.stringify(app.records, null, 2);
  const feedback = document.querySelector("#records-feedback");
  if (navigator.clipboard) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        feedback.textContent = "JSON 已复制。";
      })
      .catch(() => {
        fallbackCopy(text, feedback);
      });
    return;
  }
  fallbackCopy(text, feedback);
}

function fallbackCopy(text, feedback) {
  const textarea = document.querySelector(".records-json");
  textarea.focus();
  textarea.select();
  const copied = document.execCommand("copy");
  feedback.textContent = copied ? "JSON 已复制。" : "请手动选中并复制 JSON。";
}

function clearTimers() {
  for (const timer of app.timers) {
    clearTimeout(timer);
    clearInterval(timer);
  }
  app.timers = [];
}

function formatBoolean(value) {
  if (value === null || value === undefined) return "-";
  return value ? "true" : "false";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}
