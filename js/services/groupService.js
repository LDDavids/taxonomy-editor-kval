/**
 * groupService.js — Groups CRUD operācijas.
 */

function getAllGroups() {
  return GROUPS.slice();
}

function getGroupById(id) {
  return GROUPS.find(g => g.ID === id) || null;
}

async function createGroup(group) {
  if (!group.Kods) throw new Error("Kods is required");
  const res = await fetch(`${API}/groups`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(group)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function updateGroup(id, updates) {
  const res = await fetch(`${API}/groups/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function deleteGroup(id) {
  const res = await fetch(`${API}/groups/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error((await res.json()).error);
  await refreshCache();
  return res.json();
}

async function updateGroupLayout(updates) {
  await Promise.all(updates.map(({ id, ...fields }) =>
    fetch(`${API}/groups/${encodeURIComponent(id)}`, {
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
