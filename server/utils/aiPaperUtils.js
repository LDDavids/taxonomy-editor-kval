/**
 * aiPaperUtils.js — AI JSON parsēšana, PDF payload tīrīšana un atļauto saišu filtrēšana.
 */

function parseAiJson(text) {
  const raw = String(text || "").trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) throw new Error("AI did not return JSON.");
  return JSON.parse(candidate.slice(start, end + 1));
}

function compactAiItems(items) {
  return items.map(item => ({
    ID: item.ID,
    Kods: item.Kods || "",
    Nosaukums: item.Nosaukums || "",
    Apraksts: item.Apraksts || ""
  }));
}

function compactAiTreeItems(items) {
  const parentIds = new Set(items.map(item => item.ParentID).filter(Boolean).map(String));
  return items.map(item => ({
    ID: item.ID,
    Kods: item.Kods || "",
    Nosaukums: item.Nosaukums || "",
    Apraksts: item.Apraksts || "",
    ParentID: item.ParentID || null,
    HasChildren: parentIds.has(String(item.ID))
  }));
}

function leafOnlyItems(items) {
  const parentIds = new Set(items.map(item => item.ParentID).filter(Boolean).map(String));
  return items.filter(item => !parentIds.has(String(item.ID)));
}

function cleanAiIds(ids, allowedIds) {
  const allowed = new Set(allowedIds.map(String));
  return [...new Set(Array.isArray(ids) ? ids.map(String).filter(id => allowed.has(id)) : [])];
}

function normalizeExactTitle(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizePdfBase64(value) {
  return String(value || "").replace(/^data:application\/pdf;base64,/i, "").replace(/\s+/g, "");
}

function pdfBase64ByteLength(value) {
  return Buffer.byteLength(Buffer.from(value || "", "base64"));
}

module.exports = {
  parseAiJson,
  compactAiItems,
  compactAiTreeItems,
  leafOnlyItems,
  cleanAiIds,
  normalizeExactTitle,
  normalizePdfBase64,
  pdfBase64ByteLength
};
