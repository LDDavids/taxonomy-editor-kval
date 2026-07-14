/**
 * gapStats.js — Kopīga gap map statusa aprēķināšana index un saišu paneļiem.
 */

function getGapMapStatus(paperCount, requirementCount) {
  if (paperCount > 0 && requirementCount === 0) return "missing-requirements";
  if (paperCount === 0 && requirementCount > 0) return "missing-papers";
  if (paperCount > 0 && requirementCount > 0) return "covered";
  return "empty";
}

function getConnectionSideStatus(count) {
  if (count > 1) return "green";
  if (count === 1) return "orange";
  return "red";
}

function getConnectionVisualClasses({ leftCount = null, rightCount = null, leftStatus = null, rightStatus = null, parent = false } = {}) {
  if (parent) return "parent-node";

  const classes = [];
  const resolvedLeftStatus = leftStatus || (leftCount === null ? null : getConnectionSideStatus(leftCount));
  const resolvedRightStatus = rightStatus || (rightCount === null ? null : getConnectionSideStatus(rightCount));

  if (resolvedLeftStatus) classes.push(`conn-side-left-${resolvedLeftStatus}`);
  if (resolvedRightStatus) classes.push(`conn-side-right-${resolvedRightStatus}`);

  if (resolvedLeftStatus && resolvedRightStatus) {
    if (resolvedLeftStatus === "red" && resolvedRightStatus === "red") {
      classes.push("conn-bg-red");
    } else if (resolvedLeftStatus !== "green" && resolvedRightStatus !== "green") {
      classes.push("conn-bg-orange");
    }
  }

  return classes.join(" ");
}

const taxonomyGapIndexCache = new Map();
const taxonomyGapStatsCache = new Map();

function getPaperTaxonomyLinksForGap() {
  if (typeof PAPER_TAX !== "undefined") return PAPER_TAX;
  if (typeof getAllPaperTaxonomyLinks === "function") return getAllPaperTaxonomyLinks();
  return [];
}

function getRequirementTaxonomyLinksForGap() {
  if (typeof REQ_TAX !== "undefined") return REQ_TAX;
  if (typeof getAllRequirementTaxonomyLinks === "function") return getAllRequirementTaxonomyLinks();
  return [];
}

function getPaperMethodLinksForGap() {
  if (typeof PAPER_METHOD !== "undefined") return PAPER_METHOD;
  if (typeof getAllPaperMethodLinks === "function") return getAllPaperMethodLinks();
  return [];
}

function getTaxonomyItemsForGap() {
  if (typeof TAXONOMY !== "undefined") return TAXONOMY;
  if (typeof getAllTaxonomy === "function") return getAllTaxonomy();
  return [];
}

function getTaxonomyGapIndex() {
  const taxonomy = getTaxonomyItemsForGap();
  const first = taxonomy[0];
  const last = taxonomy[taxonomy.length - 1];
  const signature = [
    taxonomy.length,
    first ? first.ID : "",
    first ? first.ParentID || "" : "",
    last ? last.ID : "",
    last ? last.ParentID || "" : ""
  ].join("|");
  const cached = taxonomyGapIndexCache.get(signature);
  if (cached) return cached;

  const byId = Object.fromEntries(taxonomy.map(item => [item.ID, item]));
  const childrenByParent = new Map();
  taxonomy.forEach(item => {
    const parentKey = item.ParentID || "";
    if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
    childrenByParent.get(parentKey).push(item);
  });

  const descendantsById = new Map();
  function descendantsFor(id) {
    if (descendantsById.has(id)) return descendantsById.get(id);
    const result = new Set();
    (childrenByParent.get(id) || []).forEach(child => {
      result.add(child.ID);
      descendantsFor(child.ID).forEach(descendantId => result.add(descendantId));
    });
    descendantsById.set(id, result);
    return result;
  }

  const ancestorsById = new Map();
  function ancestorsFor(id) {
    if (ancestorsById.has(id)) return ancestorsById.get(id);
    const result = new Set();
    let current = byId[id];
    while (current && current.ParentID) {
      result.add(current.ParentID);
      current = byId[current.ParentID];
    }
    ancestorsById.set(id, result);
    return result;
  }

  taxonomy.forEach(item => {
    descendantsFor(item.ID);
    ancestorsFor(item.ID);
  });

  const index = { descendantsById, ancestorsById, signature };
  taxonomyGapIndexCache.set(signature, index);
  return index;
}

function taxonomyIdsAreCompatible(leftId, rightId) {
  if (!leftId || !rightId) return false;
  if (leftId === rightId) return true;
  const index = getTaxonomyGapIndex();
  return (index.descendantsById.get(leftId) || new Set()).has(rightId)
    || (index.ancestorsById.get(leftId) || new Set()).has(rightId);
}

