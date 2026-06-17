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
const { toElementClient } = require('../utils/clientTransforms');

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
- Choose only IDs from the provided lists. The lists contain only selectable leaf elements; do not invent parent IDs.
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
        model: aiResult.model,
        provider: aiResult.provider
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
}

module.exports = { registerAiRoutes };
