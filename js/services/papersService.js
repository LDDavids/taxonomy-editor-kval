/**
 * papersService.js — Papers CRUD un paper-taxonomy saistīšanas palīgfunkcijas.
 */

function getAllPapers() {
  return PAPERS.slice();
}

function getPaperById(id) {
  return PAPERS.find(paper => paper.id === id) || null;
}

function createPaper(paper) {
  if (!paper || typeof paper.id !== "string" || paper.id.trim() === "") {
    throw new Error("Paper must have a non-empty id.");
  }
  if (getPaperById(paper.id)) {
    throw new Error(`Paper with id '${paper.id}' already exists.`);
  }
  const newPaper = {
    id: paper.id,
    title: paper.title || "",
    authors: paper.authors || "",
    year: paper.year || null,
    ...paper
  };
  PAPERS.push(newPaper);
  return newPaper;
}

function updatePaper(id, updates) {
  const paper = getPaperById(id);
  if (!paper) return null;
  Object.assign(paper, updates);
  return paper;
}

function deletePaper(id) {
  const index = PAPERS.findIndex(paper => paper.id === id);
  if (index === -1) return false;
  PAPERS.splice(index, 1);
  for (let i = PAPER_TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (PAPER_TAXONOMY[i].paper_id === id) {
      PAPER_TAXONOMY.splice(i, 1);
    }
  }
  return true;
}

function getAllPaperTaxonomyLinks() {
  return PAPER_TAXONOMY.slice();
}

function getPaperTaxonomyIds(paperId) {
  return new Set(
    PAPER_TAXONOMY
      .filter(link => link.paper_id === paperId)
      .map(link => link.taxonomy_id)
  );
}

function setPaperTaxonomyIds(paperId, taxonomyIds) {
  for (let i = PAPER_TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (PAPER_TAXONOMY[i].paper_id === paperId) {
      PAPER_TAXONOMY.splice(i, 1);
    }
  }
  if (taxonomyIds && taxonomyIds.size > 0) {
    taxonomyIds.forEach(taxId => {
      PAPER_TAXONOMY.push({ paper_id: paperId, taxonomy_id: taxId });
    });
  }
  return getPaperTaxonomyIds(paperId);
}

function addPaperTaxonomyIds(paperId, taxonomyIds) {
  const current = getPaperTaxonomyIds(paperId);
  taxonomyIds.forEach(taxId => {
    if (!current.has(taxId)) {
      PAPER_TAXONOMY.push({ paper_id: paperId, taxonomy_id: taxId });
    }
  });
  return getPaperTaxonomyIds(paperId);
}

function removePaperTaxonomyIds(paperId, taxonomyIds) {
  for (let i = PAPER_TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (PAPER_TAXONOMY[i].paper_id === paperId && taxonomyIds.has(PAPER_TAXONOMY[i].taxonomy_id)) {
      PAPER_TAXONOMY.splice(i, 1);
    }
  }
  return getPaperTaxonomyIds(paperId);
}
