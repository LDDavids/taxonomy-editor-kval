/**
 * dataService.js — Datu slānis un CRUD palīgfunkcijas.
 *
 * Šeit glabājas lokālas datu operācijas uz globālajiem datu masīviem.
 * Nākotnē var aizstāt šo slāni ar MongoDB vai citu NoSQL datu bāzi.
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

function getAllTaxonomy() {
  return TAXONOMY.slice();
}

function getTaxonomyById(id) {
  return TAXONOMY.find(item => item.id === id) || null;
}

function getAllRequirements() {
  return REQUIREMENTS.slice();
}

function getRequirementById(id) {
  return REQUIREMENTS.find(req => req.id === id) || null;
}

function getAllPaperTaxonomyLinks() {
  return PAPER_TAXONOMY.slice();
}

function getAllRequirementTaxonomyLinks() {
  return REQUIREMENT_TAXONOMY.slice();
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

function getAllMethods() {
  return TAXONOMY.filter(item => isSolutionMethodId(item.id));
}

function getMethodById(id) {
  const method = getTaxonomyById(id);
  return method && isSolutionMethodId(id) ? method : null;
}

function createTaxonomyItem(item) {
  if (!item || typeof item.id !== "string" || item.id.trim() === "") {
    throw new Error("Taxonomy item must have a non-empty id.");
  }
  if (getTaxonomyById(item.id)) {
    throw new Error(`Taxonomy item with id '${item.id}' already exists.`);
  }
  const newItem = {
    id: item.id,
    label: item.label || "",
    parent: item.parent || null,
    description: item.description || "",
    ...item
  };
  TAXONOMY.push(newItem);
  return newItem;
}

function updateTaxonomyItem(id, updates) {
  const item = getTaxonomyById(id);
  if (!item) return null;
  Object.assign(item, updates);
  return item;
}

function deleteTaxonomyItem(id) {
  const removeIds = new Set();
  function collectDescendants(targetId) {
    removeIds.add(targetId);
    TAXONOMY.filter(item => item.parent === targetId).forEach(child => collectDescendants(child.id));
  }
  collectDescendants(id);

  for (let i = TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (removeIds.has(TAXONOMY[i].id)) {
      TAXONOMY.splice(i, 1);
    }
  }

  for (let i = PAPER_TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (removeIds.has(PAPER_TAXONOMY[i].taxonomy_id)) {
      PAPER_TAXONOMY.splice(i, 1);
    }
  }

  for (let i = REQUIREMENT_TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (removeIds.has(REQUIREMENT_TAXONOMY[i].taxonomyId)) {
      REQUIREMENT_TAXONOMY.splice(i, 1);
    }
  }

  return Array.from(removeIds);
}
