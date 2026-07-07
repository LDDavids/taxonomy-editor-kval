/**
 * filters.js — Filtrēšanas loģika.
 * PAPER_TAX  — { PaperID, TaxID }    paper↔taxonomy
 * PAPER_METHOD — { PaperID, MethodID } paper↔method
 * REQ_TAX    — { ReqID, TaxID }      requirement↔taxonomy
 */

function getAllPaperIds() {
  return new Set(getAllPapers().map(p => p.ID));
}

function getDescendantIds(rootId, items) {
  const result = new Set();
  function collect(parentId) {
    items
      .filter(item => item.ParentID === parentId)
      .forEach(child => {
        result.add(child.ID);
        collect(child.ID);
      });
  }
  collect(rootId);
  return result;
}

function getAncestorIds(rootId, items) {
  const byId = Object.fromEntries(items.map(item => [item.ID, item]));
  const result = new Set();
  let current = byId[rootId];
  while (current && current.ParentID) {
    result.add(current.ParentID);
    current = byId[current.ParentID];
  }
  return result;
}

function expandTreeIds(ids, items) {
  const expanded = new Set(ids || []);
  expanded.forEach(id => {
    getDescendantIds(id, items).forEach(childId => expanded.add(childId));
  });
  return expanded;
}

function getTaxonomyBranchIds(rootId) {
  return new Set([rootId, ...getDescendantIds(rootId, getAllTaxonomy())]);
}

function getMethodBranchIds(rootId) {
  return new Set([rootId, ...getDescendantIds(rootId, getAllMethods())]);
}

function getTaxonomyAncestorIds(rootId) {
  return getAncestorIds(rootId, getAllTaxonomy());
}

function getMethodAncestorIds(rootId) {
  return getAncestorIds(rootId, getAllMethods());
}

function getExpandedSelectedTaxonomyIds() {
  return expandTreeIds(selected.taxonomy, getAllTaxonomy());
}

function getExpandedSelectedMethodIds() {
  return expandTreeIds(selected.methods, getAllMethods());
}

function expandTaxIdsForContext(taxIds) {
  const taxonomy = getAllTaxonomy();
  const expanded = new Set(taxIds || []);
  [...expanded].forEach(id => {
    getDescendantIds(id, taxonomy).forEach(childId => expanded.add(childId));
    getAncestorIds(id, taxonomy).forEach(parentId => expanded.add(parentId));
  });
  return expanded;
}

function expandTaxIdsForChildContext(taxIds) {
  const taxonomy = getAllTaxonomy();
  const expanded = new Set(taxIds || []);
  [...expanded].forEach(id => {
    getDescendantIds(id, taxonomy).forEach(childId => expanded.add(childId));
  });
  return expanded;
}

// Filtrē rakstu ID pēc taxonomy ID kopas — izmanto PAPER_TAX
function filterPaperIdsByTaxIds(taxIds, mode = filterMode) {
  if (!taxIds || taxIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperTaxonomyLinks();
  if (mode === "OR") {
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

// Filtrē rakstu ID pēc method ID kopas — izmanto PAPER_METHOD
function filterPaperIdsByMethodIds(methodIds, mode = filterMode) {
  if (!methodIds || methodIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const links = getAllPaperMethodLinks();
  if (mode === "OR") {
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

// No rakstu ID kopas iegūst saistītos taxonomy ID — caur PAPER_TAX
function getTaxIdsFromPaperIds(paperIds, mode = "OR") {
  const taxIds = new Set();
  if (!paperIds || paperIds.size === 0) return taxIds;
  if (mode === "AND") {
    const selectedPaperIds = [...paperIds];
    getAllTaxonomy().forEach(taxonomyItem => {
      if (selectedPaperIds.every(paperId =>
        getAllPaperTaxonomyLinks().some(pt => pt.PaperID === paperId && pt.TaxID === taxonomyItem.ID)
      )) {
        taxIds.add(taxonomyItem.ID);
      }
    });
    return taxIds;
  }
  getAllPaperTaxonomyLinks().forEach(pt => {
    if (paperIds.has(pt.PaperID)) taxIds.add(pt.TaxID);
  });
  return taxIds;
}

// No rakstu ID kopas iegūst saistītos method ID — caur PAPER_METHOD
function getMethodIdsFromPaperIds(paperIds, mode = "OR") {
  const methodIds = new Set();
  if (!paperIds || paperIds.size === 0) return methodIds;
  if (mode === "AND") {
    const selectedPaperIds = [...paperIds];
    getAllMethods().forEach(method => {
      if (selectedPaperIds.every(paperId =>
        getAllPaperMethodLinks().some(pm => pm.PaperID === paperId && pm.MethodID === method.ID)
      )) {
        methodIds.add(method.ID);
      }
    });
    return methodIds;
  }
  getAllPaperMethodLinks().forEach(pm => {
    if (paperIds.has(pm.PaperID)) methodIds.add(pm.MethodID);
  });
  return methodIds;
}

// No taxonomy ID kopas iegūst saistīto requirement ID kopu — caur REQ_TAX
function getReqIdsFromTaxIds(taxIds, mode = filterMode) {
  const reqIds = new Set();
  if (!taxIds || taxIds.size === 0) return reqIds;
  const links = getAllRequirementTaxonomyLinks();
  if (mode === "OR") {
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
