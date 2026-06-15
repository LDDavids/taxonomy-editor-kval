/**
 * papersService.js — Papers CRUD, Paper_Tax un Paper_Method saišu pārvaldība.
 */

function getAllPapers() {
  return PAPERS.slice();
}

function getPaperById(id) {
  return PAPERS.find(p => p.ID === id) || null;
}

// Paper↔Taxonomy saites (bez metodēm)
function getAllPaperTaxonomyLinks() {
  return PAPER_TAX.slice(); // { PaperID, TaxID }
}

function getPaperTaxonomyIds(paperId) {
  return new Set(PAPER_TAX.filter(l => l.PaperID === paperId).map(l => l.TaxID));
}

// Paper↔Method saites
function getAllPaperMethodLinks() {
  return PAPER_METHOD.slice(); // { PaperID, MethodID }
}

function getPaperMethodIds(paperId) {
  return new Set(PAPER_METHOD.filter(l => l.PaperID === paperId).map(l => l.MethodID));
}

function getPaperIdsFromTaxonomyIds(taxIds) {
  const ids = new Set(taxIds || []);
  if (ids.size === 0) return new Set();
  return new Set(PAPER_TAX.filter(l => ids.has(l.TaxID)).map(l => l.PaperID));
}

function getTaxonomyIdsFromMethodId(methodId) {
  const paperIds = new Set(PAPER_METHOD.filter(l => l.MethodID === methodId).map(l => l.PaperID));
  return new Set(PAPER_TAX.filter(l => paperIds.has(l.PaperID)).map(l => l.TaxID));
}

function getMethodIdsFromPaperIds(paperIds) {
  const ids = new Set(paperIds || []);
  return new Set(PAPER_METHOD.filter(l => ids.has(l.PaperID)).map(l => l.MethodID));
}

function normalizePaperAuthors(authors) {
  if (Array.isArray(authors)) return authors.map(author => String(author).trim()).filter(Boolean);
  if (typeof parseAuthorsInput === "function") return parseAuthorsInput(authors);
  return String(authors || "").split(/[;,|\n]+/).map(author => author.trim()).filter(Boolean);
}

async function createPaper(paper) {
  paper.Autori = normalizePaperAuthors(paper.Autori);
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
  if ("Autori" in updates) updates.Autori = normalizePaperAuthors(updates.Autori);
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

// Aizstāj visas taxonomy saites (paper_tax)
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

// Aizstāj visas method saites (paper_method)
async function setPaperMethodIds(paperId, methodIds) {
  const res = await fetch(`${API}/paper-method/${encodeURIComponent(paperId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ methodIds: [...methodIds] })
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return getPaperMethodIds(paperId);
}
