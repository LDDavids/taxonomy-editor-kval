/**
 * controllers.js — Skata kontrolieri.
 * Atjaunināts jaunajiem saišu lauku nosaukumiem:
 *   PAPER_TAX  → { PaperID, TaxID }
 *   REQ_TAX    → { ReqID,   TaxID }
 */

function updateView() {
  if (selected.papers.size > 0)       return updateFromPaperSelection();
  if (selected.requirements.size > 0) return updateFromRequirementSelection();
  if (selected.taxonomy.size > 0)     return updateFromTaxonomySelection();
  if (selected.methods.size > 0)      return updateFromMethodSelection();
  showAllView();
}

function showAllView() {
  renderRequirements(null, true);
  renderTaxonomy([], true);
  renderPapers(null, true);
  renderMethods([], true);
}

function updateFromPaperSelection() {
  const taxIds    = new Set();
  const methodIds = new Set();

  getAllPaperTaxonomyLinks().forEach(pt => {
    if (selected.papers.has(pt.PaperID)) {
      if (isSolutionMethodId(pt.TaxID)) methodIds.add(pt.TaxID);
      else                               taxIds.add(pt.TaxID);
    }
  });
  const reqIds = getReqIdsFromTaxIds(taxIds);

  renderPapers(new Set(selected.papers), true);
  renderTaxonomy(taxIds, false);
  renderMethods(methodIds, false);
  renderRequirements(reqIds, false);
}

function updateFromRequirementSelection() {
  const taxIds = new Set();

  getAllRequirementTaxonomyLinks().forEach(rt => {
    if (selected.requirements.has(rt.ReqID)) taxIds.add(rt.TaxID);
  });
  const paperIds  = filterPaperIdsByTaxIds(taxIds);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  renderRequirements(new Set(selected.requirements), true);
  renderTaxonomy(taxIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

function updateFromTaxonomySelection() {
  const reqIds = new Set();

  getAllRequirementTaxonomyLinks().forEach(rt => {
    if (selected.taxonomy.has(rt.TaxID)) reqIds.add(rt.ReqID);
  });
  const paperIds  = filterPaperIdsByTaxIds(selected.taxonomy);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  renderTaxonomy(new Set(selected.taxonomy), true);
  renderRequirements(reqIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

function updateFromMethodSelection() {
  const paperIds = filterPaperIdsByMethodIds(selected.methods);
  const taxIds   = getTaxIdsFromPaperIds(paperIds);
  const reqIds   = getReqIdsFromTaxIds(taxIds);

  renderMethods(new Set(selected.methods), true);
  renderPapers(paperIds, false);
  renderTaxonomy(taxIds, false);
  renderRequirements(reqIds, false);
}