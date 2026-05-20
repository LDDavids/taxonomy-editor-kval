/**
 * taxonomyService.js — Taxonomy / methods CRUD un palīgfunkcijas.
 */

function getAllTaxonomy() {
  return TAXONOMY.slice();
}

function getTaxonomyById(id) {
  return TAXONOMY.find(item => item.id === id) || null;
}

function isSolutionMethodId(tid) {
  return typeof tid === "string" && (tid === "SM" || tid.startsWith("SM"));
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
