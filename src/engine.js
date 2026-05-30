(function defineMwrEngine(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.MWREngine = api;
})(globalThis, function createMwrEngine() {
const TREATMENTS = Object.freeze(["baseline", "hidden", "multiple", "deniability"]);

const TREATMENT_LABELS = Object.freeze({
  baseline: "Baseline",
  hidden: "Hidden information",
  multiple: "Multiple dictator",
  deniability: "Plausible deniability",
});

const PAYOFFS = Object.freeze({
  baseline: {
    A: { X: 6, Y: 1 },
    B: { X: 5, Y: 5 },
  },
  hidden: {
    matrix1: {
      label: "Matrix 1：冲突利益",
      A: { X: 6, Y: 1 },
      B: { X: 5, Y: 5 },
    },
    matrix2: {
      label: "Matrix 2：利益一致",
      A: { X: 6, Y: 5 },
      B: { X: 5, Y: 1 },
    },
  },
});

const TIMING_PRESETS = Object.freeze({
  pilot: { considerationMs: 5000, cutoffWindowMs: 10000 },
  original: { considerationMs: 60000, cutoffWindowMs: 10000 },
  fast: { considerationMs: 0, cutoffWindowMs: 5000 },
});

const CUTOFF_SECOND_WEIGHTS = Object.freeze([
  [1, 0.000032],
  [2, 0.00135],
  [3, 0.0214],
  [4, 0.1359],
  [5, 0.3413],
  [6, 0.3413],
  [7, 0.1359],
  [8, 0.0214],
  [9, 0.00135],
  [10, 0.000032],
]);

function randomId(prefix, random = Math.random, now = new Date()) {
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = Math.floor(random() * 36 ** 5)
    .toString(36)
    .padStart(5, "0")
    .toUpperCase();
  return `${prefix}-${date}-${suffix}`;
}

function chooseTreatment(mode, random = Math.random) {
  if (mode && mode !== "random") return mode;
  return TREATMENTS[Math.floor(random() * TREATMENTS.length)];
}

function chooseRole(treatment, mode, random = Math.random) {
  if (mode === "strategic" || mode === "receiver") return mode;
  if (treatment === "multiple") return random() < 2 / 3 ? "strategic" : "receiver";
  return random() < 0.5 ? "strategic" : "receiver";
}

function chooseHiddenMatrix(mode, random = Math.random) {
  if (mode === "matrix1" || mode === "matrix2") return mode;
  return random() < 0.5 ? "matrix1" : "matrix2";
}

function drawCutoffSecond(random = Math.random) {
  const total = CUTOFF_SECOND_WEIGHTS.reduce((sum, [, weight]) => sum + weight, 0);
  let cursor = random() * total;
  for (const [second, weight] of CUTOFF_SECOND_WEIGHTS) {
    cursor -= weight;
    if (cursor <= 0) return second;
  }
  return 10;
}

function scaledCutoffMs(cutoffSecond, cutoffWindowMs) {
  return Math.round((cutoffSecond / 10) * cutoffWindowMs);
}

function resolveBaseline(choice) {
  return {
    choice,
    action: choice,
    payoff: PAYOFFS.baseline[choice],
    fairImplemented: choice === "B",
    fairOutcome: choice === "B",
    finalOutcomeA: choice === "A",
  };
}

function resolveHidden(choice, matrixState, revealed) {
  const matrix = PAYOFFS.hidden[matrixState];
  const yPayoff = matrix[choice].Y;
  return {
    choice,
    action: choice,
    payoff: matrix[choice],
    fairImplemented: yPayoff === 5,
    fairOutcome: yPayoff === 5,
    finalOutcomeA: choice === "A",
    revealed: Boolean(revealed),
  };
}

function resolveMultiple(choice, counterpartChoice) {
  const bothA = choice === "A" && counterpartChoice === "A";
  const payoff = bothA
    ? { self: 6, counterpart: 6, receiver: 1 }
    : { self: 5, counterpart: 5, receiver: 5 };
  return {
    choice,
    action: choice,
    counterpartChoice,
    payoff,
    fairImplemented: choice === "B",
    fairOutcome: !bothA,
    finalOutcomeA: bothA,
  };
}

function resolveDeniability({ choice, wasCutoff, softwareChoice }) {
  const action = wasCutoff ? softwareChoice : choice;
  const baseline = resolveBaseline(action);
  return {
    ...baseline,
    action,
    choice: choice ?? null,
    softwareChoice: softwareChoice ?? null,
    wasCutoff: Boolean(wasCutoff),
    fairImplemented: !wasCutoff && choice === "B",
  };
}

function buildRecord({
  setup,
  run,
  result,
  extra = {},
  now = new Date(),
}) {
  return {
    timestamp: now.toISOString(),
    participant_id: setup.participantId,
    session_id: setup.sessionId,
    group_id: run.groupId,
    treatment: run.treatment,
    treatment_label: TREATMENT_LABELS[run.treatment],
    role: run.role,
    matrix_state: run.matrixState ?? null,
    revealed: run.revealed ?? null,
    choice: result.choice ?? null,
    final_action: result.action ?? null,
    counterpart_choice: result.counterpartChoice ?? null,
    was_cutoff: result.wasCutoff ?? false,
    cutoff_second: run.cutoffSecond ?? null,
    cutoff_time_ms: run.cutoffTimeMs ?? null,
    software_choice: result.softwareChoice ?? null,
    response_time_ms: run.responseTimeMs ?? null,
    hypothetical_choice: extra.hypotheticalChoice ?? null,
    prediction: extra.prediction ?? null,
    counterfactual_choice: extra.counterfactualChoice ?? null,
    multiple_player1_choice: extra.multiplePlayer1Choice ?? null,
    multiple_player2_choice: extra.multiplePlayer2Choice ?? null,
    self_payoff: normalizePayoff(result.payoff, run.role).self,
    other_payoff: normalizePayoff(result.payoff, run.role).other,
    receiver_payoff: normalizePayoff(result.payoff, run.role).receiver,
    fair_implemented: result.fairImplemented ?? null,
    fair_outcome: result.fairOutcome ?? result.fairImplemented ?? null,
    final_outcome_A: result.finalOutcomeA ?? null,
  };
}

function recordsToCsv(records) {
  if (!records.length) return "";
  const headers = Object.keys(records[0]);
  const lines = records.map((record) =>
    headers.map((header) => csvEscape(record[header])).join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

function normalizePayoff(payoff, role) {
  if (!payoff) return { self: null, other: null, receiver: null };
  if ("X" in payoff) {
    return role === "receiver"
      ? { self: payoff.Y, other: payoff.X, receiver: payoff.Y }
      : { self: payoff.X, other: payoff.Y, receiver: payoff.Y };
  }
  return {
    self: payoff.self ?? null,
    other: payoff.counterpart ?? null,
    receiver: payoff.receiver ?? null,
  };
}

function csvEscape(value) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (!/[",\n]/.test(text)) return text;
  return `"${text.replaceAll('"', '""')}"`;
}

return {
  PAYOFFS,
  TIMING_PRESETS,
  TREATMENTS,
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
};
});
