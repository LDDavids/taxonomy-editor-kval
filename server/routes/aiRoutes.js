/**
 * aiRoutes.js — AI maršruti: statusa pārbaude, brīvs prompts un PDF balstīta paper datu ieteikšana.
 */

const { getAiConfig, generateAiText, generateAiContent } = require('../aiService');
const {
  parseAiJson,
  compactAiItems,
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
      const taxonomyItems = compactAiItems(leafOnlyItems(taxonomy.map(toElementClient)));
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
- Existing selected links are provided as context. Keep them only if the PDF supports them; remove them from the returned arrays if the PDF does not support them.
- Choose only IDs from the provided lists. The lists contain only selectable leaf elements; do not use parent IDs.
- Return valid JSON only, without markdown or explanatory text.

User input:
Title: ${title || "(not provided)"}
URL: ${url || "(not provided)"}
PDF filename: ${pdfName || "(not provided)"}

Existing selected taxonomy leaf elements:
${JSON.stringify(existingTaxonomy)}

Existing selected method leaf elements:
${JSON.stringify(existingMethods)}

Available taxonomy leaf elements:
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

      res.json({
        found: true,
        Nosaukums: title || returnedTitle,
        URL: suggestion.URL || url || null,
        Gads: Number.isFinite(Number(suggestion.Gads)) ? Number(suggestion.Gads) : null,
        Autori: Array.isArray(suggestion.Autori) ? suggestion.Autori.map(String).filter(Boolean) : [],
        taxonomyIds: cleanAiIds(suggestion.taxonomyIds, taxonomyItems.map(item => item.ID)),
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
      if (hasChildren) {
        return res.status(400).json({ error: "Izvēlies bērna taxonomy elementu. Vecāku elementus LLM salīdzināšanai neizmanto." });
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

      const taxonomyItems = compactAiItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const allowedIds = taxonomyItems.map(item => item.ID);
      const existingPaperTaxLinks = await col.paperTax.find({ PaperID: paper.ID }, { projection: { _id: 0 } }).toArray();
      const existingTaxonomyIds = cleanAiIds(existingPaperTaxLinks.map(link => link.TaxID), allowedIds);
      const existingTaxonomyItems = taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID)));

      const candidatePrompt = `
You are doing stage 1 of a two-stage paper-taxonomy check for a Electric Vehicle Routing Problem research paper.

Goal:
- Read the attached scientific paper PDF.
- Compare it with all available taxonomy leaf elements.
- Return only taxonomy IDs that could plausibly match the paper.
- Existing paper-taxonomy links are provided separately. They must be included in candidateTaxonomyIds even if the PDF evidence appears weak, because stage 2 must verify whether existing links are correct or incorrect.

Strict rules:
- Use the attached PDF as the only evidence source.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the selected paper metadata. Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false, paperMatchesPdf=false, and candidateTaxonomyIds=[].
- Include a taxonomy ID when the paper text gives direct or plausible support for that taxonomy element.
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
      const mergedCandidateIds = cleanAiIds([...candidateIds, ...existingTaxonomyIds], allowedIds);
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

      const taxonomyItems = compactAiItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const allowedIds = taxonomyItems.map(item => item.ID);
      const existingPaperTaxLinks = await col.paperTax.find({ PaperID: paper.ID }, { projection: { _id: 0 } }).toArray();
      const existingTaxonomyIds = cleanAiIds(existingPaperTaxLinks.map(link => link.TaxID), allowedIds);
      const mergedCandidateIds = cleanAiIds([...requestedCandidateIds, ...existingTaxonomyIds], allowedIds);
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

      const detailPrompt = `
You are doing stage 2 of a two-stage paper-taxonomy check for an Electric Vehicle Routing Problem research paper.

Goal:
- Evaluate every candidate taxonomy element against the attached scientific paper PDF.
- Return one detailed evaluation for each candidate taxonomy ID.
- Some candidates have isExistingLink=true. These are links that already exist in the database. For each existing link, explicitly explain whether the existing link is correct or why it does not match the paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- First extract the exact title printed in the attached PDF itself. Do not copy, reuse, infer, or guess the title from the selected paper metadata. Compare the extracted PDF title with the selected paper title. Ignore case and extra whitespace only; do not accept translated, shortened, expanded, or meaning-equivalent titles.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title exactly, return titleMatchesSelectedPaper=false and mark every evaluation as matches=false.
- Evaluate every candidate in the provided list; do not omit any candidate.
- Decide matches=true only when the paper text clearly supports that taxonomy element.
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the paper-taxonomy link decision.
- Always return a non-empty English explanation and evidence string for each candidate.
- Choose only taxonomy IDs from the provided candidate list.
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

Candidate taxonomy elements:
${JSON.stringify(candidateItemsForPrompt)}

JSON shape:
{
  "pdfTitle": "exact title extracted from the PDF or null",
  "titleMatchesSelectedPaper": true,
  "evaluations": [
    {
      "taxonomyId": "taxonomy ID from the candidate list",
      "matches": true,
      "linkConfidence": 0.0,
      "explanation": "short English explanation why this paper-taxonomy link matches or does not match",
      "evidence": "short English summary of the strongest evidence or missing evidence"
    }
  ]
}
`;
      debugPrompt = detailPrompt;

      console.log("\n--- AI taxonomy detail prompt start ---");
      console.log(detailPrompt);
      console.log("--- AI taxonomy detail prompt end ---\n");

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
      const titleCheck = getPdfTitleCheck(detailJson, paper.Nosaukums || "");
      const allowedCandidateIds = new Set(mergedCandidateIds.map(String));
      const returnedEvaluations = titleCheck.titleMatchesSelectedPaper
        ? firstArray(detailJson.evaluations, detailJson.results)
          .map(normalizeTaxonomyEvaluation)
          .filter(item => allowedCandidateIds.has(String(item.taxonomyId)))
        : [];
      const returnedIds = new Set(returnedEvaluations.map(item => String(item.taxonomyId)));
      const missingEvaluations = candidateItems
        .filter(item => !returnedIds.has(String(item.ID)))
        .map(item => ({
          taxonomyId: item.ID,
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
        }));
      const evaluations = [...returnedEvaluations, ...missingEvaluations].map(item => ({
        ...item,
        isExistingLink: existingIdSet.has(String(item.taxonomyId)),
        taxonomy: candidateItems.find(candidate => String(candidate.ID) === String(item.taxonomyId)) || null
      }));

      res.json({
        paper,
        pdfTitle: titleCheck.pdfTitle,
        titleMatchesSelectedPaper: titleCheck.titleMatchesSelectedPaper,
        paperMatchesPdf: titleCheck.titleMatchesSelectedPaper,
        candidateTaxonomyIds: mergedCandidateIds,
        candidateTaxonomy: candidateItemsForPrompt,
        existingTaxonomyIds,
        existingTaxonomy: taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID))),
        evaluations,
        debugPrompt,
        model: detailResult.model,
        provider: detailResult.provider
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

      const taxonomyItems = compactAiItems(leafOnlyItems(taxonomyDocs.map(toElementClient)));
      const allowedIds = taxonomyItems.map(item => item.ID);
      const existingPaperTaxLinks = await col.paperTax.find({ PaperID: paper.ID }, { projection: { _id: 0 } }).toArray();
      const existingTaxonomyIds = cleanAiIds(existingPaperTaxLinks.map(link => link.TaxID), allowedIds);
      const existingTaxonomyItems = taxonomyItems.filter(item => existingTaxonomyIds.includes(String(item.ID)));

      const candidatePrompt = `
You are doing stage 1 of a two-stage paper-taxonomy check for a Electric Vehicle Routing Problem research paper.

Goal:
- Read the attached scientific paper PDF.
- Compare it with all available taxonomy leaf elements.
- Return only taxonomy IDs that could plausibly match the paper.
- Existing paper-taxonomy links are provided separately. They must be included in candidateTaxonomyIds even if the PDF evidence appears weak, because stage 2 must verify whether existing links are correct or incorrect.

Strict rules:
- Use the attached PDF as the only evidence source.
- First check whether the PDF appears to be the selected paper. Compare the selected title with the PDF title; ignore case and extra whitespace only.
- If the PDF is not readable, is not a scientific paper, or does not match the selected paper title, return paperMatchesPdf=false and candidateTaxonomyIds=[].
- Include a taxonomy ID when the paper text gives direct or plausible support for that taxonomy element.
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
      const mergedCandidateIds = cleanAiIds([...candidateIds, ...existingTaxonomyIds], allowedIds);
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

      const detailPrompt = `
You are doing stage 2 of a two-stage paper-taxonomy check for an Electric Vehicle Routing Problem research paper.

Goal:
- Evaluate every candidate taxonomy element against the attached scientific paper PDF.
- Return one detailed evaluation for each candidate taxonomy ID.
- Some candidates have isExistingLink=true. These are links that already exist in the database. For each existing link, explicitly explain whether the existing link is correct or why it does not match the paper.

Strict rules:
- Use the attached PDF as the only evidence source.
- Evaluate every candidate in the provided list; do not omit any candidate.
- Decide matches=true only when the paper text clearly supports that taxonomy element.
- Decide matches=false when the evidence is absent, weak, only indirectly related, or contradictory.
- Return linkConfidence as a number from 0.0 to 1.0 estimating confidence in the paper-taxonomy link decision.
- Always return a non-empty English explanation and evidence string for each candidate.
- Choose only taxonomy IDs from the provided candidate list.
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

Candidate taxonomy elements:
${JSON.stringify(candidateItemsForPrompt)}

JSON shape:
{
  "evaluations": [
    {
      "taxonomyId": "taxonomy ID from the candidate list",
      "matches": true,
      "linkConfidence": 0.0,
      "explanation": "short English explanation why this paper-taxonomy link matches or does not match",
      "evidence": "short English summary of the strongest evidence or missing evidence"
    }
  ]
}
`;
      debugPrompts.detailPrompt = detailPrompt;

      console.log("\n--- AI taxonomy detail prompt start ---");
      console.log(detailPrompt);
      console.log("--- AI taxonomy detail prompt end ---\n");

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
      const allowedCandidateIds = new Set(mergedCandidateIds.map(String));
      const returnedEvaluations = firstArray(detailJson.evaluations, detailJson.results)
        .map(normalizeTaxonomyEvaluation)
        .filter(item => allowedCandidateIds.has(String(item.taxonomyId)));
      const returnedIds = new Set(returnedEvaluations.map(item => String(item.taxonomyId)));
      const missingEvaluations = candidateItems
        .filter(item => !returnedIds.has(String(item.ID)))
        .map(item => ({
          taxonomyId: item.ID,
          matches: false,
          linkConfidence: null,
          confidence: null,
          explanation: "The model did not return an evaluation for this candidate.",
          evidence: "No evidence was returned for this candidate."
        }));
      const evaluations = [...returnedEvaluations, ...missingEvaluations].map(item => ({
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
        model: detailResult.model,
        provider: detailResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message, debugPrompts });
    }
  });
}

module.exports = { registerAiRoutes };

