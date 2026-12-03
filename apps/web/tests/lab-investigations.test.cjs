const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const typescript = require("typescript");

const previous = require.extensions[".ts"];
require.extensions[".ts"] = (module, filename) => {
  const input = fs.readFileSync(filename, "utf8");
  const { outputText } = typescript.transpileModule(input, {
    fileName: filename,
    compilerOptions: { module: typescript.ModuleKind.CommonJS, esModuleInterop: true },
  });
  module._compile(outputText, filename);
};

const { getInvestigation, gradeInvestigation, publicInvestigation } = require("../data/labInvestigations/grading.ts");
if (previous) require.extensions[".ts"] = previous;
else delete require.extensions[".ts"];

const profiles = require("../data/linuxLabProfiles.json");

const fullSubmission = (mission) => mission.checks.map((check) => ({
  id: check.id, value: String(check.answer), proof: check.proof?.row,
}));

test("les Labs 02 à 29 ont des pièces lisibles et des références de preuve vérifiables", () => {
  for (let id = 2; id <= 29; id++) {
    const mission = getInvestigation(id);
    assert.ok(mission, `Mission ${id} manquante`);
    assert.equal(mission.labId, id);
    assert.ok(mission.steps.length >= 2, `Parcours du Lab ${id} incomplet`);
    assert.ok(mission.checks.length >= 3, `Contrôles du Lab ${id} incomplets`);
    assert.equal(new Set(mission.checks.map((check) => check.id)).size, mission.checks.length);
    assert.ok(mission.checks.some((check) => check.proof), `Aucune preuve demandée au Lab ${id}`);
    assert.equal(new Set(mission.evidence.map((file) => file.name)).size, mission.evidence.length);
    for (const file of mission.evidence) {
      assert.match(file.name, /^[\w.-]+\.csv$/i);
      assert.ok(file.rows.length > 1 && file.columns.length > 1);
      assert.equal(new Set(file.columns).size, file.columns.length);
      assert.equal(new Set(file.rows.map(([reference]) => reference)).size, file.rows.length);
      for (const row of file.rows) assert.equal(row.length, file.columns.length, `Format du fichier ${file.name}`);
    }
    for (const { proof } of mission.checks) {
      if (!proof) continue;
      const file = mission.evidence.find((item) => item.name === proof.file);
      assert.ok(file?.rows.some(([row]) => row === proof.row), `Preuve manquante dans le Lab ${id}`);
    }
    assert.equal(gradeInvestigation(mission, fullSubmission(mission)).passed, true);
    assert.equal(gradeInvestigation(mission, []).passed, false);
    for (const check of publicInvestigation(mission).checks) {
      assert.equal("answer" in check || "explanation" in check || "proof" in check, false);
    }
  }
  assert.equal(getInvestigation(1), undefined);
  assert.equal(getInvestigation(30), undefined);
});

test("la correction demande le bon résultat et la ligne qui le prouve", () => {
  const mission = getInvestigation(2);
  const entries = fullSubmission(mission);
  const max = entries.find((entry) => entry.id === "max");
  max.value = "31,0";
  assert.equal(gradeInvestigation(mission, entries).passed, true);
  max.proof = "V05";
  const wrongProof = gradeInvestigation(mission, entries);
  assert.equal(wrongProof.passed, false);
  assert.match(wrongProof.checks.find((check) => check.id === "max").feedback, /ligne/);
  max.proof = "V04";
  max.value = "31 km/h";
  assert.equal(gradeInvestigation(mission, entries).passed, false);
});

test("les séries du combiné et les pièces Ubuntu des Labs 02 et 03 correspondent exactement", () => {
  for (const id of [2, 3]) {
    const profile = profiles[id];
    const capture = getInvestigation(id).evidence[0];
    assert.deepEqual(capture.columns, profile.columns);
    assert.deepEqual(capture.rows, profile.rows.map((row) => row.map(String)));
    assert.deepEqual(profile.rows, profile.samples.map((sample) => [
      sample.row, sample.time, sample.speed, sample.rpm, id === 2 ? sample.referenceSpeed : sample.delay,
    ]));
    assert.equal(profile.samples[0].speed, 0);
    assert.equal(profile.samples[0].rpm, 0);
  }
});
