/**
 * filters.js — Filtrēšanas loģika.
 * PAPER_TAX  — { PaperID, TaxID }    paper↔taxonomy
 * PAPER_METHOD — { PaperID, MethodID } paper↔method
 * REQ_TAX    — { ReqID, TaxID }      requirement↔taxonomy
 * PAPER_REQ  — { PaperID, ReqID }    paper↔requirement
 */

function buildTaxById() {
  return Object.fromEntries(getAllTaxonomy().map(t => [t.ID, t]));
}

// Atgriež visus priekštečus (ancestors) dotajam taxonomy ID
function ancestors(taxId) {
  const taxById = buildTaxById();
  const result = [];
  let current = taxById[taxId];
  while (current) {
    if (current.ParentID) result.push(current.ParentID);
    current = taxById[current.ParentID];
  }
  return result;
}

function isSolutionMethodId(tid) {
  return typeof tid === "string" && (tid === "SM" || tid.startsWith("SM"));
}

function getAllPaperIds() {
  return new Set(getAllPapers().map(p => p.ID));
}

// Filtrē papīru ID pēc taxonomy ID kopas — izmanto PAPER_TAX
function filterPaperIdsByTaxIds(taxIds) {
  if (!taxIds || taxIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperTaxonomyLinks();
  if (filterMode === "OR") {
    links.forEach(pt => {
      if (taxIds.has(pt.TaxID)) paperIds.add(pt.PaperID);
    });
  } else {
    getAllPapers().forEach(p => {
      if ([...taxIds].every(t => links.some(pt => pt.PaperID === p.ID && pt.TaxID === t)))
        paperIds.add(p.ID);
    });
  }
  return paperIds;
}

// Filtrē papīru ID pēc method ID kopas — izmanto PAPER_METHOD
function filterPaperIdsByMethodIds(methodIds) {
  if (!methodIds || methodIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperMethodLinks();
  if (filterMode === "OR") {
    links.forEach(pm => {
      if (methodIds.has(pm.MethodID)) paperIds.add(pm.PaperID);
    });
  } else {
    getAllPapers().forEach(p => {
      if ([...methodIds].every(m => links.some(pm => pm.PaperID === p.ID && pm.MethodID === m)))
        paperIds.add(p.ID);
    });
  }
  return paperIds;
}

// Filtrē papīru ID pēc requirement ID kopas — izmanto PAPER_REQ
function filterPaperIdsByReqIds(reqIds) {
  if (!reqIds || reqIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperRequirementLinks();
  if (filterMode === "OR") {
    links.forEach(pr => {
      if (reqIds.has(pr.ReqID)) paperIds.add(pr.PaperID);
    });
  } else {
    getAllPapers().forEach(p => {
      if ([...reqIds].every(r => links.some(pr => pr.PaperID === p.ID && pr.ReqID === r)))
        paperIds.add(p.ID);
    });
  }
  return paperIds;
}

// No papīru ID kopas iegūst saistītos taxonomy ID — caur PAPER_TAX
function getTaxIdsFromPaperIds(paperIds) {
  const taxIds = new Set();
  getAllPaperTaxonomyLinks().forEach(pt => {
    if (paperIds.has(pt.PaperID)) taxIds.add(pt.TaxID);
  });
  return taxIds;
}

// No papīru ID kopas iegūst saistītos method ID — caur PAPER_METHOD
function getMethodIdsFromPaperIds(paperIds) {
  const methodIds = new Set();
  getAllPaperMethodLinks().forEach(pm => {
    if (paperIds.has(pm.PaperID)) methodIds.add(pm.MethodID);
  });
  return methodIds;
}

// No papīru ID kopas iegūst saistītos requirement ID — caur PAPER_REQ
function getReqIdsFromPaperIds(paperIds) {
  const reqIds = new Set();
  getAllPaperRequirementLinks().forEach(pr => {
    if (paperIds.has(pr.PaperID)) reqIds.add(pr.ReqID);
  });
  return reqIds;
}

// No taxonomy ID kopas iegūst saistīto requirement ID kopu — caur REQ_TAX
function getReqIdsFromTaxIds(taxIds) {
  const reqIds = new Set();
  if (!taxIds || taxIds.size === 0) return reqIds;
  const links = getAllRequirementTaxonomyLinks();
  if (filterMode === "OR") {
    links.forEach(rt => {
      if (taxIds.has(rt.TaxID)) reqIds.add(rt.ReqID);
    });
  } else {
    getAllRequirements().forEach(req => {
      if ([...taxIds].every(t => links.some(rt => rt.ReqID === req.ID && rt.TaxID === t)))
        reqIds.add(req.ID);
    });
  }
  return reqIds;
}

function getReqPrefix(reqId) {
  return reqId.split("-")[0];
}