function taxonomySetHasCompatibleId(taxonomyIds, linkedTaxId) {
  return [...taxonomyIds].some(taxonomyId => taxonomyIdsAreCompatible(taxonomyId, linkedTaxId));
}

function getTaxonomyGapStats(taxonomyId) {
  const index = getTaxonomyGapIndex();
  const cacheKey = `${index.signature}|${taxonomyId}`;
  const cached = taxonomyGapStatsCache.get(cacheKey);
  if (cached) return cached;

  const paperIds = new Set();
  const requirementIds = new Set();
  const directPaperIds = new Set();
  const directRequirementIds = new Set();
  const methodIds = new Set();

  getPaperTaxonomyLinksForGap().forEach(link => {
    if (link.TaxID === taxonomyId) directPaperIds.add(link.PaperID);
    if (taxonomyIdsAreCompatible(taxonomyId, link.TaxID)) paperIds.add(link.PaperID);
  });
  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (link.TaxID === taxonomyId) directRequirementIds.add(link.ReqID);
    if (taxonomyIdsAreCompatible(taxonomyId, link.TaxID)) requirementIds.add(link.ReqID);
  });
  getPaperMethodLinksForGap().forEach(link => {
    if (paperIds.has(link.PaperID)) methodIds.add(link.MethodID);
  });

  const paperCount = paperIds.size;
  const requirementCount = requirementIds.size;
  const methodCount = methodIds.size;
  const stats = {
    paperCount,
    requirementCount,
    methodCount,
    directPaperCount: directPaperIds.size,
    directRequirementCount: directRequirementIds.size,
    directLinkCount: directPaperIds.size + directRequirementIds.size,
    linkCount: paperCount + requirementCount,
    status: getGapMapStatus(paperCount, requirementCount)
  };
  taxonomyGapStatsCache.set(cacheKey, stats);
  return stats;
}

function hasTaxonomyChildren(taxonomyId, taxonomy = getAllTaxonomy()) {
  return taxonomy.some(item => item.ParentID === taxonomyId);
}

function getTaxonomyVisualStatus(taxonomyId, hasChildren = hasTaxonomyChildren(taxonomyId)) {
  return hasChildren ? "parent-node" : getTaxonomyGapStats(taxonomyId).status;
}

function getTaxonomyConnectionClasses(taxonomyId, hasChildren = hasTaxonomyChildren(taxonomyId)) {
  const stats = getTaxonomyGapStats(taxonomyId);
  return getConnectionVisualClasses({
    leftCount: stats.requirementCount,
    rightCount: stats.paperCount,
    parent: hasChildren
  });
}

function getRequirementConnectionClasses(requirementId) {
  const stats = getRequirementGapStats(requirementId);
  const rightStatus = stats.paperCount > 0
    ? "green"
    : stats.taxonomyCount > 0 ? "orange" : "red";
  return getConnectionVisualClasses({ rightStatus });
}

function getPaperConnectionClasses(paperId) {
  const stats = getPaperGapStats(paperId);
  const leftStatus = stats.requirementCount > 0
    ? "green"
    : stats.taxonomyCount > 0 ? "orange" : "red";
  return getConnectionVisualClasses({
    leftStatus,
    rightCount: stats.methodCount
  });
}

function getMethodConnectionClasses(methodId, hasChildren = false) {
  const stats = getMethodGapStats(methodId);
  return getConnectionVisualClasses({
    leftCount: stats.paperCount,
    parent: hasChildren
  });
}

function getTaxonomyGapInfo(taxonomyId) {
  const stats = getTaxonomyGapStats(taxonomyId);
  const weakPaperCoverage = stats.requirementCount > 0
    && stats.paperCount > 0
    && (stats.paperCount < 3 || stats.directPaperCount === 0);

  if (stats.requirementCount > 0 && stats.paperCount === 0) {
    return buildTaxonomyGapInfo("gap-no-papers", "No Publications", stats, "Requirements are connected to this Problem Feature, but no Publications match it.");
  }
  if (weakPaperCoverage) {
    return buildTaxonomyGapInfo("gap-weak-coverage", "Weak coverage", stats, "Publications were found, but the coverage is limited or only indirect.");
  }
  if (stats.requirementCount > 0 && stats.paperCount >= 3 && stats.methodCount <= 1) {
    return buildTaxonomyGapInfo("gap-low-methods", "Low Solution Feature diversity", stats, "The problem area is covered by Publications, but the range of Solution Features is narrow.");
  }
  if (stats.paperCount > 0 && stats.requirementCount === 0) {
    return buildTaxonomyGapInfo("gap-literature-only", "No Requirements", stats, "This Problem Feature is covered by Publications, but the analyzed Requirement set does not currently express a matching industrial need.");
  }
  if (stats.paperCount === 0 && stats.requirementCount === 0) {
    return buildTaxonomyGapInfo("gap-unused", "Unused Problem Feature", stats, "This Problem Feature currently has no connections.");
  }
  if (stats.paperCount > 0 && stats.requirementCount > 0) {
    return buildTaxonomyGapInfo("", "Covered", stats, "This Problem Feature has connected Requirements and Publications.");
  }
  return null;
}

