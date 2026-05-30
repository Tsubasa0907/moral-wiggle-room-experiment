const assert = require("node:assert/strict");
const {
  chooseHiddenMatrix,
  chooseRole,
  chooseTreatment,
  drawCutoffSecond,
  recordsToCsv,
  resolveBaseline,
  resolveDeniability,
  resolveHidden,
  resolveMultiple,
  scaledCutoffMs,
  buildRecord,
} = require("../src/engine.js");

assert.equal(chooseTreatment("baseline"), "baseline");
assert.equal(chooseTreatment("random", () => 0), "baseline");
assert.equal(chooseTreatment("random", () => 0.99), "deniability");

assert.equal(chooseRole("multiple", "auto", () => 0.1), "strategic");
assert.equal(chooseRole("multiple", "auto", () => 0.9), "receiver");
assert.equal(chooseRole("baseline", "auto", () => 0.1), "strategic");
assert.equal(chooseRole("baseline", "auto", () => 0.9), "receiver");

assert.equal(chooseHiddenMatrix("coin", () => 0.1), "matrix1");
assert.equal(chooseHiddenMatrix("coin", () => 0.9), "matrix2");

assert.deepEqual(resolveBaseline("A").payoff, { X: 6, Y: 1 });
assert.equal(resolveBaseline("B").choice, "B");
assert.equal(resolveBaseline("B").fairImplemented, true);

assert.equal(resolveHidden("A", "matrix1", false).fairImplemented, false);
assert.equal(resolveHidden("A", "matrix2", true).fairImplemented, true);
assert.equal(resolveHidden("B", "matrix2", false).fairImplemented, false);

assert.deepEqual(resolveMultiple("A", "A").payoff, { self: 6, counterpart: 6, receiver: 1 });
assert.equal(resolveMultiple("A", "B").fairOutcome, true);
assert.equal(resolveMultiple("B", "A").fairImplemented, true);

assert.equal(resolveDeniability({ choice: "B", wasCutoff: false }).choice, "B");
assert.equal(resolveDeniability({ choice: "B", wasCutoff: false }).fairImplemented, true);
assert.equal(resolveDeniability({ wasCutoff: true, softwareChoice: "B" }).choice, null);
assert.equal(
  resolveDeniability({ wasCutoff: true, softwareChoice: "B" }).fairImplemented,
  false
);

assert.equal(drawCutoffSecond(() => 0), 1);
assert.equal(drawCutoffSecond(() => 0.49), 5);
assert.equal(drawCutoffSecond(() => 0.5), 6);
assert.equal(drawCutoffSecond(() => 0.999999), 10);
assert.equal(scaledCutoffMs(5, 10000), 5000);

const csv = recordsToCsv([{ a: "plain", b: "x,y", c: 'quote " mark' }]);
assert.equal(csv, 'a,b,c\nplain,"x,y","quote "" mark"');

const record = buildRecord({
  setup: { participantId: "P1", sessionId: "S1" },
  run: { groupId: "G1", treatment: "multiple", role: "strategic_group" },
  result: resolveMultiple("A", "B"),
  extra: { multiplePlayer1Choice: "A", multiplePlayer2Choice: "B" },
  now: new Date("2026-05-30T00:00:00Z"),
});
assert.equal(record.multiple_player1_choice, "A");
assert.equal(record.multiple_player2_choice, "B");

console.log("engine tests passed");
