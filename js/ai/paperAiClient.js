/**
 * paperAiClient.js — pārlūka puses API izsaukumi paper PDF AI analīzei.
 */

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Neizdevās nolasīt PDF failu."));
    reader.readAsDataURL(file);
  });
}

async function parseAiJsonResponse(res, label) {
  const bodyText = await res.text();
  try {
    return bodyText ? JSON.parse(bodyText) : {};
  } catch (err) {
    const preview = bodyText.trim().slice(0, 160) || res.statusText;
    throw new Error(`${label} neatgrieza JSON (${res.status}). Pārstartē serveri un pārbaudi API maršrutu. Atbilde: ${preview}`);
  }
}

async function suggestPaperFromPdf({ title = "", url = "", pdf, existingTaxonomyIds = [], existingMethodIds = [] }) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  const res = await fetch(`${API}/papers/ai-suggest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, url, pdfBase64, pdfName: pdf.name, existingTaxonomyIds, existingMethodIds })
  });
  const suggestion = await parseAiJsonResponse(res, "AI ieteikuma pieprasījums");
  console.log("--- AI paper prompt start ---");
  console.log(suggestion.debugPrompt || "AI prompts netika izveidots.");
  console.log("--- AI paper prompt end ---");
  if (!res.ok) throw new Error(suggestion.error || "AI ieteikums neizdevās.");
  return suggestion;
}

async function suggestPaperWithTaxonomyLinksFromPdf({ title = "", url = "", pdf, existingTaxonomyIds = [], existingMethodIds = [], resumeState = null, inputSignature = "", onStageChange } = {}) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  let candidateStage = resumeState?.candidateStage || null;
  const isResume = Boolean(candidateStage);
  const evaluations = Array.isArray(resumeState?.evaluations) ? resumeState.evaluations.slice() : [];
  const detailPrompts = Array.isArray(resumeState?.detailPrompts) ? resumeState.detailPrompts.slice() : [];

  if (!candidateStage) {
    const candidateRes = await fetch(`${API}/papers/ai-suggest-link-candidates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, url, pdfBase64, pdfName: pdf.name, existingTaxonomyIds, existingMethodIds })
    });
    candidateStage = await parseAiJsonResponse(candidateRes, "AI kandidātu pieprasījums");
    console.log("--- AI paper metadata + link candidate prompt start ---");
    console.log(candidateStage.debugPrompts?.metadataPrompt || "AI kandidātu prompts netika izveidots.");
    console.log("--- AI paper metadata + link candidate prompt end ---");
    if (!candidateRes.ok) throw new Error(candidateStage.error || "AI raksta saišu kandidātu meklēšana neizdevās.");
  } else {
    onStageChange?.({
      stage: "resume",
      status: "running",
      total: Array.isArray(candidateStage.candidateLinks) ? candidateStage.candidateLinks.length : 0,
      completed: evaluations.length,
      result: buildPaperLinkSuggestion(candidateStage, evaluations, detailPrompts, true)
    });
  }

  if (candidateStage.found === false) return candidateStage;
  if (inputSignature) candidateStage.inputSignature = inputSignature;

  const candidateLinks = Array.isArray(candidateStage.candidateLinks) ? candidateStage.candidateLinks : [];
  const completedKeys = new Set(evaluations.map(evaluationKey));
  if (!isResume) {
    onStageChange?.({
      stage: "candidates",
      status: "done",
      total: candidateLinks.length,
      completed: evaluations.length,
      result: buildPaperLinkSuggestion(candidateStage, evaluations, detailPrompts, true)
    });
  }

  for (let index = 0; index < candidateLinks.length; index += 1) {
    const candidate = candidateLinks[index];
    if (completedKeys.has(candidateKey(candidate))) continue;
    onStageChange?.({
      stage: "detail",
      status: "running",
      current: index + 1,
      total: candidateLinks.length,
      completed: evaluations.length,
      candidate,
      result: buildPaperLinkSuggestion(candidateStage, evaluations, detailPrompts, true)
    });
    const detailRes = await fetch(`${API}/papers/ai-suggest-link-detail`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pdfBase64,
        pdfName: pdf.name,
        linkType: candidate.linkType,
        elementId: candidate.ID,
        isExistingLink: Boolean(candidate.isExistingLink),
        paperMetadata: {
          Nosaukums: candidateStage.Nosaukums || title || "",
          pdfTitle: candidateStage.pdfTitle || "",
          Autori: candidateStage.Autori || [],
          Gads: candidateStage.Gads || null,
          URL: candidateStage.URL || url || null
        }
      })
    });
    const detailStage = await parseAiJsonResponse(detailRes, `AI kandidāta ${index + 1}/${candidateLinks.length} pārbaude`);
    console.log(`--- AI paper link detail prompt start (${index + 1}/${candidateLinks.length}, ${candidate.linkType}:${candidate.ID}) ---`);
    console.log(detailStage.debugPrompt || "AI saites detalizētais prompts netika izveidots.");
    console.log(`--- AI paper link detail prompt end (${index + 1}/${candidateLinks.length}, ${candidate.linkType}:${candidate.ID}) ---`);
    if (!detailRes.ok) throw new Error(detailStage.error || `AI saites pārbaude neizdevās (${detailRes.status}).`);

    if (detailStage.debugPrompt) detailPrompts.push(detailStage.debugPrompt);
    if (detailStage.linkEvaluation) {
      evaluations.push(detailStage.linkEvaluation);
      completedKeys.add(evaluationKey(detailStage.linkEvaluation));
    }
    onStageChange?.({
      stage: "detail",
      status: "candidateDone",
      current: index + 1,
      total: candidateLinks.length,
      completed: evaluations.length,
      candidate,
      result: buildPaperLinkSuggestion(candidateStage, evaluations, detailPrompts, true)
    });
  }

  const finalSuggestion = buildPaperLinkSuggestion(candidateStage, evaluations, detailPrompts, false);
  onStageChange?.({
    stage: "detail",
    status: "done",
    total: candidateLinks.length,
    result: finalSuggestion
  });
  return finalSuggestion;
}

