/**
 * filters.js — Filtrēšanas loģika.
 * Izmanto globālos kešus no dataService.js.
 * Visi lauku nosaukumi atbilst jaunajai DB struktūrai (ID, ParentID, PaperID, TaxID, ReqID).
 */

function buildTaxById() {
  return Object.fromEntries(getAllTaxonomy().map(t => [t.ID, t]));
}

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

/**
 * Filtrē paperu ID pēc taxonomy ID kopas (OR / AND).
 * Izmanto PAPER_TAX keša masīvu — { PaperID, TaxID }.
 */
function filterPaperIdsByTaxIds(taxIds) {
  if (!taxIds || taxIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperTaxonomyLinks(); // { PaperID, TaxID }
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

/**
 * Filtrē paperu ID pēc method ID kopas (OR / AND).
 * Methods ir saistītas ar paperiem caur PAPER_TAX (TaxID satur SM* vērtības).
 */
function filterPaperIdsByMethodIds(methodIds) {
  if (!methodIds || methodIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperTaxonomyLinks();
  if (filterMode === "OR") {
    links.forEach(pt => {
      if (methodIds.has(pt.TaxID)) paperIds.add(pt.PaperID);
    });
  } else {
    getAllPapers().forEach(p => {
      if ([...methodIds].every(m => links.some(pt => pt.PaperID === p.ID && pt.TaxID === m)))
        paperIds.add(p.ID);
    });
  }
  return paperIds;
}

/**
 * No paperu ID kopas iegūst saistītos taxonomy ID (izslēdzot SM metodes).
 */
function getTaxIdsFromPaperIds(paperIds) {
  const taxIds = new Set();
  getAllPaperTaxonomyLinks().forEach(pt => {
    if (paperIds.has(pt.PaperID) && !isSolutionMethodId(pt.TaxID)) taxIds.add(pt.TaxID);
  });
  return taxIds;
}

/**
 * No paperu ID kopas iegūst saistītos solution method ID.
 */
function getMethodIdsFromPaperIds(paperIds) {
  const methodIds = new Set();
  getAllPaperTaxonomyLinks().forEach(pt => {
    if (paperIds.has(pt.PaperID) && isSolutionMethodId(pt.TaxID)) methodIds.add(pt.TaxID);
  });
  return methodIds;
}

/**
 * No taxonomy ID kopas iegūst saistīto requirement ID kopu.
 * Izmanto REQ_TAX keša masīvu — { ReqID, TaxID }.
 */
function getReqIdsFromTaxIds(taxIds) {
  const reqIds = new Set();
  if (!taxIds || taxIds.size === 0) return reqIds;
  const links = getAllRequirementTaxonomyLinks(); // { ReqID, TaxID }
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