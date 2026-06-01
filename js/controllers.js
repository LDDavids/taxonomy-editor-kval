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
  if (reqIds && reqIds.size > 0) addAll(paperIds, filterPaperIdsByReqIds(reqIds));
  if (taxIds && taxIds.size > 0) addAll(paperIds, filterPaperIdsByTaxIds(taxIds));
  return paperIds;
}

function getReqIdsFromPaperAndTaxIds(paperIds, taxIds) {
  const reqIds = getReqIdsFromPaperIds(paperIds);
  addAll(reqIds, getReqIdsFromTaxIds(taxIds));
  return reqIds;
}

// Papers izvēle — paper_tax → taxonomy, paper_method → methods, paper_req/req_tax → requirements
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

// Requirements izvēle — req_tax → taxonomy, paper_req/paper_tax → papers → paper_method → methods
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

// Taxonomy izvēle — req_tax/paper_req → requirements, paper_tax → papers, paper_method → methods
function updateFromTaxonomySelection() {
  const paperIds  = filterPaperIdsByTaxIds(selected.taxonomy);
  const reqIds    = getReqIdsFromPaperAndTaxIds(paperIds, selected.taxonomy);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  renderTaxonomy(new Set(selected.taxonomy), true);
  renderRequirements(reqIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

// Methods izvēle — paper_method → papers → paper_tax → taxonomy, paper_req/req_tax → requirements
function updateFromMethodSelection() {
  const paperIds = filterPaperIdsByMethodIds(selected.methods);
  const taxIds   = getTaxIdsFromPaperIds(paperIds);
  const reqIds   = getReqIdsFromPaperAndTaxIds(paperIds, taxIds);

  renderMethods(new Set(selected.methods), true);
  renderPapers(paperIds, false);
  renderTaxonomy(taxIds, false);
  renderRequirements(reqIds, false);
}
