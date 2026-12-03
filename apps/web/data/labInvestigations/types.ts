export type EvidenceFile = {
  name: string;
  description: string;
  columns: string[];
  rows: string[][];
};

export type InvestigationCheck = {
  id: string;
  prompt: string;
  hint: string;
  explanation: string;
  answer: number | string;
  unit?: string;
  tolerance?: number;
  aliases?: string[];
  proof?: { file: string; row: string };
};

export type LabInvestigation = {
  labId: number;
  title: string;
  brief: string;
  steps: string[];
  deliverable: string;
  evidence: EvidenceFile[];
  checks: InvestigationCheck[];
};

export type PublicInvestigationCheck = Pick<InvestigationCheck, "id" | "prompt" | "hint" | "unit"> & {
  numeric: boolean;
  proofFile?: string;
};

export type PublicInvestigation = Omit<LabInvestigation, "checks"> & { checks: PublicInvestigationCheck[] };

export type SubmittedCheck = { id: string; value: string; proof?: string };

export type InvestigationResult = {
  passed: boolean;
  checks: { id: string; correct: boolean; feedback: string }[];
};
