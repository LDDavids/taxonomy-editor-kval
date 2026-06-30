/**
 * paperTaxonomyEval.js – Pārbauda atsevišķa taksonomijas elementa sasaisti ar rakstu
 * 
 */

async function evaluatePaperTaxonomyFromPdf({ paperId, taxonomyId, pdf }) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  const res = await fetch(`${API}/papers/taxonomy-evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paperId, taxonomyId, pdfBase64, pdfName: pdf.name })
  });
  const bodyText = await res.text();
  let evaluation = {};
  try {
    evaluation = bodyText ? JSON.parse(bodyText) : {};
  } catch (err) {
    const preview = bodyText.trim().slice(0, 120) || res.statusText;
    throw new Error(`Serveris neatgrieza JSON atbildi (${res.status}). Pārstartē/pārbūvē serveri. Atbilde: ${preview}`);
  }
  console.log("--- AI taxonomy evaluation prompt start ---");
  console.log(evaluation.debugPrompt || "AI prompts netika izveidots.");
  console.log("--- AI taxonomy evaluation prompt end ---");
  if (!res.ok) throw new Error(evaluation.error || `AI taxonomy pārbaude neizdevās (${res.status}).`);
  return evaluation;
}

async function parseJsonResponse(res) {
  const bodyText = await res.text();
  try {
    return bodyText ? JSON.parse(bodyText) : {};
  } catch (err) {
    const preview = bodyText.trim().slice(0, 120) || res.statusText;
    throw new Error(`Serveris neatgrieza JSON atbildi (${res.status}). Pārstartē/pārbūvē serveri. Atbilde: ${preview}`);
  }
}

async function evaluatePaperTaxonomyTwoStageFromPdf({ paperId, pdf, onStageChange } = {}) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  onStageChange?.({ stage: 1, status: "running" });

  const candidateRes = await fetch(`${API}/papers/taxonomy-two-stage-candidates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paperId, pdfBase64, pdfName: pdf.name })
  });
  const candidateStage = await parseJsonResponse(candidateRes);
  console.log("--- AI taxonomy stage 1 prompt start ---");
  console.log(candidateStage.debugPrompt || "AI 1. soļa prompts netika izveidots.");
  console.log("--- AI taxonomy stage 1 prompt end ---");
  onStageChange?.({ stage: 1, status: "done", result: candidateStage });
  if (!candidateRes.ok) throw new Error(candidateStage.error || `AI taxonomy 1. solis neizdevās (${candidateRes.status}).`);

  const candidateIds = Array.isArray(candidateStage.candidateTaxonomyIds) ? candidateStage.candidateTaxonomyIds : [];
  if (!candidateStage.paperMatchesPdf || candidateIds.length === 0) {
    return {
      ...candidateStage,
      evaluations: [],
      debugPrompts: {
        candidatePrompt: candidateStage.debugPrompt || ""
      }
    };
  }

  onStageChange?.({ stage: 2, status: "running", result: candidateStage });
  const detailRes = await fetch(`${API}/papers/taxonomy-two-stage-details`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paperId, pdfBase64, pdfName: pdf.name, candidateTaxonomyIds: candidateIds })
  });
  const detailStage = await parseJsonResponse(detailRes);
  console.log("--- AI taxonomy stage 2 prompt start ---");
  console.log(detailStage.debugPrompt || "AI 2. soļa prompts netika izveidots.");
  console.log("--- AI taxonomy stage 2 prompt end ---");
  onStageChange?.({ stage: 2, status: "done", result: detailStage });
  if (!detailRes.ok) throw new Error(detailStage.error || `AI taxonomy 2. solis neizdevās (${detailRes.status}).`);

  return {
    ...candidateStage,
    ...detailStage,
    titleMatchesSelectedPaper: candidateStage.titleMatchesSelectedPaper && detailStage.titleMatchesSelectedPaper !== false,
    pdfTitle: detailStage.pdfTitle || candidateStage.pdfTitle || "",
    paperMatchesPdf: Boolean(candidateStage.paperMatchesPdf) && detailStage.paperMatchesPdf !== false,
    stageOneNotes: candidateStage.stageOneNotes,
    debugPrompts: {
      candidatePrompt: candidateStage.debugPrompt || "",
      detailPrompt: detailStage.debugPrompt || ""
    }
  };
}
