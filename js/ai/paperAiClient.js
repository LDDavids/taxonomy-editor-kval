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
