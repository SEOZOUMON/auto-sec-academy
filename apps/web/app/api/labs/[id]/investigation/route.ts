import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { memberCookie, memberFromCookie } from "../../../../../lib/memberSession";
import { getInvestigation, gradeInvestigation, publicInvestigation } from "../../../../../data/labInvestigations/grading";
import type { SubmittedCheck } from "../../../../../data/labInvestigations/types";

type Context = { params: Promise<{ id: string }> };

async function isMember() {
  return Boolean(memberFromCookie((await cookies()).get(memberCookie)?.value));
}

function unauthenticated() {
  return NextResponse.json({ error: "Connecte-toi pour accéder à la mission." }, {
    status: 401, headers: { "Cache-Control": "private, no-store" },
  });
}

async function lookup(context: Context) {
  const { id } = await context.params;
  return /^\d+$/.test(id) ? getInvestigation(Number(id)) : undefined;
}

function missing() {
  return NextResponse.json({ error: "Ce laboratoire ne possède pas de mission d’analyse." }, { status: 404 });
}

function invalid() {
  return NextResponse.json({ error: "Les réponses envoyées ne correspondent pas à la mission." }, { status: 400 });
}

function isEntry(value: unknown): value is SubmittedCheck {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<SubmittedCheck>;
  return typeof entry.id === "string" && entry.id.length <= 60 &&
    typeof entry.value === "string" && entry.value.length <= 160 &&
    (entry.proof === undefined || (typeof entry.proof === "string" && entry.proof.length <= 100));
}

export async function GET(_request: Request, context: Context) {
  if (!(await isMember())) return unauthenticated();
  const mission = await lookup(context);
  return mission ? NextResponse.json(publicInvestigation(mission)) : missing();
}

export async function POST(request: Request, context: Context) {
  if (!(await isMember())) return unauthenticated();
  const mission = await lookup(context);
  if (!mission) return missing();

  let entries: unknown;
  try {
    const input = await request.text();
    if (input.length > 8_192) return invalid();
    entries = JSON.parse(input);
  } catch {
    return invalid();
  }

  const allowed = new Set(mission.checks.map(({ id }) => id));
  if (!Array.isArray(entries) || entries.length > allowed.size || !entries.every(isEntry)) return invalid();
  const ids = new Set(entries.map(({ id }) => id));
  if (ids.size !== entries.length || [...ids].some((id) => !allowed.has(id))) return invalid();

  return NextResponse.json(gradeInvestigation(mission, entries));
}
