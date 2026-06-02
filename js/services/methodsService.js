/**
 * methodsService.js — Methods CRUD.
 * Lasīšana — no globālā keša (METHODS).
 * Rakstīšana — caur API, pēc tam refreshCache().
 */

function getAllMethods() {
  return METHODS.slice();
}

function getMethodById(id) {
  return METHODS.find(m => m.ID === id) || null;
}

async function createMethod(method) {
  if (!method.Kods) throw new Error("Kods is required");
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

async function updateMethodLayout(updates) {
  await Promise.all(updates.map(({ id, ...fields }) =>
    fetch(`${API}/methods/${encodeURIComponent(id)}`, {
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

// Dzēš metodi un visus tās pēcnācējus (kaskāde notiek serverī)
async function deleteMethod(id) {
  const res = await fetch(`${API}/methods/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json(); // { removed: [...] }
}