function candidateKey(candidate) {
  return `${candidate.linkType}:${String(candidate.ID)}`;
}

function evaluationKey(evaluation) {
  return `${evaluation.linkType}:${String(evaluation.elementId)}`;
}

function makeResumeCandidateStage(candidateStage = {}) {
  const {
    resumeState,
    linkEvaluations,
    taxonomyEvaluations,
    methodEvaluations,
    taxonomyIds,
    methodIds,
    ...baseStage
  } = candidateStage;
  return baseStage;
}

function makePaperLinkResumeState(candidateStage, evaluations = [], detailPrompts = []) {
  return {
    candidateStage: makeResumeCandidateStage(candidateStage),
    evaluations: evaluations.filter(item => !item.pending),
    detailPrompts: detailPrompts.slice()
  };
}

function getPaperLinkResumeCounts(resumeState = {}) {
  const total = Array.isArray(resumeState.candidateStage?.candidateLinks) ? resumeState.candidateStage.candidateLinks.length : 0;
  const completed = Array.isArray(resumeState.evaluations) ? resumeState.evaluations.length : 0;
  return { total, completed, remaining: Math.max(0, total - completed) };
}

function buildPendingEvaluation(candidate, aiOrder = 0) {
  return {
    linkType: candidate.linkType,
    elementId: candidate.ID,
    taxonomyId: candidate.linkType === "taxonomy" ? candidate.ID : undefined,
    methodId: candidate.linkType === "method" ? candidate.ID : undefined,
    taxonomy: candidate.linkType === "taxonomy" ? candidate : null,
    method: candidate.linkType === "method" ? candidate : null,
    isExistingLink: Boolean(candidate.isExistingLink),
    aiOrder,
    pending: true,
    matches: false,
    linkConfidence: null,
    confidence: null,
    explanation: "Gaida pārbaudi.",
    evidence: ""
  };
}

function buildPaperLinkSuggestion(candidateStage, evaluations = [], detailPrompts = [], includePending = false) {
  const candidateOrder = new Map((candidateStage.candidateLinks || []).map((candidate, index) => [candidateKey(candidate), index]));
  const evaluatedKeys = new Set(evaluations.map(item => `${item.linkType}:${String(item.elementId)}`));
  const pending = includePending
    ? (candidateStage.candidateLinks || [])
      .filter(candidate => !evaluatedKeys.has(`${candidate.linkType}:${String(candidate.ID)}`))
      .map(candidate => buildPendingEvaluation(candidate, candidateOrder.get(candidateKey(candidate)) ?? 0))
    : [];
  const linkEvaluations = [...evaluations, ...pending]
    .map(item => ({
      ...item,
      aiOrder: Number.isFinite(Number(item.aiOrder))
        ? Number(item.aiOrder)
        : (candidateOrder.get(evaluationKey(item)) ?? 0)
    }))
    .sort((a, b) => a.aiOrder - b.aiOrder);
  const taxonomyEvaluations = linkEvaluations.filter(item => item.linkType === "taxonomy");
  const methodEvaluations = linkEvaluations.filter(item => item.linkType === "method");
  const taxonomyIds = taxonomyEvaluations
    .filter(item => item.matches && !item.pending)
    .map(item => item.elementId);
  const methodIds = methodEvaluations
    .filter(item => item.matches && !item.pending)
    .map(item => item.elementId);

  return {
    ...candidateStage,
    taxonomyIds,
    methodIds,
    taxonomyEvaluations,
    methodEvaluations,
    linkEvaluations,
    debugPrompts: {
      ...(candidateStage.debugPrompts || {}),
      detailPrompt: detailPrompts.join("\n\n")
    },
    resumeState: makePaperLinkResumeState(candidateStage, evaluations, detailPrompts)
  };
}

async function evaluateDraftPaperLinkFromPdf({ title = "", linkType = "taxonomy", elementId, pdf, isExistingLink = false }) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  const res = await fetch(`${API}/papers/link-evaluate-draft`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, linkType, elementId, pdfBase64, pdfName: pdf.name, isExistingLink })
  });
  const evaluation = await parseAiJsonResponse(res, "AI saites pārbaude");
  console.log("--- AI draft link evaluation prompt start ---");
  console.log(evaluation.debugPrompt || "AI prompts netika izveidots.");
  console.log("--- AI draft link evaluation prompt end ---");
  if (!res.ok) throw new Error(evaluation.error || "AI saites pārbaude neizdevās.");
  return evaluation;
}

async function evaluateDraftPaperTaxonomyLinkFromPdf({ title = "", taxonomyId, pdf, isExistingLink = false }) {
  return evaluateDraftPaperLinkFromPdf({
    title,
    linkType: "taxonomy",
    elementId: taxonomyId,
    pdf,
    isExistingLink
  });
}
