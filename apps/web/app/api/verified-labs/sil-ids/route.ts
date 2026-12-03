import { NextResponse } from "next/server";
import { evaluateSilThreshold, gradeSilIds, isSilIdsAnswer, silIdsScenario } from "../../../../data/silIdsScenario";
import { getAssessmentClients } from "../../../../lib/verifiedAssessments";

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Connecte-toi pour créer une preuve." }, { status: 401 });

  const clients = getAssessmentClients();
  if (!clients) {
    return NextResponse.json({ error: "La vérification serveur n’est pas configurée." }, { status: 503 });
  }

  const { authClient, storageClient } = clients;
  const { data: { user }, error: sessionError } = await authClient.auth.getUser(token);
  if (sessionError || !user || user.is_anonymous) {
    return NextResponse.json({ error: "Connecte-toi avec ton compte pour créer une preuve." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  if (payload?.version !== silIdsScenario.version || !isSilIdsAnswer(payload?.answer)) {
    return NextResponse.json({ error: "Soumission invalide. Recharge le TP et réessaie." }, { status: 400 });
  }

  const answer = payload.answer;
  if (!Object.values(gradeSilIds(answer)).every(Boolean)) {
    return NextResponse.json({ error: "Les critères de validation ne sont pas atteints." }, { status: 422 });
  }

  const identity = {
    user_id: user.id,
    scenario_id: silIdsScenario.id,
    scenario_version: silIdsScenario.version,
  };
  const { error: writeError } = await storageClient.from("verified_lab_results")
    .upsert({
      ...identity,
      evidence: { threshold: answer.threshold, ...evaluateSilThreshold(answer.threshold) },
    }, { onConflict: "user_id,scenario_id,scenario_version", ignoreDuplicates: true });
  if (writeError) {
    return NextResponse.json({ error: "La preuve n’a pas pu être enregistrée." }, { status: 503 });
  }

  const { data: proof, error: readError } = await storageClient.from("verified_lab_results")
    .select("proof_id").match(identity).single();
  if (readError || !proof) {
    return NextResponse.json({ error: "La preuve n’a pas pu être chargée." }, { status: 503 });
  }

  return NextResponse.json({ path: `/verifier/${proof.proof_id}` });
}
