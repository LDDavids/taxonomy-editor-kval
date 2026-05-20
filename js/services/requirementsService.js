/**
 * requirementsService.js — Requirements CRUD un requirement-taxonomy savienošanas palīgfunkcijas.
 */

function getAllRequirements() {
  return REQUIREMENTS.slice();
}

function getRequirementById(id) {
  return REQUIREMENTS.find(req => req.id === id) || null;
}

function createRequirement(requirement) {
  if (!requirement || typeof requirement.id !== "string" || requirement.id.trim() === "") {
    throw new Error("Requirement must have a non-empty id.");
  }
  if (getRequirementById(requirement.id)) {
    throw new Error(`Requirement with id '${requirement.id}' already exists.`);
  }
  const newRequirement = {
    id: requirement.id,
    description: requirement.description || "",
    group: requirement.group || null,
    parent: requirement.parent || null,
    ...requirement
  };
  REQUIREMENTS.push(newRequirement);
  return newRequirement;
}

function updateRequirement(id, updates) {
  const requirement = getRequirementById(id);
  if (!requirement) return null;
  Object.assign(requirement, updates);
  return requirement;
}

function deleteRequirement(id) {
  const index = REQUIREMENTS.findIndex(req => req.id === id);
  if (index === -1) return false;
  REQUIREMENTS.splice(index, 1);
  for (let i = REQUIREMENT_TAXONOMY.length - 1; i >= 0; i -= 1) {
    if (REQUIREMENT_TAXONOMY[i].reqId === id) {
      REQUIREMENT_TAXONOMY.splice(i, 1);
    }
  }
  return true;
}

function getAllRequirementTaxonomyLinks() {
  return REQUIREMENT_TAXONOMY.slice();
}
