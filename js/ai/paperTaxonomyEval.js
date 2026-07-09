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

function getChildrenByParent(items = []) {
  const childrenByParent = new Map();
  items.forEach(item => {
    const parentId = String(item.ParentID || "");
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
    childrenByParent.get(parentId).push(item);
  });
  return childrenByParent;
}

function hasDescendantInSet(rootId, selectedIds, childrenByParent) {
  const stack = [...(childrenByParent.get(String(rootId)) || [])];
  while (stack.length > 0) {
    const item = stack.pop();
    if (selectedIds.has(String(item.ID))) return true;
    stack.push(...(childrenByParent.get(String(item.ID)) || []));
  }
  return false;
}

function applyParentRuleToEvaluations(evaluations = [], taxonomyItems = [], blockingTaxonomyIds = []) {
  const matchedIds = new Set([
    ...evaluations
      .filter(item => item.matches)
      .map(item => String(item.taxonomyId || item.elementId || "")),
    ...(blockingTaxonomyIds || []).map(String)
  ]);
  if (matchedIds.size === 0) return evaluations;

  const childrenByParent = getChildrenByParent(taxonomyItems);
  return evaluations.map(item => {
    const taxonomyId = String(item.taxonomyId || item.elementId || "");
    if (!item.matches || !hasDescendantInSet(taxonomyId, matchedIds, childrenByParent)) return item;
    return {
      ...item,
      matches: false,
      explanation: `${item.explanation || ""} Parent link suppressed because a more specific child taxonomy element matched the paper.`.trim(),
      evidence: `${item.evidence || ""} A parent taxonomy connection is only used when no child or descendant taxonomy element matches.`.trim()
    };
  });
}

function uniqueById(items = []) {
  const byId = new Map();
  items.forEach(item => {
    if (item?.ID && !byId.has(String(item.ID))) byId.set(String(item.ID), item);
  });
  return [...byId.values()];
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
  const detailStages = [];
  const detailPrompts = [];

  for (let index = 0; index < candidateIds.length; index += 1) {
    const candidateId = candidateIds[index];
    onStageChange?.({
      stage: 2,
      status: "running",
      current: index + 1,
      total: candidateIds.length,
      candidateId,
      result: candidateStage
    });

    const detailRes = await fetch(`${API}/papers/taxonomy-two-stage-details`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paperId,
        pdfBase64,
        pdfName: pdf.name,
        candidateTaxonomyIds: [candidateId],
        includeExistingTaxonomyIds: false
      })
    });
    const detailStage = await parseJsonResponse(detailRes);
    console.log(`--- AI taxonomy stage 2 prompt start (${index + 1}/${candidateIds.length}, ${candidateId}) ---`);
    console.log(detailStage.debugPrompt || "AI 2. soļa prompts netika izveidots.");
    console.log(`--- AI taxonomy stage 2 prompt end (${index + 1}/${candidateIds.length}, ${candidateId}) ---`);
    if (!detailRes.ok) throw new Error(detailStage.error || `AI taxonomy 2. solis neizdevās (${detailRes.status}).`);

    detailStages.push(detailStage);
    if (detailStage.debugPrompt) detailPrompts.push(detailStage.debugPrompt);
    onStageChange?.({
      stage: 2,
      status: "candidateDone",
      current: index + 1,
      total: candidateIds.length,
      candidateId,
      result: detailStage
    });
  }

  const candidateTaxonomy = uniqueById([
    ...(Array.isArray(candidateStage.candidateTaxonomy) ? candidateStage.candidateTaxonomy : []),
    ...detailStages.flatMap(stage => Array.isArray(stage.candidateTaxonomy) ? stage.candidateTaxonomy : [])
  ]);
  const evaluationsById = new Map();
  detailStages
    .flatMap(stage => Array.isArray(stage.evaluations) ? stage.evaluations : [])
    .forEach(item => {
      const taxonomyId = String(item.taxonomyId || item.elementId || "");
      if (taxonomyId && !evaluationsById.has(taxonomyId)) evaluationsById.set(taxonomyId, item);
    });
  const evaluations = applyParentRuleToEvaluations(
    [...evaluationsById.values()],
    candidateTaxonomy,
    candidateStage.existingTaxonomyIds || []
  );
  const detailStage = {
    ...(detailStages[0] || {}),
    paper: detailStages[0]?.paper || candidateStage.paper,
    pdfTitle: detailStages.find(stage => stage.pdfTitle)?.pdfTitle || candidateStage.pdfTitle || "",
    titleMatchesSelectedPaper: detailStages.every(stage => stage.titleMatchesSelectedPaper !== false),
    paperMatchesPdf: detailStages.every(stage => stage.paperMatchesPdf !== false),
    candidateTaxonomyIds: candidateIds,
    candidateTaxonomy,
    existingTaxonomyIds: candidateStage.existingTaxonomyIds || detailStages[0]?.existingTaxonomyIds || [],
    existingTaxonomy: candidateStage.existingTaxonomy || detailStages[0]?.existingTaxonomy || [],
    evaluations,
    debugPrompt: detailPrompts.join("\n\n"),
    model: detailStages[0]?.model || candidateStage.model,
    provider: detailStages[0]?.provider || candidateStage.provider
  };
  onStageChange?.({ stage: 2, status: "done", result: detailStage });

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
