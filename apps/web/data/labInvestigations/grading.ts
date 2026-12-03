import { missions02to03 } from "./missions02to03";
import { missions04to15 } from "./missions04to15";
import { missions16to29 } from "./missions16to29";
import type {
  InvestigationCheck,
  InvestigationResult,
  LabInvestigation,
  PublicInvestigation,
  SubmittedCheck,
} from "./types";

const cases = new Map([...missions02to03, ...missions04to15, ...missions16to29].map((mission) => [mission.labId, mission]));

export function getInvestigation(id: number): LabInvestigation | undefined {
  return cases.get(id);
}

export function publicInvestigation(mission: LabInvestigation): PublicInvestigation {
  return {
    ...mission,
    checks: mission.checks.map(({ id, prompt, hint, answer, unit, proof }) => ({
      id, prompt, hint, unit, numeric: typeof answer === "number", proofFile: proof?.file,
    })),
  };
}

function normalized(value: string) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
}

function answerMatches(check: InvestigationCheck, value: string) {
  if (typeof check.answer === "string") {
    return [check.answer, ...(check.aliases ?? [])].some((answer) => normalized(answer) === normalized(value));
  }
  const number = value.trim().replace(",", ".");
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(number)) return false;
  return Math.abs(Number(number) - check.answer) <= (check.tolerance ?? 0) + 1e-9;
}

export function gradeInvestigation(mission: LabInvestigation, entries: SubmittedCheck[]): InvestigationResult {
  const submitted = new Map(entries.map((entry) => [entry.id, entry]));
  const checks = mission.checks.map((check) => {
    const entry = submitted.get(check.id);
    if (!entry?.value.trim()) return { id: check.id, correct: false, feedback: "Renseigne ton résultat." };
    if (!answerMatches(check, entry.value)) {
      return { id: check.id, correct: false, feedback: "Résultat à revoir. Utilise l’indice et reprends la pièce de preuve." };
    }
    if (check.proof && entry.proof !== check.proof.row) {
      return { id: check.id, correct: false, feedback: "Le résultat est correct. Sélectionne la ligne qui permet de le justifier." };
    }
    return { id: check.id, correct: true, feedback: check.explanation };
  });
  return { passed: checks.length > 0 && checks.every((check) => check.correct), checks };
}
