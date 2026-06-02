/**
 * requirementsService.js — Requirements CRUD un Req_Tax saišu pārvaldība.
 */

function getAllRequirements() {
  return REQUIREMENTS.slice();
}

function getRequirementById(id) {
  return REQUIREMENTS.find(r => r.ID === id) || null;
}

function getAllGroups() {
  return GROUPS.slice();
}

function getGroupById(id) {
  return GROUPS.find(g => g.ID === id) || null;
}

// Atgriež grupas nosaukumu pēc GrupasID
function getGroupName(grupasId) {
  const group = getGroupById(grupasId);
  return group ? group.Nosaukums : grupasId;
}

function getAllRequirementTaxonomyLinks() {
  return REQ_TAX.slice(); // { ReqID, TaxID }
}

function getRequirementPaperIds(reqId) {
  return new Set(PAPER_REQ.filter(l => l.ReqID === reqId).map(l => l.PaperID));
}

async function createRequirement(requirement) {
  const res = await fetch(`${API}/requirements`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requirement)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function updateRequirement(id, updates) {
  const res = await fetch(`${API}/requirements/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function deleteRequirement(id) {
  const res = await fetch(`${API}/requirements/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

// Aizstāj visas taxonomy saites dotajai prasībai
async function setRequirementTaxonomyIds(reqId, taxIds) {
  const res = await fetch(`${API}/req-tax/${encodeURIComponent(reqId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taxIds: [...taxIds] })
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
}

async function updateRequirementLayout(updates) {
  await Promise.all(updates.map(({ id, ...fields }) =>
    fetch(`${API}/requirements/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields)
    }).then(async res => {
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    })
  ));
  await refreshCache();
}
