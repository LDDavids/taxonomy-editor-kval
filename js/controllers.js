/**
 * controllers.js — Skata kontrolieri.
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

function addAll(target, source) {
  source.forEach(id => target.add(id));
  return target;
}

function getPaperIdsFromReqAndTaxIds(reqIds, taxIds) {
  const paperIds = new Set();
  if (taxIds && taxIds.size > 0) addAll(paperIds, filterPaperIdsByTaxIds(taxIds));
  return paperIds;
}

function getReqIdsFromPaperAndTaxIds(paperIds, taxIds) {
  return getReqIdsFromTaxIds(taxIds);
}

// Papers izvēle — paper_tax → taxonomy, paper_method → methods, req_tax → requirements
function updateFromPaperSelection() {
  const taxIds    = new Set();
  const methodIds = new Set();

  getAllPaperTaxonomyLinks().forEach(pt => {
    if (selected.papers.has(pt.PaperID)) taxIds.add(pt.TaxID);
  });
  getAllPaperMethodLinks().forEach(pm => {
    if (selected.papers.has(pm.PaperID)) methodIds.add(pm.MethodID);
  });
  const reqIds = getReqIdsFromPaperAndTaxIds(selected.papers, taxIds);

  renderPapers(new Set(selected.papers), true);
  renderTaxonomy(taxIds, false);
  renderMethods(methodIds, false);
  renderRequirements(reqIds, false);
}

// Requirements izvēle — req_tax → taxonomy, paper_tax → papers → paper_method → methods
function updateFromRequirementSelection() {
  const taxIds = new Set();
  getAllRequirementTaxonomyLinks().forEach(rt => {
    if (selected.requirements.has(rt.ReqID)) taxIds.add(rt.TaxID);
  });
  const paperIds  = getPaperIdsFromReqAndTaxIds(selected.requirements, taxIds);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  renderRequirements(new Set(selected.requirements), true);
  renderTaxonomy(taxIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

// Taxonomy izvēle — req_tax → requirements, paper_tax → papers, paper_method → methods
function updateFromTaxonomySelection() {
  const taxIds    = getExpandedSelectedTaxonomyIds();
  const paperIds  = filterPaperIdsByTaxIds(taxIds);
  const reqIds    = getReqIdsFromPaperAndTaxIds(paperIds, taxIds);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  renderTaxonomy(taxIds, true);
  renderRequirements(reqIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

// Methods izvēle — paper_method → papers → paper_tax → taxonomy, req_tax → requirements
function updateFromMethodSelection() {
  const selectedMethodIds = getExpandedSelectedMethodIds();
  const paperIds = filterPaperIdsByMethodIds(selectedMethodIds);
  const taxIds   = getTaxIdsFromPaperIds(paperIds);
  const reqIds   = getReqIdsFromPaperAndTaxIds(paperIds, taxIds);

  renderMethods(selectedMethodIds, true);
  renderPapers(paperIds, false);
  renderTaxonomy(taxIds, false);
  renderRequirements(reqIds, false);
}
