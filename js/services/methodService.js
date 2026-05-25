/**
 * methodsService.js — Methods CRUD un Method_Tax saišu pārvaldība.
 * Lasīšana — no globālā keša (METHODS / METHOD_TAX).
 * Rakstīšana — caur API, pēc tam refreshCache().
 */

function getAllMethods() {
  return METHODS.slice();
}

function getMethodById(id) {
  return METHODS.find(m => m.ID === id) || null;
}

function getAllMethodTaxonomyLinks() {
  return METHOD_TAX.slice(); // { MethodID, TaxID }
}

function getMethodTaxonomyIds(methodId) {
  return new Set(METHOD_TAX.filter(l => l.MethodID === methodId).map(l => l.TaxID));
}

async function createMethod(method) {
  if (!method.ID) throw new Error("ID is required");
  const res = await fetch(`${API}/methods`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(method)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function updateMethod(id, updates) {
  const res = await fetch(`${API}/methods/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

// Dzēš metodi un visus tās pēcnācējus (kaskāde notiek serverī)
async function deleteMethod(id) {
  const res = await fetch(`${API}/methods/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json(); // { removed: [...] }
}

// Aizstāj visas taxonomy saites dotajai metodei
async function setMethodTaxonomyIds(methodId, taxIds) {
  const res = await fetch(`${API}/method-tax/${encodeURIComponent(methodId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taxIds: [...taxIds] })
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return getMethodTaxonomyIds(methodId);
}