/**
 * taxonomyService.js — Taxonomy CRUD (tikai taxonomy kolekcija).
 * Methods ir atsevišķi methodsService.js failā.
 * Lasīšana — no globālā keša (TAXONOMY).
 * Rakstīšana — caur API, pēc tam refreshCache().
 */

function getAllTaxonomy() {
  return TAXONOMY.slice();
}

function getTaxonomyById(id) {
  return TAXONOMY.find(t => t.ID === id) || null;
}

async function createTaxonomyItem(item) {
  const res = await fetch(`${API}/taxonomy`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function updateTaxonomyItem(id, updates) {
  const res = await fetch(`${API}/taxonomy/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

// Dzēš taxonomy elementu un visus tā pēcnācējus (kaskāde notiek serverī)
async function deleteTaxonomyItem(id) {
  const res = await fetch(`${API}/taxonomy/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json(); // { removed: [...] }
}

async function updateTaxonomyLayout(updates) {
  await Promise.all(updates.map(({ id, ...fields }) =>
    fetch(`${API}/taxonomy/${encodeURIComponent(id)}`, {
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