function buildTaxonomyGapInfo(className, label, stats, explanation) {
  return {
    className,
    title: `${label}. ${explanation} Requirements: ${stats.requirementCount}; Publications: ${stats.paperCount}; Solution Features: ${stats.methodCount}.`
  };
}

function buildGapInfo(className, label, explanation, counts) {
  return {
    className,
    title: `${label}. ${explanation} ${counts}`
  };
}

function getRequirementGapInfo(requirementId) {
  const stats = getRequirementGapStats(requirementId);
  const counts = `Problem Features: ${stats.taxonomyCount}; Publications: ${stats.paperCount}.`;
  if (stats.status === "missing-papers") {
    return buildGapInfo(stats.status, "No Publications", "The Requirement is linked to Problem Features, but no matching Publications were found.", counts);
  }
  if (stats.status === "missing-requirements") {
    return buildGapInfo(stats.status, "No Problem Feature links", "The Requirement has no direct Problem Feature links, but there is indirect Publication coverage.", counts);
  }
  if (stats.status === "covered") {
    return buildGapInfo(stats.status, "Covered", "The Requirement has Problem Feature links and matching Publications.", counts);
  }
  return buildGapInfo(stats.status, "No connections", "The Requirement currently has no Problem Feature links or matching Publications.", counts);
}

function getPaperGapInfo(paperId) {
  const stats = getPaperGapStats(paperId);
  const counts = `Problem Features: ${stats.taxonomyCount}; Requirements: ${stats.requirementCount}; Solution Features: ${stats.methodCount}.`;
  if (stats.status === "gap-low-methods") {
    return buildGapInfo(stats.status, "No Solution Features", "The Publication has no connected Solution Features.", counts);
  }
  if (stats.status === "missing-requirements") {
    return buildGapInfo(stats.status, "No Requirements", "The Publication has Problem Feature links, but no matching Requirements were found.", counts);
  }
  if (stats.status === "missing-papers") {
    return buildGapInfo(stats.status, "No Problem Feature links", "The Publication has no Problem Feature links, but there is indirect Requirement coverage.", counts);
  }
  if (stats.status === "covered") {
    return buildGapInfo(stats.status, "Covered", "The Publication has Problem Feature links and matching Requirements.", counts);
  }
  return buildGapInfo(stats.status, "No connections", "The Publication currently has no Problem Feature links or matching Requirements.", counts);
}

function getMethodGapInfo(methodId) {
  const stats = getMethodGapStats(methodId);
  const counts = `Publications: ${stats.paperCount}; Requirements: ${stats.requirementCount}.`;
  if (stats.status === "missing-requirements") {
    return buildGapInfo(stats.status, "No Requirements", "The Solution Feature is used in Publications, but no matching Requirements were found.", counts);
  }
  if (stats.status === "missing-papers") {
    return buildGapInfo(stats.status, "No Publications", "The Solution Feature has no connected Publications.", counts);
  }
  if (stats.status === "covered") {
    return buildGapInfo(stats.status, "Covered", "The Solution Feature is used in Publications with matching Requirements.", counts);
  }
  return buildGapInfo(stats.status, "No connections", "The Solution Feature currently has no connected Publications or Requirements.", counts);
}

function getRequirementGapStats(requirementId) {
  const taxonomyIds = new Set();
  const paperIds = new Set();

  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (link.ReqID === requirementId) taxonomyIds.add(link.TaxID);
  });
  getPaperTaxonomyLinksForGap().forEach(link => {
    if (taxonomySetHasCompatibleId(taxonomyIds, link.TaxID)) paperIds.add(link.PaperID);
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
  const methodIds = new Set();

  getPaperTaxonomyLinksForGap().forEach(link => {
    if (link.PaperID === paperId) taxonomyIds.add(link.TaxID);
  });
  getPaperMethodLinksForGap().forEach(link => {
    if (link.PaperID === paperId) methodIds.add(link.MethodID);
  });
  getRequirementTaxonomyLinksForGap().forEach(link => {
    if (taxonomySetHasCompatibleId(taxonomyIds, link.TaxID)) requirementIds.add(link.ReqID);
  });

  const taxonomyCount = taxonomyIds.size;
  const requirementCount = requirementIds.size;
  const methodCount = methodIds.size;
  return {
    taxonomyCount,
    requirementCount,
    methodCount,
    linkCount: taxonomyCount + requirementCount + methodCount,
    status: methodCount === 0 ? "gap-low-methods" : getGapMapStatus(taxonomyCount, requirementCount)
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
    if (taxonomySetHasCompatibleId(taxonomyIds, link.TaxID)) requirementIds.add(link.ReqID);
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
