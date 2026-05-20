/**
 * filters.js — Filtrēšanas loģika.
 *
 * Satur palīgfunkcijas, kas aprēķina saistīto elementu ID kopas
 * atkarībā no izvēlētajiem taxonomy, paper vai method ID.
 * Izmanto globālos datus no data.js un stāvokli no state.js.
 */

// Uzbūvē ātras uzmeklēšanas vārdnīcu: taxonomy ID → taxonomy objekts.
function buildTaxById() {
  return Object.fromEntries(getAllTaxonomy().map(t => [t.id, t]));
}

/**
 * Atgriež visu taxonomy vecāku ID sarakstu dotajam taxonomy ID.
 * Izmantojams, lai zinātu, kuri vecāki jāparāda kā redzami.
 */
function ancestors(taxId) {
  const taxById = buildTaxById();
  const result = [];
  let current = taxById[taxId];
  while (current) {
    if (current.parent) result.push(current.parent);
    current = taxById[current.parent];
  }
  return result;
}

/**
 * Pārbauda, vai dotais taxonomy ID pieder "Solution Methods" apakškokam.
 * Solution Methods elementi sākas ar "SM".
 */
function isSolutionMethodId(tid) {
  return typeof tid === "string" && (tid === "SM" || tid.startsWith("SM"));
}

/**
 * Atgriež visu papīru ID kopu (bez filtra).
 */
function getAllPaperIds() {
  return new Set(getAllPapers().map(p => p.id));
}

/**
 * Filtrē papīru ID pēc taxonomy ID kopas.
 * OR režīmā: atgriež papīrus, kuriem ir vismaz viens no dotajiem taxonomy.
 * AND režīmā: atgriež papīrus, kuriem ir visi dotie taxonomy.
 */
function filterPaperIdsByTaxIds(taxIds) {
  if (!taxIds || taxIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const paperTaxonomyLinks = getAllPaperTaxonomyLinks();
  if (filterMode === "OR") {
    paperTaxonomyLinks.forEach(pt => {
      if (taxIds.has(pt.taxonomy_id)) paperIds.add(pt.paper_id);
    });
  } else {
    getAllPapers().forEach(p => {
      if ([...taxIds].every(t => paperTaxonomyLinks.some(pt => pt.paper_id === p.id && pt.taxonomy_id === t)))
        paperIds.add(p.id);
    });
  }
  return paperIds;
}

/**
 * Filtrē papīru ID pēc solution method ID kopas.
 * OR/AND loģika darbojas tāpat kā filterPaperIdsByTaxIds.
 */
function filterPaperIdsByMethodIds(methodIds) {
  if (!methodIds || methodIds.size === 0) return getAllPaperIds();
  const paperIds = new Set();
  const paperTaxonomyLinks = getAllPaperTaxonomyLinks();
  if (filterMode === "OR") {
    paperTaxonomyLinks.forEach(pt => {
      if (methodIds.has(pt.taxonomy_id)) paperIds.add(pt.paper_id);
    });
  } else {
    getAllPapers().forEach(p => {
      if ([...methodIds].every(m => paperTaxonomyLinks.some(pt => pt.paper_id === p.id && pt.taxonomy_id === m)))
        paperIds.add(p.id);
    });
  }
  return paperIds;
}

/**
 * No papīru ID kopas iegūst visus saistītos taxonomy ID
 * (izslēdzot solution methods).
 */
function getTaxIdsFromPaperIds(paperIds) {
  const taxIds = new Set();
  const paperTaxonomyLinks = getAllPaperTaxonomyLinks();
  paperTaxonomyLinks.forEach(pt => {
    if (paperIds.has(pt.paper_id) && !isSolutionMethodId(pt.taxonomy_id)) taxIds.add(pt.taxonomy_id);
  });
  return taxIds;
}

/**
 * No papīru ID kopas iegūst visus saistītos solution method ID.
 */
function getMethodIdsFromPaperIds(paperIds) {
  const methodIds = new Set();
  const paperTaxonomyLinks = getAllPaperTaxonomyLinks();
  paperTaxonomyLinks.forEach(pt => {
    if (paperIds.has(pt.paper_id) && isSolutionMethodId(pt.taxonomy_id)) methodIds.add(pt.taxonomy_id);
  });
  return methodIds;
}

/**
 * No taxonomy ID kopas iegūst saistīto requirement ID kopu.
 * OR režīmā — prasības, kas saistītas ar vismaz vienu izvēlēto taxonomy.
 * AND režīmā — prasības, kas saistītas ar visiem izvēlētajiem taxonomy ID.
 */
function getReqIdsFromTaxIds(taxIds) {
  const reqIds = new Set();
  if (!taxIds || taxIds.size === 0) return reqIds;
  const requirementLinks = getAllRequirementTaxonomyLinks();

  if (filterMode === "OR") {
    requirementLinks.forEach(rt => {
      if (taxIds.has(rt.taxonomyId)) reqIds.add(rt.reqId);
    });
  } else {
    getAllRequirements().forEach(req => {
      if ([...taxIds].every(t => requirementLinks.some(rt => rt.reqId === req.id && rt.taxonomyId === t))) {
        reqIds.add(req.id);
      }
    });
  }

  return reqIds;
}

/**
 * Iegūst requirement ID prefiksu (burtu daļa pirms "-").
 * Izmantojams grupēšanai pēc kategorijas, ja nav norādīts group lauks.
 */
function getReqPrefix(reqId) {
  return reqId.split("-")[0];
}
