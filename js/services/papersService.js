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

// Paper↔Requirement saites
function getAllPaperRequirementLinks() {
  return PAPER_REQ.slice(); // { PaperID, ReqID }
}

function getPaperRequirementIds(paperId) {
  return new Set(PAPER_REQ.filter(l => l.PaperID === paperId).map(l => l.ReqID));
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

// Aizstāj visas requirement saites (paper_req)
async function setPaperRequirementIds(paperId, reqIds) {
  const res = await fetch(`${API}/paper-req/${encodeURIComponent(paperId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reqIds: [...reqIds] })
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return getPaperRequirementIds(paperId);
}
