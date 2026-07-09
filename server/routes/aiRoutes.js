/**
 * aiRoutes.js — AI maršruti: statusa pārbaude, brīvs prompts un PDF balstīta paper datu ieteikšana.
 */

const { getAiConfig, generateAiText, generateAiContent } = require('../aiService');
const {
  parseAiJson,
  compactAiItems,
  compactAiTreeItems,
  leafOnlyItems,
  cleanAiIds,
  normalizeExactTitle,
  normalizePdfBase64,
  pdfBase64ByteLength
} = require('../utils/aiPaperUtils');
const { idQuery, toClient, toElementClient } = require('../utils/clientTransforms');

function numberOrNull(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function firstText(...values) {
  return values.map(value => String(value || "").trim()).find(Boolean) || "";
}

function firstArray(...values) {
  return values.find(Array.isArray) || [];
}

function extractAiIds(value) {
  if (!Array.isArray(value)) return [];
  return value.map(item => {
    if (item && typeof item === "object") return item.taxonomyId || item.ID || item.id || item.TaxID;
    return item;
  }).map(String).filter(Boolean);
}

function normalizeTaxonomyEvaluation(evaluation) {
  const linkConfidence = numberOrNull(evaluation.linkConfidence ?? evaluation.confidence ?? evaluation.confidenceScore);
  return {
    taxonomyId: String(evaluation.taxonomyId || evaluation.ID || evaluation.id || evaluation.TaxID || ""),
    matches: Boolean(evaluation.matches),
    linkConfidence,
    confidence: linkConfidence,
    explanation: firstText(evaluation.explanation, evaluation.reason, evaluation.reasoning, evaluation.notes),
    evidence: firstText(evaluation.evidence, evaluation.supportingEvidence, evaluation.missingEvidence)
  };
}

function normalizeLinkEvaluation(evaluation, fallbackType = "", fallbackId = "") {
  const linkType = String(evaluation.linkType || evaluation.type || fallbackType || "taxonomy").toLowerCase() === "method"
    ? "method"
    : "taxonomy";
  const elementId = String(
    evaluation.elementId
    || evaluation.linkId
    || (linkType === "method" ? evaluation.methodId : evaluation.taxonomyId)
    || evaluation.ID
    || evaluation.id
    || fallbackId
    || ""
  );
  const linkConfidence = numberOrNull(evaluation.linkConfidence ?? evaluation.confidence ?? evaluation.confidenceScore);
  return {
    linkType,
    elementId,
    taxonomyId: linkType === "taxonomy" ? elementId : undefined,
    methodId: linkType === "method" ? elementId : undefined,
    matches: Boolean(evaluation.matches),
    linkConfidence,
    confidence: linkConfidence,
    explanation: firstText(evaluation.explanation, evaluation.reason, evaluation.reasoning, evaluation.notes),
    evidence: firstText(evaluation.evidence, evaluation.supportingEvidence, evaluation.missingEvidence)
  };
}

function getPdfTitleCheck(aiJson, selectedTitle) {
  const pdfTitle = firstText(aiJson.pdfTitle, aiJson.PDFTitle, aiJson.titleInPdf);
  const declared = aiJson.titleMatchesSelectedPaper;
  const normalizedPdfTitle = normalizeExactTitle(pdfTitle);
  const normalizedSelectedTitle = normalizeExactTitle(selectedTitle);
  const titleMatchesSelectedPaper = Boolean(normalizedPdfTitle)
    && Boolean(normalizedSelectedTitle)
    && normalizedPdfTitle === normalizedSelectedTitle
    && declared !== false;
  return { pdfTitle, titleMatchesSelectedPaper };
}

function getTaxonomyParentAnnotationRule() {
  return `- Taxonomy parent elements are not valid AI annotation targets.
- Choose only leaf-level taxonomy IDs from the provided list.
- If the paper only supports a broader parent group but no specific leaf element is clear, do not return a taxonomy match for that parent.`;
}

function getTaxonomyChildrenByParent(taxonomyItems) {
  const childrenByParent = new Map();
  taxonomyItems.forEach(item => {
    const parentId = String(item.ParentID || "");
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
    childrenByParent.get(parentId).push(item);
  });
  return childrenByParent;
}

function getTaxonomyDescendantItems(rootId, taxonomyItems, childrenByParent = getTaxonomyChildrenByParent(taxonomyItems)) {
  const descendants = [];
  function collect(parentId) {
    (childrenByParent.get(String(parentId)) || []).forEach(child => {
      descendants.push(child);
      collect(child.ID);
    });
  }
  collect(rootId);
  return descendants;
}

function taxonomyHasDescendantInSet(rootId, selectedIds, childrenByParent) {
  const stack = [...(childrenByParent.get(String(rootId)) || [])];
  while (stack.length > 0) {
    const item = stack.pop();
    if (selectedIds.has(String(item.ID))) return true;
    stack.push(...(childrenByParent.get(String(item.ID)) || []));
  }
  return false;
}

function filterParentTaxonomyIdsWithMatchedChildren(taxonomyIds, taxonomyItems, blockingTaxonomyIds = []) {
  const selectedIds = new Set([
    ...(taxonomyIds || []).map(String),
    ...(blockingTaxonomyIds || []).map(String)
  ]);
  const childrenByParent = getTaxonomyChildrenByParent(taxonomyItems);
  return (taxonomyIds || []).filter(id => !taxonomyHasDescendantInSet(id, selectedIds, childrenByParent));
}

function expandTaxonomyIdsWithDescendants(taxonomyIds, taxonomyItems) {
  const childrenByParent = getTaxonomyChildrenByParent(taxonomyItems);
  const expanded = [];
  const seen = new Set();

  function add(id) {
    const stringId = String(id || "");
    if (!stringId || seen.has(stringId)) return;
    seen.add(stringId);
    expanded.push(stringId);
  }

  (taxonomyIds || []).forEach(id => {
    add(id);
    getTaxonomyDescendantItems(id, taxonomyItems, childrenByParent).forEach(child => add(child.ID));
  });

  return expanded;
}

function applyParentTaxonomyRuleToEvaluations(evaluations, taxonomyItems, blockingTaxonomyIds = []) {
  const matchedIds = new Set([
    ...(evaluations || [])
      .filter(item => item.matches)
      .map(item => String(item.taxonomyId || item.elementId || "")),
    ...(blockingTaxonomyIds || []).map(String)
  ]);
  if (matchedIds.size === 0) return evaluations || [];

  const childrenByParent = getTaxonomyChildrenByParent(taxonomyItems);
  return (evaluations || []).map(item => {
    const taxonomyId = String(item.taxonomyId || item.elementId || "");
    if (!item.matches || !taxonomyHasDescendantInSet(taxonomyId, matchedIds, childrenByParent)) return item;
    return {
      ...item,
      matches: false,
      explanation: `${item.explanation || ""} Parent link suppressed because a more specific child taxonomy element matched the paper.`.trim(),
      evidence: `${item.evidence || ""} A parent taxonomy connection is only used when no child or descendant taxonomy element matches.`.trim()
    };
  });
}

function registerAiRoutes(app, col) {
  app.get('/api/ai/status', (req, res) => {
    const config = getAiConfig();
    res.json({
      enabled: config.enabled,
      provider: config.provider,
      model: config.model,
      configured: config.provider === "google" ? config.hasGoogleApiKey : false
    });
  });

  app.post('/api/ai/generate', async (req, res) => {
    try {
      const prompt = String(req.body?.prompt || "").trim();
      if (!prompt) return res.status(400).json({ error: "prompt is required" });
      const result = await generateAiText(prompt);
      res.json({
        provider: result.provider,
        model: result.model,
        text: result.text
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/papers/ai-suggest', async (req, res) => {
    let debugPrompt = "";
    try {
      const title = String(req.body?.title || "").trim();
      const url = String(req.body?.url || "").trim();
      const existingTaxonomyIds = Array.isArray(req.body?.existingTaxonomyIds) ? req.body.existingTaxonomyIds.map(String) : [];
      const existingMethodIds = Array.isArray(req.body?.existingMethodIds) ? req.body.existingMethodIds.map(String) : [];
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [taxonomy, methods] = await Promise.all([
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray(),
        col.methods.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);
      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomy.map(toElementClient)));
      const methodItems = compactAiItems(leafOnlyItems(methods.map(toElementClient)));
      const existingTaxonomy = taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID)));
      const existingMethods = methodItems.filter(item => existingMethodIds.includes(String(item.ID)));

      const prompt = `
You help fill metadata for one scientific paper in an EVRP taxonomy explorer.

Strict matching rules:
- Use the attached PDF as the only evidence source.
- Return found=true only if the attached PDF is a readable scientific paper.
- If a title was provided by the user, return found=true only when the PDF title matches that exact title. Ignore case and extra whitespace, but do not accept translated or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the provided title, return found=false and do not guess authors, year, taxonomyIds, or methodIds.
- Never translate, rewrite, or localize the paper title. Preserve the original title exactly.
- Extract authors and publication year from the PDF.
- Assign taxonomyIds and methodIds only when the PDF content supports them.
- ${getTaxonomyParentAnnotationRule()}
- Existing selected links are provided as context. Keep them only if the PDF supports them; remove them from the returned arrays if the PDF does not support them.
- Choose only IDs from the provided lists. Taxonomy IDs and method IDs are leaf elements only.
- Return valid JSON only, without markdown or explanatory text.

User input:
Title: ${title || "(not provided)"}
URL: ${url || "(not provided)"}
PDF filename: ${pdfName || "(not provided)"}

Existing selected taxonomy elements:
${JSON.stringify(existingTaxonomy)}

Existing selected method leaf elements:
${JSON.stringify(existingMethods)}

Available taxonomy elements:
${JSON.stringify(taxonomyItems)}

Available method leaf elements:
${JSON.stringify(methodItems)}

JSON shape:
{
  "found": true,
  "Nosaukums": "exact original paper title or null",
  "URL": "paper URL or null",
  "Gads": 2024,
  "Autori": ["Author Name"],
  "taxonomyIds": ["taxonomy ID from the provided list"],
  "methodIds": ["method ID from the provided list"],
  "confidence": 0.0,
      "notes": "short note"
}
`;
      debugPrompt = prompt;

      console.log("\n--- AI paper prompt start ---");
      console.log(prompt);
      console.log("--- AI paper prompt end ---\n");

      const aiResult = await generateAiContent([
        { text: prompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const suggestion = parseAiJson(aiResult.text);
      const returnedTitle = String(suggestion.Nosaukums || "").trim();
      const foundByTitle = title
        ? normalizeExactTitle(returnedTitle) === normalizeExactTitle(title)
        : Boolean(returnedTitle);
      const found = Boolean(suggestion.found) && (title ? foundByTitle : Boolean(returnedTitle));

      if (!found) {
        return res.json({
          found: false,
          Nosaukums: title || "",
          URL: url || null,
          Gads: null,
          Autori: [],
          taxonomyIds: [],
          methodIds: [],
          confidence: Number.isFinite(Number(suggestion.confidence)) ? Number(suggestion.confidence) : null,
          notes: title
            ? "PDF neatbilst ievadītajam raksta nosaukumam vai nav nolasāms."
            : "PDF nav nolasāms kā zinātnisks raksts.",
          debugPrompt,
          model: aiResult.model,
          provider: aiResult.provider
        });
      }

      const taxonomyIds = filterParentTaxonomyIdsWithMatchedChildren(
        cleanAiIds(suggestion.taxonomyIds, taxonomyItems.map(item => item.ID)),
        taxonomyItems,
        existingTaxonomyIds
      );

      res.json({
        found: true,
        Nosaukums: title || returnedTitle,
        URL: suggestion.URL || url || null,
        Gads: Number.isFinite(Number(suggestion.Gads)) ? Number(suggestion.Gads) : null,
        Autori: Array.isArray(suggestion.Autori) ? suggestion.Autori.map(String).filter(Boolean) : [],
        taxonomyIds,
        methodIds: cleanAiIds(suggestion.methodIds, methodItems.map(item => item.ID)),
        confidence: Number.isFinite(Number(suggestion.confidence)) ? Number(suggestion.confidence) : null,
        notes: suggestion.notes || "",
        debugPrompt,
        model: aiResult.model,
        provider: aiResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/ai-suggest-links', async (req, res) => {
    const debugPrompts = {};
    try {
      const title = String(req.body?.title || "").trim();
      const url = String(req.body?.url || "").trim();
      const existingTaxonomyIds = Array.isArray(req.body?.existingTaxonomyIds) ? req.body.existingTaxonomyIds.map(String) : [];
      const existingMethodIds = Array.isArray(req.body?.existingMethodIds) ? req.body.existingMethodIds.map(String) : [];
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();

      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [taxonomyDocs, methodDocs] = await Promise.all([
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray(),
        col.methods.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);
      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const methodItems = compactAiItems(leafOnlyItems(methodDocs.map(toElementClient)));
      const allowedTaxonomyIds = taxonomyItems.map(item => item.ID);
      const allowedMethodIds = methodItems.map(item => item.ID);
      const existingTaxIds = cleanAiIds(existingTaxonomyIds, allowedTaxonomyIds);
      const existingMethIds = cleanAiIds(existingMethodIds, allowedMethodIds);
      const existingTaxonomy = taxonomyItems.filter(item => existingTaxIds.includes(String(item.ID)));
      const existingMethods = methodItems.filter(item => existingMethIds.includes(String(item.ID)));

      const metadataPrompt = `
You help fill metadata and find candidate taxonomy and method links for one Electric Vehicle Routing Problem research paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the user-provided title.
- If a user title is provided, compare the extracted PDF title with the user title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If a user title is provided and the extracted PDF title does not match exactly, return found=false, titleMatchesSelectedPaper=false, candidateTaxonomyIds=[], and candidateMethodIds=[].
- If no user title is provided, return the extracted PDF title as Nosaukums.
- Extract authors and publication year from the PDF.
- Return candidateTaxonomyIds and candidateMethodIds containing IDs that could plausibly match the paper.
- ${getTaxonomyParentAnnotationRule()}
- Existing links are provided separately. Include them in the matching candidate array even if evidence appears weak, because the next stage must verify whether existing links are correct or incorrect.
- Choose only IDs from the provided lists. Taxonomy IDs and method IDs are leaf elements only.
- Return valid JSON only, without markdown or extra text.

User input:
Title: ${title || "(not provided)"}
URL: ${url || "(not provided)"}
PDF filename: ${pdfName || "(not provided)"}

Existing selected taxonomy elements:
${JSON.stringify(existingTaxonomy)}

Existing selected method leaf elements:
${JSON.stringify(existingMethods)}

Available taxonomy elements:
${JSON.stringify(taxonomyItems)}

Available method leaf elements:
${JSON.stringify(methodItems)}

JSON shape:
{
  "found": true,
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "Nosaukums": "exact original paper title or null",
  "URL": "paper URL or null",
  "Gads": 2024,
  "Autori": ["Author Name"],
  "candidateTaxonomyIds": ["taxonomy ID from the provided list"],
  "candidateMethodIds": ["method ID from the provided list"]
}
`;
      debugPrompts.metadataPrompt = metadataPrompt;

      console.log("\n--- AI paper metadata + link candidate prompt start ---");
      console.log(metadataPrompt);
      console.log("--- AI paper metadata + link candidate prompt end ---\n");

      const metadataResult = await generateAiContent([
        { text: metadataPrompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const metadata = parseAiJson(metadataResult.text);
      const returnedTitle = firstText(metadata.Nosaukums, metadata.pdfTitle);
      const titleCheck = title ? getPdfTitleCheck(metadata, title) : {
        pdfTitle: firstText(metadata.pdfTitle, metadata.Nosaukums),
        titleMatchesSelectedPaper: Boolean(returnedTitle)
      };
      const found = Boolean(metadata.found) && Boolean(returnedTitle) && (!title || titleCheck.titleMatchesSelectedPaper);

      if (!found) {
        return res.json({
          found: false,
          pdfTitle: titleCheck.pdfTitle,
          titleMatchesSelectedPaper: false,
          Nosaukums: title || returnedTitle || "",
          URL: url || null,
          Gads: null,
          Autori: [],
          taxonomyIds: [],
          methodIds: [],
          taxonomyEvaluations: [],
          methodEvaluations: [],
          linkEvaluations: [],
          notes: title
            ? `PDF title does not match selected paper title. PDF title: "${titleCheck.pdfTitle || "not found"}".`
            : "PDF nav nolasāms kā zinātnisks raksts.",
          debugPrompts,
          model: metadataResult.model,
          provider: metadataResult.provider
        });
      }

      const candidateTaxIds = cleanAiIds(extractAiIds(firstArray(
        metadata.candidateTaxonomyIds,
        metadata.taxonomyIds
      )), allowedTaxonomyIds);
      const candidateMethIds = cleanAiIds(extractAiIds(firstArray(
        metadata.candidateMethodIds,
        metadata.methodIds
      )), allowedMethodIds);
      const mergedTaxIds = cleanAiIds(
        expandTaxonomyIdsWithDescendants([...candidateTaxIds, ...existingTaxIds], taxonomyItems),
        allowedTaxonomyIds
      );
      const mergedMethIds = cleanAiIds([...candidateMethIds, ...existingMethIds], allowedMethodIds);
      const existingTaxSet = new Set(existingTaxIds.map(String));
      const existingMethSet = new Set(existingMethIds.map(String));
      const candidateTaxItems = taxonomyItems.filter(item => mergedTaxIds.includes(String(item.ID)));
      const candidateMethItems = methodItems.filter(item => mergedMethIds.includes(String(item.ID)));
      const candidateLinksForPrompt = [
        ...candidateTaxItems.map(item => ({ linkType: "taxonomy", ...item, isExistingLink: existingTaxSet.has(String(item.ID)) })),
        ...candidateMethItems.map(item => ({ linkType: "method", ...item, isExistingLink: existingMethSet.has(String(item.ID)) }))
      ];

      let linkEvaluations = [];
      let detailModel = metadataResult.model;
      let detailProvider = metadataResult.provider;

      if (candidateLinksForPrompt.length > 0) {
        const detailPrompts = [];
        const returnedEvaluations = [];
        const detailResults = [];

        for (const candidateLink of candidateLinksForPrompt) {
          const descendantItems = candidateLink.linkType === "taxonomy"
            ? getTaxonomyDescendantItems(candidateLink.ID, taxonomyItems)
            : [];
          const detailPrompt = `
You evaluate one candidate taxonomy or method link for one Electric Vehicle Routing Problem research paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- Evaluate only the provided single candidate link.
- Decide matches=true only when the paper text clearly supports that taxonomy or method element.
- If this is a taxonomy candidate, apply these parent rules:
${getTaxonomyParentAnnotationRule()}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- If isExistingLink=true, explicitly explain whether the existing link is correct or why it does not match the paper.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the link decision.
- Always return a non-empty English explanation and evidence string for this candidate.
- Choose only the linkType and elementId from the provided candidate.
- Return valid JSON only, without markdown or extra text.

Paper metadata extracted from PDF:
${JSON.stringify({
  Nosaukums: title || returnedTitle,
  pdfTitle: titleCheck.pdfTitle || returnedTitle,
  Autori: Array.isArray(metadata.Autori) ? metadata.Autori : [],
  Gads: metadata.Gads || null,
  URL: metadata.URL || url || null
})}

Candidate link:
${JSON.stringify(candidateLink)}

Candidate taxonomy descendant elements:
${JSON.stringify(descendantItems)}

JSON shape:
{
  "evaluation": {
    "linkType": "${candidateLink.linkType}",
    "elementId": "${candidateLink.ID}",
    "matches": true,
    "linkConfidence": 0.0,
    "explanation": "short English explanation why this link matches or does not match",
    "evidence": "short English summary of the strongest evidence or missing evidence"
  }
}
`;
          detailPrompts.push(`--- Candidate ${candidateLink.linkType}:${candidateLink.Kods || candidateLink.ID} (${candidateLink.ID}) ---\n${detailPrompt}`);

          console.log(`\n--- AI paper link detail prompt start (${candidateLink.linkType}:${candidateLink.ID}) ---`);
          console.log(detailPrompt);
          console.log(`--- AI paper link detail prompt end (${candidateLink.linkType}:${candidateLink.ID}) ---\n`);

          const detailResult = await generateAiContent([
            { text: detailPrompt },
            {
              inline_data: {
                mime_type: "application/pdf",
                data: pdfBase64
              }
            }
          ]);
          detailResults.push(detailResult);

          const detailJson = parseAiJson(detailResult.text);
          const rawEvaluations = firstArray(
            detailJson.evaluations,
            detailJson.results,
            detailJson.evaluation ? [detailJson.evaluation] : [],
            detailJson.elementId ? [detailJson] : []
          );
          const normalized = rawEvaluations
            .map(item => normalizeLinkEvaluation(item, candidateLink.linkType, candidateLink.ID))
            .filter(item => item.linkType === candidateLink.linkType && String(item.elementId) === String(candidateLink.ID));

          returnedEvaluations.push(normalized[0] || normalizeLinkEvaluation({
            linkType: candidateLink.linkType,
            elementId: candidateLink.ID,
            matches: false,
            linkConfidence: null,
            explanation: "The model did not return an evaluation for this candidate.",
            evidence: "No evidence was returned for this candidate."
          }, candidateLink.linkType, candidateLink.ID));
        }

        debugPrompts.detailPrompt = detailPrompts.join("\n\n");
        detailModel = detailResults[0]?.model || metadataResult.model;
        detailProvider = detailResults[0]?.provider || metadataResult.provider;
        linkEvaluations = returnedEvaluations.map(item => {
          const sourceItems = item.linkType === "method" ? candidateMethItems : candidateTaxItems;
          const source = sourceItems.find(candidate => String(candidate.ID) === String(item.elementId)) || null;
          return {
            ...item,
            isExistingLink: item.linkType === "method" ? existingMethSet.has(String(item.elementId)) : existingTaxSet.has(String(item.elementId)),
            taxonomy: item.linkType === "taxonomy" ? source : null,
            method: item.linkType === "method" ? source : null
          };
        });
      }

      const adjustedTaxonomyEvaluations = applyParentTaxonomyRuleToEvaluations(
        linkEvaluations.filter(item => item.linkType === "taxonomy"),
        taxonomyItems,
        existingTaxIds
      );
      const adjustedTaxonomyById = new Map(adjustedTaxonomyEvaluations.map(item => [String(item.elementId), item]));
      linkEvaluations = linkEvaluations.map(item => {
        if (item.linkType !== "taxonomy") return item;
        return adjustedTaxonomyById.get(String(item.elementId)) || item;
      });

      const taxonomyEvaluations = linkEvaluations.filter(item => item.linkType === "taxonomy");
      const methodEvaluations = linkEvaluations.filter(item => item.linkType === "method");
      const taxonomyIds = filterParentTaxonomyIdsWithMatchedChildren(
        taxonomyEvaluations.filter(item => item.matches).map(item => item.elementId),
        taxonomyItems,
        existingTaxIds
      );
      const methodIds = methodEvaluations.filter(item => item.matches).map(item => item.elementId);

      res.json({
        found: true,
        pdfTitle: titleCheck.pdfTitle || returnedTitle,
        titleMatchesSelectedPaper: true,
        Nosaukums: title || returnedTitle,
        URL: url || null,
        Gads: Number.isFinite(Number(metadata.Gads)) ? Number(metadata.Gads) : null,
        Autori: Array.isArray(metadata.Autori) ? metadata.Autori.map(String).filter(Boolean) : [],
        taxonomyIds,
        methodIds,
        taxonomyEvaluations,
        methodEvaluations,
        linkEvaluations,
        debugPrompts,
        model: detailModel,
        provider: detailProvider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompts });
    }
  });

  app.post('/api/papers/ai-suggest-link-candidates', async (req, res) => {
    const debugPrompts = {};
    try {
      const title = String(req.body?.title || "").trim();
      const url = String(req.body?.url || "").trim();
      const existingTaxonomyIds = Array.isArray(req.body?.existingTaxonomyIds) ? req.body.existingTaxonomyIds.map(String) : [];
      const existingMethodIds = Array.isArray(req.body?.existingMethodIds) ? req.body.existingMethodIds.map(String) : [];
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();

      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [taxonomyDocs, methodDocs] = await Promise.all([
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray(),
        col.methods.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);
      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const methodItems = compactAiItems(leafOnlyItems(methodDocs.map(toElementClient)));
      const allowedTaxonomyIds = taxonomyItems.map(item => item.ID);
      const allowedMethodIds = methodItems.map(item => item.ID);
      const existingTaxIds = cleanAiIds(existingTaxonomyIds, allowedTaxonomyIds);
      const existingMethIds = cleanAiIds(existingMethodIds, allowedMethodIds);
      const existingTaxSet = new Set(existingTaxIds.map(String));
      const existingMethSet = new Set(existingMethIds.map(String));
      const existingTaxonomy = taxonomyItems.filter(item => existingTaxIds.includes(String(item.ID)));
      const existingMethods = methodItems.filter(item => existingMethIds.includes(String(item.ID)));

      const metadataPrompt = `
You help fill metadata and find candidate taxonomy and method links for one Electric Vehicle Routing Problem research paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the user-provided title.
- If a user title is provided, compare the extracted PDF title with the user title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If a user title is provided and the extracted PDF title does not match exactly, return found=false, titleMatchesSelectedPaper=false, candidateTaxonomyIds=[], and candidateMethodIds=[].
- If no user title is provided, return the extracted PDF title as Nosaukums.
- Extract authors and publication year from the PDF.
- Return candidateTaxonomyIds and candidateMethodIds containing IDs that could plausibly match the paper.
- ${getTaxonomyParentAnnotationRule()}
- Existing links are provided separately. Include them in the matching candidate array even if evidence appears weak, because the next stage must verify whether existing links are correct or incorrect.
- Choose only IDs from the provided lists. Taxonomy IDs and method IDs are leaf elements only.
- Return valid JSON only, without markdown or extra text.

User input:
Title: ${title || "(not provided)"}
URL: ${url || "(not provided)"}
PDF filename: ${pdfName || "(not provided)"}

Existing selected taxonomy elements:
${JSON.stringify(existingTaxonomy)}

Existing selected method leaf elements:
${JSON.stringify(existingMethods)}

Available taxonomy elements:
${JSON.stringify(taxonomyItems)}

Available method leaf elements:
${JSON.stringify(methodItems)}

JSON shape:
{
  "found": true,
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "Nosaukums": "exact original paper title or null",
  "URL": "paper URL or null",
  "Gads": 2024,
  "Autori": ["Author Name"],
  "candidateTaxonomyIds": ["taxonomy ID from the provided list"],
  "candidateMethodIds": ["method ID from the provided list"]
}
`;
      debugPrompts.metadataPrompt = metadataPrompt;

      console.log("\n--- AI paper metadata + link candidate prompt start ---");
      console.log(metadataPrompt);
      console.log("--- AI paper metadata + link candidate prompt end ---\n");

      const metadataResult = await generateAiContent([
        { text: metadataPrompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const metadata = parseAiJson(metadataResult.text);
      const returnedTitle = firstText(metadata.Nosaukums, metadata.pdfTitle);
      const titleCheck = title ? getPdfTitleCheck(metadata, title) : {
        pdfTitle: firstText(metadata.pdfTitle, metadata.Nosaukums),
        titleMatchesSelectedPaper: Boolean(returnedTitle)
      };
      const found = Boolean(metadata.found) && Boolean(returnedTitle) && (!title || titleCheck.titleMatchesSelectedPaper);

      if (!found) {
        return res.json({
          found: false,
          pdfTitle: titleCheck.pdfTitle,
          titleMatchesSelectedPaper: false,
          Nosaukums: title || returnedTitle || "",
          URL: url || null,
          Gads: null,
          Autori: [],
          taxonomyIds: [],
          methodIds: [],
          taxonomyEvaluations: [],
          methodEvaluations: [],
          linkEvaluations: [],
          candidateLinks: [],
          notes: title
            ? `PDF title does not match selected paper title. PDF title: "${titleCheck.pdfTitle || "not found"}".`
            : "PDF nav nolasāms kā zinātnisks raksts.",
          debugPrompts,
          model: metadataResult.model,
          provider: metadataResult.provider
        });
      }

      const candidateTaxIds = cleanAiIds(extractAiIds(firstArray(
        metadata.candidateTaxonomyIds,
        metadata.taxonomyIds
      )), allowedTaxonomyIds);
      const candidateMethIds = cleanAiIds(extractAiIds(firstArray(
        metadata.candidateMethodIds,
        metadata.methodIds
      )), allowedMethodIds);
      const mergedTaxIds = cleanAiIds([...candidateTaxIds, ...existingTaxIds], allowedTaxonomyIds);
      const mergedMethIds = cleanAiIds([...candidateMethIds, ...existingMethIds], allowedMethodIds);
      const candidateTaxItems = taxonomyItems.filter(item => mergedTaxIds.includes(String(item.ID)));
      const candidateMethItems = methodItems.filter(item => mergedMethIds.includes(String(item.ID)));
      const candidateLinks = [
        ...candidateTaxItems.map(item => ({ linkType: "taxonomy", ...item, isExistingLink: existingTaxSet.has(String(item.ID)) })),
        ...candidateMethItems.map(item => ({ linkType: "method", ...item, isExistingLink: existingMethSet.has(String(item.ID)) }))
      ];

      res.json({
        found: true,
        pdfTitle: titleCheck.pdfTitle || returnedTitle,
        titleMatchesSelectedPaper: true,
        Nosaukums: title || returnedTitle,
        URL: url || metadata.URL || null,
        Gads: Number.isFinite(Number(metadata.Gads)) ? Number(metadata.Gads) : null,
        Autori: Array.isArray(metadata.Autori) ? metadata.Autori.map(String).filter(Boolean) : [],
        candidateTaxonomyIds: mergedTaxIds,
        candidateMethodIds: mergedMethIds,
        candidateLinks,
        existingTaxonomyIds: existingTaxIds,
        existingMethodIds: existingMethIds,
        debugPrompts,
        model: metadataResult.model,
        provider: metadataResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompts });
    }
  });

  app.post('/api/papers/ai-suggest-link-detail', async (req, res) => {
    let debugPrompt = "";
    try {
      const linkType = String(req.body?.linkType || "taxonomy").toLowerCase() === "method" ? "method" : "taxonomy";
      const elementId = String(req.body?.elementId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();
      const paperMetadata = req.body?.paperMetadata && typeof req.body.paperMetadata === "object" ? req.body.paperMetadata : {};
      const isExistingLink = Boolean(req.body?.isExistingLink);

      if (!elementId) return res.status(400).json({ error: "Izvēlies vienu saites elementu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [taxonomyDocs, methodDocs] = await Promise.all([
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray(),
        col.methods.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);
      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const methodItems = compactAiItems(leafOnlyItems(methodDocs.map(toElementClient)));
      const sourceItems = linkType === "method" ? methodItems : taxonomyItems;
      const candidateLink = sourceItems.find(item => String(item.ID) === String(elementId));
      if (!candidateLink) {
        return res.status(404).json({ error: linkType === "method" ? "Method elements netika atrasts vai nav bērna elements." : "Taxonomy elements netika atrasts vai nav bērna elements." });
      }

      const promptCandidate = { linkType, ...candidateLink, isExistingLink };
      const detailPrompt = `
You evaluate one candidate taxonomy or method link for one Electric Vehicle Routing Problem research paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- Evaluate only the provided single candidate link.
- Decide matches=true only when the paper text clearly supports that taxonomy or method element.
- If this is a taxonomy candidate, apply these parent rules:
${getTaxonomyParentAnnotationRule()}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- If isExistingLink=true, explicitly explain whether the existing link is correct or why it does not match the paper.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the link decision.
- Always return a non-empty English explanation and evidence string for this candidate.
- Choose only the linkType and elementId from the provided candidate.
- Return valid JSON only, without markdown or extra text.

Paper metadata extracted from PDF:
${JSON.stringify({
  Nosaukums: paperMetadata.Nosaukums || "",
  pdfTitle: paperMetadata.pdfTitle || "",
  Autori: Array.isArray(paperMetadata.Autori) ? paperMetadata.Autori : [],
  Gads: paperMetadata.Gads || null,
  URL: paperMetadata.URL || null
})}

PDF filename:
${pdfName || "(not provided)"}

Candidate link:
${JSON.stringify(promptCandidate)}

JSON shape:
{
  "evaluation": {
    "linkType": "${linkType}",
    "elementId": "${candidateLink.ID}",
    "matches": true,
    "linkConfidence": 0.0,
    "explanation": "short English explanation why this link matches or does not match",
    "evidence": "short English summary of the strongest evidence or missing evidence"
  }
}
`;
      debugPrompt = detailPrompt;

      console.log(`\n--- AI paper link detail prompt start (${linkType}:${candidateLink.ID}) ---`);
      console.log(detailPrompt);
      console.log(`--- AI paper link detail prompt end (${linkType}:${candidateLink.ID}) ---\n`);

      const detailResult = await generateAiContent([
        { text: detailPrompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const detailJson = parseAiJson(detailResult.text);
      const rawEvaluations = firstArray(
        detailJson.evaluations,
        detailJson.results,
        detailJson.evaluation ? [detailJson.evaluation] : [],
        detailJson.elementId ? [detailJson] : []
      );
      const normalized = rawEvaluations
        .map(item => normalizeLinkEvaluation(item, linkType, candidateLink.ID))
        .filter(item => item.linkType === linkType && String(item.elementId) === String(candidateLink.ID));
      const evaluation = normalized[0] || normalizeLinkEvaluation({
        linkType,
        elementId: candidateLink.ID,
        matches: false,
        linkConfidence: null,
        explanation: "The model did not return an evaluation for this candidate.",
        evidence: "No evidence was returned for this candidate."
      }, linkType, candidateLink.ID);
      const linkEvaluation = {
        ...evaluation,
        isExistingLink,
        taxonomy: linkType === "taxonomy" ? candidateLink : null,
        method: linkType === "method" ? candidateLink : null
      };

      res.json({
        evaluation: linkEvaluation,
        linkEvaluation,
        debugPrompt,
        model: detailResult.model,
        provider: detailResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/link-evaluate-draft', async (req, res) => {
    let debugPrompt = "";
    try {
      const title = String(req.body?.title || "").trim();
      const linkType = String(req.body?.linkType || "taxonomy").toLowerCase() === "method" ? "method" : "taxonomy";
      const elementId = String(req.body?.elementId || req.body?.taxonomyId || req.body?.methodId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();
      const isExistingLink = Boolean(req.body?.isExistingLink);

      if (!title) return res.status(400).json({ error: "Ievadi raksta nosaukumu." });
      if (!elementId) return res.status(400).json({ error: "Izvēlies vienu saites elementu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const collection = linkType === "method" ? col.methods : col.taxonomy;
      const [elementDoc, elementDocs] = await Promise.all([
        collection.findOne(idQuery(elementId)),
        collection.find({}).toArray()
      ]);
      const element = toElementClient(elementDoc);
      if (!element) return res.status(404).json({ error: linkType === "method" ? "Method elements netika atrasts." : "Taxonomy elements netika atrasts." });

      const allItems = elementDocs.map(toElementClient);
      const hasChildren = allItems.some(item => String(item.ParentID || "") === String(element.ID));
      const descendantItems = linkType === "taxonomy" && hasChildren
        ? getTaxonomyDescendantItems(element.ID, compactAiTreeItems(allItems))
        : [];
      if (hasChildren) {
        return res.status(400).json({
          error: linkType === "method"
            ? "Izvēlies bērna method elementu. Vecāku method elementus LLM salīdzināšanai neizmanto."
            : "Izvēlies bērna taxonomy elementu. Vecāku taxonomy elementus LLM salīdzināšanai neizmanto."
        });
      }

      const prompt = `
You evaluate whether one taxonomy or method element is supported by one scientific paper PDF.

Strict rules:
- Use the attached PDF as the only evidence source for the decision.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the user-provided title.
- Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false and matches=false.
- The selected link is currently marked in the form: ${isExistingLink ? "true" : "false"}.
- If the link is currently marked, explicitly explain whether the selected link is correct or why it does not match the paper.
- Decide matches=true only when the paper text clearly supports that the selected element applies to the paper.
- ${linkType === "taxonomy" ? getTaxonomyParentAnnotationRule() : "Method parent elements are not valid annotation targets; evaluate only the selected method element."}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the link decision.
- Always return a non-empty English explanation and evidence string.
- Return valid JSON only, without markdown or extra text.

Selected paper title:
${title}

PDF filename:
${pdfName || "(not provided)"}

Selected link:
${JSON.stringify({
  linkType,
  ID: element.ID,
  Kods: element.Kods || "",
  Nosaukums: element.Nosaukums || "",
  Apraksts: element.Apraksts || ""
})}

Selected taxonomy descendant elements:
${JSON.stringify(descendantItems)}

JSON shape:
{
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "linkType": "${linkType}",
  "elementId": "selected element ID",
  "matches": true,
  "linkConfidence": 0.0,
  "explanation": "short English explanation why this link matches or does not match",
  "evidence": "short English summary of the strongest evidence or missing evidence"
}
`;
      debugPrompt = prompt;

      console.log("\n--- AI draft link evaluation prompt start ---");
      console.log(prompt);
      console.log("--- AI draft link evaluation prompt end ---\n");

      const aiResult = await generateAiContent([
        { text: prompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const evaluation = parseAiJson(aiResult.text);
      const titleCheck = getPdfTitleCheck(evaluation, title);
      const normalizedEvaluation = normalizeLinkEvaluation({
        ...evaluation,
        linkType,
        elementId: element.ID
      }, linkType, element.ID);
      const finalEvaluation = titleCheck.titleMatchesSelectedPaper ? normalizedEvaluation : normalizeLinkEvaluation({
        linkType,
        elementId: element.ID,
        matches: false,
        linkConfidence: 0,
        explanation: "The attached PDF title does not exactly match the selected paper title, so the link was not evaluated as a match.",
        evidence: titleCheck.pdfTitle
          ? `PDF title: "${titleCheck.pdfTitle}". Selected title: "${title}".`
          : "The model did not return a readable PDF title."
      }, linkType, element.ID);

      res.json({
        pdfTitle: titleCheck.pdfTitle,
        titleMatchesSelectedPaper: titleCheck.titleMatchesSelectedPaper,
        linkType,
        elementId: element.ID,
        taxonomyId: linkType === "taxonomy" ? element.ID : undefined,
        methodId: linkType === "method" ? element.ID : undefined,
        taxonomy: linkType === "taxonomy" ? element : null,
        method: linkType === "method" ? element : null,
        isExistingLink,
        matches: finalEvaluation.matches,
        linkConfidence: finalEvaluation.linkConfidence,
        confidence: finalEvaluation.linkConfidence,
        explanation: finalEvaluation.explanation,
        evidence: finalEvaluation.evidence,
        debugPrompt,
        model: aiResult.model,
        provider: aiResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/taxonomy-evaluate-draft', async (req, res) => {
    let debugPrompt = "";
    try {
      const title = String(req.body?.title || "").trim();
      const taxonomyId = String(req.body?.taxonomyId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();
      const isExistingLink = Boolean(req.body?.isExistingLink);

      if (!title) return res.status(400).json({ error: "Ievadi raksta nosaukumu." });
      if (!taxonomyId) return res.status(400).json({ error: "Izvēlies vienu taxonomy elementu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [taxonomyDoc, taxonomyDocs] = await Promise.all([
        col.taxonomy.findOne(idQuery(taxonomyId)),
        col.taxonomy.find({}).toArray()
      ]);
      const taxonomy = toElementClient(taxonomyDoc);
      if (!taxonomy) return res.status(404).json({ error: "Taxonomy elements netika atrasts." });

      const allTaxonomyItems = taxonomyDocs.map(toElementClient);
      const hasChildren = allTaxonomyItems.some(item => String(item.ParentID || "") === String(taxonomy.ID));
      const descendantItems = hasChildren
        ? getTaxonomyDescendantItems(taxonomy.ID, compactAiTreeItems(allTaxonomyItems))
        : [];
      if (hasChildren) {
        return res.status(400).json({ error: "Izvēlies bērna taxonomy elementu. Vecāku taxonomy elementus LLM salīdzināšanai neizmanto." });
      }

      const prompt = `
You evaluate whether one taxonomy element is supported by one scientific paper PDF.

Strict rules:
- Use the attached PDF as the only evidence source for the decision.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the user-provided title.
- Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false and matches=false.
- The selected paper-taxonomy link is currently marked in the form: ${isExistingLink ? "true" : "false"}.
- If the link is currently marked, explicitly explain whether the selected link is correct or why it does not match the paper.
- Decide matches=true only when the paper text clearly supports that the selected taxonomy element applies to the paper.
- ${getTaxonomyParentAnnotationRule()}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the paper-taxonomy link decision.
- Always return a non-empty English explanation and evidence string.
- Return valid JSON only, without markdown or extra text.

Selected paper title:
${title}

PDF filename:
${pdfName || "(not provided)"}

Selected taxonomy element:
${JSON.stringify({
  ID: taxonomy.ID,
  Kods: taxonomy.Kods || "",
  Nosaukums: taxonomy.Nosaukums || "",
  Apraksts: taxonomy.Apraksts || ""
})}

Selected taxonomy descendant elements:
${JSON.stringify(descendantItems)}

JSON shape:
{
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "taxonomyId": "selected taxonomy ID",
  "matches": true,
  "linkConfidence": 0.0,
  "explanation": "short English explanation why this paper-taxonomy link matches or does not match",
  "evidence": "short English summary of the strongest evidence or missing evidence"
}
`;
      debugPrompt = prompt;

      console.log("\n--- AI draft taxonomy evaluation prompt start ---");
      console.log(prompt);
      console.log("--- AI draft taxonomy evaluation prompt end ---\n");

      const aiResult = await generateAiContent([
        { text: prompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const evaluation = parseAiJson(aiResult.text);
      const titleCheck = getPdfTitleCheck(evaluation, title);
      const normalizedEvaluation = normalizeTaxonomyEvaluation({
        ...evaluation,
        taxonomyId: taxonomy.ID
      });
      const finalEvaluation = titleCheck.titleMatchesSelectedPaper ? normalizedEvaluation : {
        taxonomyId: taxonomy.ID,
        matches: false,
        linkConfidence: 0,
        confidence: 0,
        explanation: "The attached PDF title does not exactly match the selected paper title, so the taxonomy link was not evaluated as a match.",
        evidence: titleCheck.pdfTitle
          ? `PDF title: "${titleCheck.pdfTitle}". Selected title: "${title}".`
          : "The model did not return a readable PDF title."
      };

      res.json({
        pdfTitle: titleCheck.pdfTitle,
        titleMatchesSelectedPaper: titleCheck.titleMatchesSelectedPaper,
        taxonomy,
        taxonomyId: taxonomy.ID,
        isExistingLink,
        matches: finalEvaluation.matches,
        linkConfidence: finalEvaluation.linkConfidence,
        confidence: finalEvaluation.linkConfidence,
        explanation: finalEvaluation.explanation,
        evidence: finalEvaluation.evidence,
        debugPrompt,
        model: aiResult.model,
        provider: aiResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/taxonomy-evaluate', async (req, res) => {
    let debugPrompt = "";
    try {
      const paperId = String(req.body?.paperId || "").trim();
      const taxonomyId = String(req.body?.taxonomyId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();

      if (!paperId) return res.status(400).json({ error: "Izvēlies rakstu." });
      if (!taxonomyId) return res.status(400).json({ error: "Izvēlies vienu taxonomy elementu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [paperDoc, taxonomyDoc] = await Promise.all([
        col.papers.findOne(idQuery(paperId)),
        col.taxonomy.findOne(idQuery(taxonomyId))
      ]);

      const paper = toClient(paperDoc);
      const taxonomy = toElementClient(taxonomyDoc);

      if (!paper) return res.status(404).json({ error: "Raksts netika atrasts." });
      if (!taxonomy) return res.status(404).json({ error: "Taxonomy elements netika atrasts." });
      const allTaxonomyItems = (await col.taxonomy.find({}).toArray()).map(toElementClient);
      const hasChildren = allTaxonomyItems.some(item => String(item.ParentID || "") === String(taxonomy.ID));
      const descendantItems = hasChildren
        ? getTaxonomyDescendantItems(taxonomy.ID, compactAiTreeItems(allTaxonomyItems))
        : [];
      if (hasChildren) {
        return res.status(400).json({ error: "Izvēlies bērna taxonomy elementu. Vecāku taxonomy elementus LLM salīdzināšanai neizmanto." });
      }
      const existingLink = await col.paperTax.findOne({ PaperID: paper.ID, TaxID: taxonomy.ID });

      const prompt = `
You evaluate whether one taxonomy element is supported by one scientific paper PDF.

Strict rules:
- Use the attached PDF as the only evidence source for the decision.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the selected paper metadata. Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- The selected paper-taxonomy link already exists in the database: ${existingLink ? "true" : "false"}.
- If the link already exists, explicitly explain whether the existing link is correct or why it does not match the paper.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false and matches=false.
- Decide matches=true only when the paper text clearly supports that the selected taxonomy element applies to the paper.
- ${getTaxonomyParentAnnotationRule()}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the paper-taxonomy link decision.
- Always return a non-empty explanation.
- Return valid JSON only, without markdown or extra text.
- Write explanation and evidence in English.

Selected paper:
${JSON.stringify({
  ID: paper.ID,
  Nosaukums: paper.Nosaukums || "",
  Autori: paper.Autori || [],
  Gads: paper.Gads || null,
  URL: paper.URL || null
})}

PDF filename:
${pdfName || "(not provided)"}

Selected taxonomy element:
${JSON.stringify({
  ID: taxonomy.ID,
  Kods: taxonomy.Kods || "",
  Nosaukums: taxonomy.Nosaukums || "",
  Apraksts: taxonomy.Apraksts || ""
})}

Selected taxonomy descendant elements:
${JSON.stringify(descendantItems)}

JSON shape:
{
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "matches": true,
  "linkConfidence": 0.0,
  "explanation": "short English explanation why the paper-taxonomy link matches or does not match",
  "evidence": "short English summary of the strongest evidence or missing evidence"
}
`;
      debugPrompt = prompt;

      console.log("\n--- AI taxonomy evaluation prompt start ---");
      console.log(prompt);
      console.log("--- AI taxonomy evaluation prompt end ---\n");

      const aiResult = await generateAiContent([
        { text: prompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const evaluation = parseAiJson(aiResult.text);
      const titleCheck = getPdfTitleCheck(evaluation, paper.Nosaukums || "");
      const normalizedEvaluation = normalizeTaxonomyEvaluation({
        ...evaluation,
        taxonomyId: taxonomy.ID
      });
      const titleMismatchEvaluation = {
        matches: false,
        linkConfidence: 0,
        explanation: "The attached PDF title does not exactly match the selected paper title, so the taxonomy link was not evaluated as a match.",
        evidence: titleCheck.pdfTitle
          ? `PDF title: "${titleCheck.pdfTitle}". Selected title: "${paper.Nosaukums || ""}".`
          : "The model did not return a readable PDF title."
      };
      const finalEvaluation = titleCheck.titleMatchesSelectedPaper ? normalizedEvaluation : titleMismatchEvaluation;

      res.json({
        paper,
        taxonomy,
        pdfTitle: titleCheck.pdfTitle,
        titleMatchesSelectedPaper: titleCheck.titleMatchesSelectedPaper,
        matches: finalEvaluation.matches,
        isExistingLink: Boolean(existingLink),
        linkConfidence: finalEvaluation.linkConfidence,
        confidence: finalEvaluation.linkConfidence,
        explanation: finalEvaluation.explanation,
        evidence: finalEvaluation.evidence,
        debugPrompt,
        model: aiResult.model,
        provider: aiResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/taxonomy-two-stage-candidates', async (req, res) => {
    let debugPrompt = "";
    try {
      const paperId = String(req.body?.paperId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();

      if (!paperId) return res.status(400).json({ error: "Izvēlies rakstu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [paperDoc, taxonomyDocs] = await Promise.all([
        col.papers.findOne(idQuery(paperId)),
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);

      const paper = toClient(paperDoc);
      if (!paper) return res.status(404).json({ error: "Raksts netika atrasts." });

      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const allowedIds = taxonomyItems.map(item => item.ID);
      const existingPaperTaxLinks = await col.paperTax.find({ PaperID: paper.ID }, { projection: { _id: 0 } }).toArray();
      const existingTaxonomyIds = cleanAiIds(existingPaperTaxLinks.map(link => link.TaxID), allowedIds);
      const existingTaxonomyItems = taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID)));

      const candidatePrompt = `
You are doing stage 1 of a two-stage paper-taxonomy check for a Electric Vehicle Routing Problem research paper.

Goal:
- Read the attached scientific paper PDF.
- Compare it with all available taxonomy elements.
- Return only taxonomy IDs that could plausibly match the paper.
- Existing paper-taxonomy links are provided separately. They must be included in candidateTaxonomyIds even if the PDF evidence appears weak, because stage 2 must verify whether existing links are correct or incorrect.

Strict rules:
- Use the attached PDF as the only evidence source.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the selected paper metadata. Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false, paperMatchesPdf=false, and candidateTaxonomyIds=[].
- Include a taxonomy ID when the paper text gives direct or plausible support for that taxonomy element.
- ${getTaxonomyParentAnnotationRule()}
- Include uncertain but plausible candidates; stage 2 will verify them.
- Exclude clearly unrelated taxonomy elements.
- Choose only IDs from the provided taxonomy list.
- Return valid JSON only, without markdown or extra text.

Selected paper:
${JSON.stringify({
  ID: paper.ID,
  Nosaukums: paper.Nosaukums || "",
  Autori: paper.Autori || [],
  Gads: paper.Gads || null,
  URL: paper.URL || null
})}

PDF filename:
${pdfName || "(not provided)"}

Existing paper-taxonomy links:
${JSON.stringify(existingTaxonomyItems)}

Available taxonomy elements:
${JSON.stringify(taxonomyItems)}

JSON shape:
{
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "paperMatchesPdf": true,
  "candidateTaxonomyIds": ["taxonomy ID from the provided list"],
  "stageOneNotes": "short English note"
}
`;
      debugPrompt = candidatePrompt;

      console.log("\n--- AI taxonomy candidate prompt start ---");
      console.log(candidatePrompt);
      console.log("--- AI taxonomy candidate prompt end ---\n");

      const candidateResult = await generateAiContent([
        { text: candidatePrompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const candidateJson = parseAiJson(candidateResult.text);
      const titleCheck = getPdfTitleCheck(candidateJson, paper.Nosaukums || "");
      if (!titleCheck.titleMatchesSelectedPaper) {
        return res.json({
          paper,
          pdfTitle: titleCheck.pdfTitle,
          titleMatchesSelectedPaper: false,
          paperMatchesPdf: false,
          candidateTaxonomyIds: [],
          candidateTaxonomy: [],
          existingTaxonomyIds,
          existingTaxonomy: existingTaxonomyItems,
          stageOneNotes: titleCheck.pdfTitle
            ? `PDF title does not match selected paper title. PDF title: "${titleCheck.pdfTitle}".`
            : "PDF title could not be verified.",
          debugPrompt,
          model: candidateResult.model,
          provider: candidateResult.provider
        });
      }
      const rawCandidateIds = extractAiIds(firstArray(
        candidateJson.candidateTaxonomyIds,
        candidateJson.taxonomyIds,
        candidateJson.candidates
      ));
      const candidateIds = cleanAiIds(rawCandidateIds, allowedIds);
      const mergedCandidateIds = cleanAiIds(
        expandTaxonomyIdsWithDescendants([...candidateIds, ...existingTaxonomyIds], taxonomyItems),
        allowedIds
      );
      const candidateItems = taxonomyItems.filter(item => mergedCandidateIds.includes(String(item.ID)));
      const existingIdSet = new Set(existingTaxonomyIds.map(String));
      const candidateItemsForPrompt = candidateItems.map(item => ({
        ...item,
        isExistingLink: existingIdSet.has(String(item.ID))
      }));
      const paperMatchesPdf = candidateJson.paperMatchesPdf === false
        ? false
        : Boolean(candidateJson.paperMatchesPdf) || candidateItems.length > 0;

      res.json({
        paper,
        pdfTitle: titleCheck.pdfTitle,
        titleMatchesSelectedPaper: titleCheck.titleMatchesSelectedPaper,
        paperMatchesPdf,
        candidateTaxonomyIds: mergedCandidateIds,
        candidateTaxonomy: candidateItemsForPrompt,
        existingTaxonomyIds,
        existingTaxonomy: existingTaxonomyItems,
        stageOneNotes: firstText(candidateJson.stageOneNotes, candidateJson.notes),
        debugPrompt,
        model: candidateResult.model,
        provider: candidateResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/taxonomy-two-stage-details', async (req, res) => {
    let debugPrompt = "";
    try {
      const paperId = String(req.body?.paperId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();
      const requestedCandidateIds = Array.isArray(req.body?.candidateTaxonomyIds)
        ? req.body.candidateTaxonomyIds.map(String)
        : [];
      const includeExistingTaxonomyIds = req.body?.includeExistingTaxonomyIds !== false;

      if (!paperId) return res.status(400).json({ error: "Izvēlies rakstu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [paperDoc, taxonomyDocs] = await Promise.all([
        col.papers.findOne(idQuery(paperId)),
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);

      const paper = toClient(paperDoc);
      if (!paper) return res.status(404).json({ error: "Raksts netika atrasts." });

      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const allowedIds = taxonomyItems.map(item => item.ID);
      const existingPaperTaxLinks = await col.paperTax.find({ PaperID: paper.ID }, { projection: { _id: 0 } }).toArray();
      const existingTaxonomyIds = cleanAiIds(existingPaperTaxLinks.map(link => link.TaxID), allowedIds);
      const mergedCandidateIds = cleanAiIds([
        ...requestedCandidateIds,
        ...(includeExistingTaxonomyIds ? existingTaxonomyIds : [])
      ], allowedIds);
      const candidateItems = taxonomyItems.filter(item => mergedCandidateIds.includes(String(item.ID)));
      const existingIdSet = new Set(existingTaxonomyIds.map(String));
      const candidateItemsForPrompt = candidateItems.map(item => ({
        ...item,
        isExistingLink: existingIdSet.has(String(item.ID))
      }));

      if (candidateItems.length === 0) {
        return res.json({
          paper,
          candidateTaxonomyIds: [],
          candidateTaxonomy: [],
          existingTaxonomyIds,
          existingTaxonomy: [],
          evaluations: [],
          debugPrompt,
          model: null,
          provider: null
        });
      }

      const detailPrompts = [];
      const detailResults = [];
      const returnedEvaluations = [];
      const titleChecks = [];

      for (const candidateItem of candidateItemsForPrompt) {
        const descendantItems = getTaxonomyDescendantItems(candidateItem.ID, taxonomyItems);
        const detailPrompt = `
You are doing stage 2 of a two-stage paper-taxonomy check for an Electric Vehicle Routing Problem research paper.

Goal:
- Evaluate the single candidate taxonomy element against the attached scientific paper PDF.
- Return one detailed evaluation for this candidate taxonomy ID.
- If isExistingLink=true, this is a link that already exists in the database. Explicitly explain whether the existing link is correct or why it does not match the paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the selected paper metadata. Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false and mark the evaluation as matches=false.
- Decide matches=true only when the paper text clearly supports that taxonomy element.
- ${getTaxonomyParentAnnotationRule()}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the paper-taxonomy link decision.
- Always return a non-empty English explanation and evidence string for this candidate.
- Choose only the taxonomy ID from the provided candidate.
- Preserve the isExistingLink meaning in your reasoning, but return only the JSON fields requested below.
- Return valid JSON only, without markdown or extra text.

Selected paper:
${JSON.stringify({
  ID: paper.ID,
  Nosaukums: paper.Nosaukums || "",
  Autori: paper.Autori || [],
  Gads: paper.Gads || null,
  URL: paper.URL || null
})}

PDF filename:
${pdfName || "(not provided)"}

Candidate taxonomy element:
${JSON.stringify(candidateItem)}

Candidate descendant taxonomy elements:
${JSON.stringify(descendantItems)}

JSON shape:
{
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "evaluation": {
    "taxonomyId": "${candidateItem.ID}",
    "matches": true,
    "linkConfidence": 0.0,
    "explanation": "short English explanation why this paper-taxonomy link matches or does not match",
    "evidence": "short English summary of the strongest evidence or missing evidence"
  }
}
`;
        detailPrompts.push(`--- Candidate ${candidateItem.Kods || candidateItem.ID} (${candidateItem.ID}) ---\n${detailPrompt}`);

        console.log(`\n--- AI taxonomy detail prompt start (${candidateItem.ID}) ---`);
        console.log(detailPrompt);
        console.log(`--- AI taxonomy detail prompt end (${candidateItem.ID}) ---\n`);

        const detailResult = await generateAiContent([
          { text: detailPrompt },
          {
            inline_data: {
              mime_type: "application/pdf",
              data: pdfBase64
            }
          }
        ]);
        detailResults.push(detailResult);

        const detailJson = parseAiJson(detailResult.text);
        const titleCheck = getPdfTitleCheck(detailJson, paper.Nosaukums || "");
        titleChecks.push(titleCheck);

        const rawEvaluations = firstArray(
          detailJson.evaluations,
          detailJson.results,
          detailJson.evaluation ? [detailJson.evaluation] : [],
          detailJson.taxonomyId ? [detailJson] : []
        );
        const normalized = titleCheck.titleMatchesSelectedPaper
          ? rawEvaluations
            .map(item => normalizeTaxonomyEvaluation(item))
            .filter(item => String(item.taxonomyId) === String(candidateItem.ID))
          : [];

        if (normalized.length > 0) {
          returnedEvaluations.push(normalized[0]);
        } else {
          returnedEvaluations.push({
            taxonomyId: candidateItem.ID,
            matches: false,
            linkConfidence: titleCheck.titleMatchesSelectedPaper ? null : 0,
            confidence: titleCheck.titleMatchesSelectedPaper ? null : 0,
            explanation: titleCheck.titleMatchesSelectedPaper
              ? "The model did not return an evaluation for this candidate."
              : "The attached PDF title does not exactly match the selected paper title, so this candidate was not evaluated as a match.",
            evidence: titleCheck.titleMatchesSelectedPaper
              ? "No evidence was returned for this candidate."
              : (titleCheck.pdfTitle
                ? `PDF title: "${titleCheck.pdfTitle}". Selected title: "${paper.Nosaukums || ""}".`
                : "The model did not return a readable PDF title.")
          });
        }
      }

      debugPrompt = detailPrompts.join("\n\n");
      const matchingTitleCheck = titleChecks.find(check => check.titleMatchesSelectedPaper) || titleChecks[0] || { pdfTitle: "", titleMatchesSelectedPaper: false };
      const evaluations = applyParentTaxonomyRuleToEvaluations(returnedEvaluations, taxonomyItems, existingTaxonomyIds).map(item => ({
        ...item,
        isExistingLink: existingIdSet.has(String(item.taxonomyId)),
        taxonomy: candidateItems.find(candidate => String(candidate.ID) === String(item.taxonomyId)) || null
      }));

      res.json({
        paper,
        pdfTitle: matchingTitleCheck.pdfTitle,
        titleMatchesSelectedPaper: titleChecks.some(check => check.titleMatchesSelectedPaper),
        paperMatchesPdf: titleChecks.some(check => check.titleMatchesSelectedPaper),
        candidateTaxonomyIds: mergedCandidateIds,
        candidateTaxonomy: candidateItemsForPrompt,
        existingTaxonomyIds,
        existingTaxonomy: taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID))),
        evaluations,
        debugPrompt,
        model: detailResults[0]?.model || null,
        provider: detailResults[0]?.provider || null
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompt });
    }
  });

  app.post('/api/papers/taxonomy-two-stage-evaluate', async (req, res) => {
    const debugPrompts = {};
    try {
      const paperId = String(req.body?.paperId || "").trim();
      const pdfBase64 = normalizePdfBase64(req.body?.pdfBase64);
      const pdfName = String(req.body?.pdfName || "").trim();

      if (!paperId) return res.status(400).json({ error: "Izvēlies rakstu." });
      if (!pdfBase64) return res.status(400).json({ error: "Pievieno raksta PDF failu." });
      if (pdfBase64ByteLength(pdfBase64) > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB." });
      }

      const [paperDoc, taxonomyDocs] = await Promise.all([
        col.papers.findOne(idQuery(paperId)),
        col.taxonomy.find({}).sort({ SortOrder: 1, Kods: 1 }).toArray()
      ]);

      const paper = toClient(paperDoc);
      if (!paper) return res.status(404).json({ error: "Raksts netika atrasts." });

      const taxonomyItems = compactAiTreeItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const allowedIds = taxonomyItems.map(item => item.ID);
      const existingPaperTaxLinks = await col.paperTax.find({ PaperID: paper.ID }, { projection: { _id: 0 } }).toArray();
      const existingTaxonomyIds = cleanAiIds(existingPaperTaxLinks.map(link => link.TaxID), allowedIds);
      const existingTaxonomyItems = taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID)));

      const candidatePrompt = `
You are doing stage 1 of a two-stage paper-taxonomy check for a Electric Vehicle Routing Problem research paper.

Goal:
- Read the attached scientific paper PDF.
- Compare it with all available taxonomy elements.
- Return only taxonomy IDs that could plausibly match the paper.
- Existing paper-taxonomy links are provided separately. They must be included in candidateTaxonomyIds even if the PDF evidence appears weak, because stage 2 must verify whether existing links are correct or incorrect.

Strict rules:
- Use the attached PDF as the only evidence source.
- First check whether the PDF appears to be the selected paper. Compare the selected title with the PDF title; ignore case and extra whitespace only.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title, return paperMatchesPdf=false and candidateTaxonomyIds=[].
- Include a taxonomy ID when the paper text gives direct or plausible support for that taxonomy element.
- ${getTaxonomyParentAnnotationRule()}
- Include uncertain but plausible candidates; stage 2 will verify them.
- Exclude clearly unrelated taxonomy elements.
- Choose only IDs from the provided taxonomy list.
- Return valid JSON only, without markdown or extra text.

Selected paper:
${JSON.stringify({
  ID: paper.ID,
  Nosaukums: paper.Nosaukums || "",
  Autori: paper.Autori || [],
  Gads: paper.Gads || null,
  URL: paper.URL || null
})}

PDF filename:
${pdfName || "(not provided)"}

Existing paper-taxonomy links:
${JSON.stringify(existingTaxonomyItems)}

Available taxonomy elements:
${JSON.stringify(taxonomyItems)}

JSON shape:
{
  "paperMatchesPdf": true,
  "candidateTaxonomyIds": ["taxonomy ID from the provided list"],
  "stageOneNotes": "short English note"
}
`;
      debugPrompts.candidatePrompt = candidatePrompt;

      console.log("\n--- AI taxonomy candidate prompt start ---");
      console.log(candidatePrompt);
      console.log("--- AI taxonomy candidate prompt end ---\n");

      const candidateResult = await generateAiContent([
        { text: candidatePrompt },
        {
          inline_data: {
            mime_type: "application/pdf",
            data: pdfBase64
          }
        }
      ]);
      const candidateJson = parseAiJson(candidateResult.text);
      const rawCandidateIds = extractAiIds(firstArray(
        candidateJson.candidateTaxonomyIds,
        candidateJson.taxonomyIds,
        candidateJson.candidates
      ));
      const candidateIds = cleanAiIds(rawCandidateIds, allowedIds);
      const mergedCandidateIds = cleanAiIds(
        expandTaxonomyIdsWithDescendants([...candidateIds, ...existingTaxonomyIds], taxonomyItems),
        allowedIds
      );
      const candidateItems = taxonomyItems.filter(item => mergedCandidateIds.includes(String(item.ID)));
      const existingIdSet = new Set(existingTaxonomyIds.map(String));
      const candidateItemsForPrompt = candidateItems.map(item => ({
        ...item,
        isExistingLink: existingIdSet.has(String(item.ID))
      }));
      const paperMatchesPdf = candidateJson.paperMatchesPdf === false
        ? false
        : Boolean(candidateJson.paperMatchesPdf) || candidateItems.length > 0;

      if (!paperMatchesPdf || candidateItems.length === 0) {
        return res.json({
          paper,
          paperMatchesPdf: Boolean(candidateJson.paperMatchesPdf),
          candidateTaxonomyIds: mergedCandidateIds,
          candidateTaxonomy: candidateItemsForPrompt,
          existingTaxonomyIds,
          existingTaxonomy: existingTaxonomyItems,
          evaluations: [],
          stageOneNotes: firstText(candidateJson.stageOneNotes, candidateJson.notes),
          debugPrompts,
          model: candidateResult.model,
          provider: candidateResult.provider
        });
      }

      const detailPrompts = [];
      const detailResults = [];
      const returnedEvaluations = [];

      for (const candidateItem of candidateItemsForPrompt) {
        const descendantItems = getTaxonomyDescendantItems(candidateItem.ID, taxonomyItems);
        const detailPrompt = `
You are doing stage 2 of a two-stage paper-taxonomy check for an Electric Vehicle Routing Problem research paper.

Goal:
- Evaluate the single candidate taxonomy element against the attached scientific paper PDF.
- Return one detailed evaluation for this candidate taxonomy ID.
- If isExistingLink=true, this is a link that already exists in the database. Explicitly explain whether the existing link is correct or why it does not match the paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- Decide matches=true only when the paper text clearly supports that taxonomy element.
- ${getTaxonomyParentAnnotationRule()}
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the paper-taxonomy link decision.
- Always return a non-empty English explanation and evidence string for this candidate.
- Choose only the taxonomy ID from the provided candidate.
- Preserve the isExistingLink meaning in your reasoning, but return only the JSON fields requested below.
- Return valid JSON only, without markdown or extra text.

Selected paper:
${JSON.stringify({
  ID: paper.ID,
  Nosaukums: paper.Nosaukums || "",
  Autori: paper.Autori || [],
  Gads: paper.Gads || null,
  URL: paper.URL || null
})}

PDF filename:
${pdfName || "(not provided)"}

Candidate taxonomy element:
${JSON.stringify(candidateItem)}

Candidate descendant taxonomy elements:
${JSON.stringify(descendantItems)}

JSON shape:
{
  "evaluation": {
    "taxonomyId": "${candidateItem.ID}",
    "matches": true,
    "linkConfidence": 0.0,
    "explanation": "short English explanation why this paper-taxonomy link matches or does not match",
    "evidence": "short English summary of the strongest evidence or missing evidence"
  }
}
`;
        detailPrompts.push(`--- Candidate ${candidateItem.Kods || candidateItem.ID} (${candidateItem.ID}) ---\n${detailPrompt}`);

        console.log(`\n--- AI taxonomy detail prompt start (${candidateItem.ID}) ---`);
        console.log(detailPrompt);
        console.log(`--- AI taxonomy detail prompt end (${candidateItem.ID}) ---\n`);

        const detailResult = await generateAiContent([
          { text: detailPrompt },
          {
            inline_data: {
              mime_type: "application/pdf",
              data: pdfBase64
            }
          }
        ]);
        detailResults.push(detailResult);

        const detailJson = parseAiJson(detailResult.text);
        const rawEvaluations = firstArray(
          detailJson.evaluations,
          detailJson.results,
          detailJson.evaluation ? [detailJson.evaluation] : [],
          detailJson.taxonomyId ? [detailJson] : []
        );
        const normalized = rawEvaluations
          .map(item => normalizeTaxonomyEvaluation(item))
          .filter(item => String(item.taxonomyId) === String(candidateItem.ID));

        returnedEvaluations.push(normalized[0] || {
          taxonomyId: candidateItem.ID,
          matches: false,
          linkConfidence: null,
          confidence: null,
          explanation: "The model did not return an evaluation for this candidate.",
          evidence: "No evidence was returned for this candidate."
        });
      }

      debugPrompts.detailPrompt = detailPrompts.join("\n\n");
      const evaluations = applyParentTaxonomyRuleToEvaluations(returnedEvaluations, taxonomyItems, existingTaxonomyIds).map(item => ({
        ...item,
        isExistingLink: existingIdSet.has(String(item.taxonomyId)),
        taxonomy: candidateItems.find(candidate => String(candidate.ID) === String(item.taxonomyId)) || null
      }));

      res.json({
        paper,
        paperMatchesPdf: true,
        candidateTaxonomyIds: mergedCandidateIds,
        candidateTaxonomy: candidateItemsForPrompt,
        existingTaxonomyIds,
        existingTaxonomy: existingTaxonomyItems,
        evaluations,
        stageOneNotes: firstText(candidateJson.stageOneNotes, candidateJson.notes),
        debugPrompts,
        model: detailResults[0]?.model || candidateResult.model,
        provider: detailResults[0]?.provider || candidateResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompts });
    }
  });
}

module.exports = { registerAiRoutes };

