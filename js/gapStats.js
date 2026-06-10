/**
 * gapStats.js — Kopīga gap map statusa aprēķināšana index un saišu paneļiem.
 */

function getGapMapStatus(paperCount, requirementCount) {
  if (paperCount > 0 && requirementCount === 0) return "missing-requirements";
  if (paperCount === 0 && requirementCount > 0) return "missing-papers";
  if (paperCount > 0 && requirementCount > 0) return "covered";
  return "empty";
}

function getPaperTaxonomyLinksForGap() {
  if (typeof getAllPaperTaxonomyLinks === "function") return getAllPaperTaxonomyLinks();
  return typeof PAPER_TAX !== "undefined" ? PAPER_TAX.slice() : [];
}

function getRequirementTaxonomyLinksForGap() {
  if (typeof getAllRequirementTaxonomyLinks === "function") return getAllRequirementTaxonomyLinks();
  return typeof REQ_TAX !== "undefined" ? REQ_TAX.slice() : [];
}

function getPaperMethodLinksForGap() {
  if (typeof getAllPaperMethodLinks === "function") return getAllPaperMethodLinks();
  return typeof PAPER_METHOD !== "undefined" ? PAPER_METHOD.slice() : [];
}

function getTaxonomyGapStats(taxonomyId) {
  const paperIds = new Set();
  const requirementIds = new Set();

  getPaperTaxonomyLinksForGap().forEach(link => {
    if (link.TaxID === taxonomyId) paperIds.add(link.PaperID);
  });
  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (link.TaxID === taxonomyId) requirementIds.add(link.ReqID);
  });

  const paperCount = paperIds.size;
  const requirementCount = requirementIds.size;
  return {
    paperCount,
    requirementCount,
    linkCount: paperCount + requirementCount,
    status: getGapMapStatus(paperCount, requirementCount)
  };
}

function getRequirementGapStats(requirementId) {
  const taxonomyIds = new Set();
  const paperIds = new Set();

  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (link.ReqID === requirementId) taxonomyIds.add(link.TaxID);
  });
  getPaperTaxonomyLinksForGap().forEach(link => {
    if (taxonomyIds.has(link.TaxID)) paperIds.add(link.PaperID);
  });

  const taxonomyCount = taxonomyIds.size;
  const paperCount = paperIds.size;
  return {
    taxonomyCount,
    paperCount,
    linkCount: taxonomyCount + paperCount,
    status: getGapMapStatus(paperCount, taxonomyCount)
  };
}

function getPaperGapStats(paperId) {
  const taxonomyIds = new Set();
  const requirementIds = new Set();

  getPaperTaxonomyLinksForGap().forEach(link => {
    if (link.PaperID === paperId) taxonomyIds.add(link.TaxID);
  });
  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (taxonomyIds.has(link.TaxID)) requirementIds.add(link.ReqID);
  });

  const taxonomyCount = taxonomyIds.size;
  const requirementCount = requirementIds.size;
  return {
    taxonomyCount,
    requirementCount,
    linkCount: taxonomyCount + requirementCount,
    status: getGapMapStatus(taxonomyCount, requirementCount)
  };
}

function getMethodGapStats(methodId) {
  const paperIds = new Set();
  const taxonomyIds = new Set();
  const requirementIds = new Set();

  getPaperMethodLinksForGap().forEach(link => {
    if (link.MethodID === methodId) paperIds.add(link.PaperID);
  });
  getPaperTaxonomyLinksForGap().forEach(link => {
    if (paperIds.has(link.PaperID)) taxonomyIds.add(link.TaxID);
  });
  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (taxonomyIds.has(link.TaxID)) requirementIds.add(link.ReqID);
  });

  const paperCount = paperIds.size;
  const requirementCount = requirementIds.size;
  return {
    paperCount,
    requirementCount,
    linkCount: paperCount + requirementCount,
    status: getGapMapStatus(paperCount, requirementCount)
  };
}
