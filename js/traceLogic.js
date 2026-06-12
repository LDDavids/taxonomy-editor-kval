/**
 * traceLogic.js — Sākumpunkta-atkarīga traceability loģika.
 */

function traceFromPaperSelection(selectedPaperIds, mode) {
  const relationMode = mode === "AND" ? "AND" : "OR";
  const taxonomy = getTaxIdsFromPaperIds(selectedPaperIds, relationMode);
  const methods = getMethodIdsFromPaperIds(selectedPaperIds, relationMode);
  const requirements = getReqIdsFromTaxIds(taxonomy, "OR");

  return {
    papers: new Set(selectedPaperIds),
    taxonomy,
    methods,
    requirements
  };
}

function traceFromRequirementSelection(selectedRequirementIds, mode) {
  const taxonomy = new Set();
  getAllRequirementTaxonomyLinks().forEach(link => {
    if (selectedRequirementIds.has(link.ReqID)) taxonomy.add(link.TaxID);
  });

  const paperMode = mode === "AND" ? "AND" : "OR";
  const papers = taxonomy.size > 0 ? filterPaperIdsByTaxIds(taxonomy, paperMode) : new Set();
  const methods = getMethodIdsFromPaperIds(papers, "OR");

  return {
    papers,
    taxonomy,
    methods,
    requirements: new Set(selectedRequirementIds)
  };
}

function traceFromTaxonomySelection(selectedTaxonomyIds, mode) {
  const taxonomy = new Set(selectedTaxonomyIds);
  const papers = filterPaperIdsByTaxIds(taxonomy, mode);
  const requirements = getReqIdsFromTaxIds(taxonomy, "OR");
  const methods = getMethodIdsFromPaperIds(papers, "OR");

  return {
    papers,
    taxonomy,
    methods,
    requirements
  };
}

function traceFromMethodSelection(selectedMethodIds, mode) {
  const methods = new Set(selectedMethodIds);
  const papers = filterPaperIdsByMethodIds(methods, mode);
  const taxonomy = getTaxIdsFromPaperIds(papers, "OR");
  const requirements = getReqIdsFromTaxIds(taxonomy, "OR");

  return {
    papers,
    taxonomy,
    methods,
    requirements
  };
}
