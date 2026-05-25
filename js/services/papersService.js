/**
 * papersService.js — Papers CRUD un Paper_Tax saišu pārvaldība.
 * Lasīšana — no globālā keša (PAPERS / PAPER_TAX).
 * Rakstīšana — caur API, pēc tam refreshCache().
 */

function getAllPapers() {
  return PAPERS.slice();
}

function getPaperById(id) {
  return PAPERS.find(p => p.ID === id) || null;
}

function getAllPaperTaxonomyLinks() {
  return PAPER_TAX.slice(); // { PaperID, TaxID }
}

function getPaperTaxonomyIds(paperId) {
  return new Set(PAPER_TAX.filter(l => l.PaperID === paperId).map(l => l.TaxID));
}

async function createPaper(paper) {
  if (!paper.Autori) paper.Autori = [];
  if (!Array.isArray(paper.Autori)) paper.Autori = [paper.Autori];
  const res = await fetch(`${API}/papers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(paper)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function updatePaper(id, updates) {
  if (updates.Autori && !Array.isArray(updates.Autori))
    updates.Autori = [updates.Autori];
  const res = await fetch(`${API}/papers/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function deletePaper(id) {
  const res = await fetch(`${API}/papers/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

// Aizstāj visas taxonomy saites dotajam paperam
async function setPaperTaxonomyIds(paperId, taxIds) {
  const res = await fetch(`${API}/paper-tax/${encodeURIComponent(paperId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taxIds: [...taxIds] })
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return getPaperTaxonomyIds(paperId);
}