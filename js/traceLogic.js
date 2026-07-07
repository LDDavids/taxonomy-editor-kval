/**
 * traceLogic.js — Sākumpunkta-atkarīga traceability loģika.
 */

function traceFromPaperSelection(selectedPaperIds, mode) {
  const relationMode = mode === "AND" ? "AND" : "OR";
  const taxonomy = getTaxIdsFromPaperIds(selectedPaperIds, relationMode);
  const taxonomyDisplayContext = expandTaxIdsForChildContext(taxonomy);
  const taxonomyRelationshipContext = expandTaxIdsForContext(taxonomy);
  const taxonomyWeakContext = setDifference(taxonomyRelationshipContext, taxonomy);
  const methods = getMethodIdsFromPaperIds(selectedPaperIds, relationMode);
  const requirements = getReqIdsFromTaxIds(taxonomy, "OR");
  const requirementContext = setDifference(getReqIdsFromTaxIds(taxonomyWeakContext, "OR"), requirements);

  return {
    papers: new Set(selectedPaperIds),
    taxonomy,
    taxonomyContext: taxonomyDisplayContext,
    methods,
    requirements,
    requirementContext
  };
}

function traceFromRequirementSelection(selectedRequirementIds, mode) {
  const taxonomy = new Set();
  getAllRequirementTaxonomyLinks().forEach(link => {
    if (selectedRequirementIds.has(link.ReqID)) taxonomy.add(link.TaxID);
  });

  const paperMode = mode === "AND" ? "AND" : "OR";
  const taxonomyDisplayContext = expandTaxIdsForChildContext(taxonomy);
  const taxonomyRelationshipContext = expandTaxIdsForContext(taxonomy);
  const taxonomyWeakContext = setDifference(taxonomyRelationshipContext, taxonomy);
  const papers = taxonomy.size > 0 ? filterPaperIdsByTaxIds(taxonomy, paperMode) : new Set();
  const paperContext = taxonomyWeakContext.size > 0
    ? setDifference(filterPaperIdsByTaxIds(taxonomyWeakContext, paperMode), papers)
    : new Set();
  const methods = getMethodIdsFromPaperIds(papers, "OR");
  const methodContext = setDifference(getMethodIdsFromPaperIds(paperContext, "OR"), methods);

  return {
    papers,
    paperContext,
    taxonomy,
    taxonomyContext: taxonomyDisplayContext,
    methods,
    methodContext,
    requirements: new Set(selectedRequirementIds)
  };
}

function traceFromTaxonomySelection(selectedTaxonomyIds, mode) {
  const taxonomy = new Set(selectedTaxonomyIds);
  const taxonomyDisplayContext = expandTaxIdsForChildContext(taxonomy);
  const taxonomyRelationshipContext = expandTaxIdsForContext(taxonomy);
  const taxonomyWeakContext = setDifference(taxonomyRelationshipContext, taxonomy);
  const papers = filterPaperIdsByTaxIds(taxonomy, mode);
  const paperContext = taxonomyWeakContext.size > 0
    ? setDifference(filterPaperIdsByTaxIds(taxonomyWeakContext, mode), papers)
    : new Set();
  const requirements = getReqIdsFromTaxIds(taxonomy, "OR");
  const requirementContext = setDifference(getReqIdsFromTaxIds(taxonomyWeakContext, "OR"), requirements);
  const methods = getMethodIdsFromPaperIds(papers, "OR");
  const methodContext = setDifference(getMethodIdsFromPaperIds(paperContext, "OR"), methods);

  return {
    papers,
    paperContext,
    taxonomy,
    taxonomyContext: taxonomyDisplayContext,
    methods,
    methodContext,
    requirements,
    requirementContext
  };
}

function traceFromMethodSelection(selectedMethodIds, mode) {
  const methods = new Set(selectedMethodIds);
  const papers = filterPaperIdsByMethodIds(methods, mode);
  const taxonomy = getTaxIdsFromPaperIds(papers, "OR");
  const taxonomyDisplayContext = expandTaxIdsForChildContext(taxonomy);
  const taxonomyRelationshipContext = expandTaxIdsForContext(taxonomy);
  const taxonomyWeakContext = setDifference(taxonomyRelationshipContext, taxonomy);
  const requirements = getReqIdsFromTaxIds(taxonomy, "OR");
  const requirementContext = setDifference(getReqIdsFromTaxIds(taxonomyWeakContext, "OR"), requirements);

  return {
    papers,
    taxonomy,
    taxonomyContext: taxonomyDisplayContext,
    methods,
    requirements,
    requirementContext
  };
}

function setDifference(left, right) {
  const result = new Set(left || []);
  (right || new Set()).forEach(id => result.delete(id));
  return result;
}
