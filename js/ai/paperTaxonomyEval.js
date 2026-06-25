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
