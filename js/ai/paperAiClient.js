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

async function suggestPaperFromPdf({ title = "", url = "", pdf, existingTaxonomyIds = [], existingMethodIds = [] }) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  const res = await fetch(`${API}/papers/ai-suggest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, url, pdfBase64, pdfName: pdf.name, existingTaxonomyIds, existingMethodIds })
  });
  const suggestion = await res.json();
  console.log("--- AI paper prompt start ---");
  console.log(suggestion.debugPrompt || "AI prompts netika izveidots.");
  console.log("--- AI paper prompt end ---");
  if (!res.ok) throw new Error(suggestion.error || "AI ieteikums neizdevās.");
  return suggestion;
}

async function suggestPaperWithTaxonomyLinksFromPdf({ title = "", url = "", pdf, existingTaxonomyIds = [], existingMethodIds = [] }) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  const res = await fetch(`${API}/papers/ai-suggest-links`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, url, pdfBase64, pdfName: pdf.name, existingTaxonomyIds, existingMethodIds })
  });
  const suggestion = await res.json();
  console.log("--- AI paper metadata + link prompts start ---");
  console.log(suggestion.debugPrompts || "AI prompti netika izveidoti.");
  console.log("--- AI paper metadata + link prompts end ---");
  if (!res.ok) throw new Error(suggestion.error || "AI raksta saišu ieteikums neizdevās.");
  return suggestion;
}

async function evaluateDraftPaperLinkFromPdf({ title = "", linkType = "taxonomy", elementId, pdf, isExistingLink = false }) {
  const pdfBase64 = await readFileAsDataUrl(pdf);
  const res = await fetch(`${API}/papers/link-evaluate-draft`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, linkType, elementId, pdfBase64, pdfName: pdf.name, isExistingLink })
  });
  const evaluation = await res.json();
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
