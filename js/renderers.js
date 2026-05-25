/**
 * renderers.js — DOM renderēšanas funkcijas.
 * Atjaunināts jaunajiem lauku nosaukumiem: ID, ParentID, Nosaukums,
 * Autori (masīvs), Gads, Apraksts, GrupasID.
 */

function renderTaxonomyNode(parent, level, activeIds, hasSel, isSourcePanel, taxonomy = getAllTaxonomy()) {
  taxonomy
    .filter(t => t.ParentID === parent)
    .forEach(t => {
      const isActive = activeIds.has(t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
        return;
      }
      const activeClass  = isActive ? "active" : "";
      const dimmedClass  = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      $("#taxonomy").append(`
        <div class="taxonomy-item ${activeClass} ${dimmedClass} t-level-${level}" data-id="${t.ID}">
          <span class="item-label">${t.ID} ${t.Nosaukums}</span>
          ${renderItemActions("taxonomy", t.ID, t.ParentID !== null)}
        </div>
      `);
      renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
    });
}

function renderMethodsNode(parent, level, activeIds, hasSel, isSourcePanel, methods = getAllMethods()) {
  methods
    .filter(t => t.ParentID === parent)
    .forEach(t => {
      const isActive = activeIds.has(t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      $("#methods").append(`
        <div class="method-item ${activeClass} ${dimmedClass} t-level-${level}" data-id="${t.ID}">
          <span class="item-label">${t.ID} ${t.Nosaukums}</span>
          ${renderItemActions("method", t.ID, t.ParentID !== null)}
        </div>
      `);
      renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods);
    });
}

function renderItemActions(type, id, canAddChild) {
  if (editMode !== "enable") return "";
  let buttons = "";
  if (canAddChild) {
    buttons += `
      <button type="button" class="item-action" data-action="add-child" data-type="${type}" data-id="${id}" title="Add child">
        <img src="../../icons/plus.svg" alt="Add" class="add-icon">
      </button>`;
  }
  buttons += `
    <button type="button" class="item-action" data-action="edit" data-type="${type}" data-id="${id}" title="Edit">
      <img src="../../icons/edit.svg" alt="Edit" class="edit-icon">
    </button>
    <button type="button" class="item-action" data-action="delete" data-type="${type}" data-id="${id}" title="Delete">
      <img src="../../icons/cross.svg" alt="Delete" class="delete-icon">
    </button>`;
  return `<span class="item-actions">${buttons}</span>`;
}

/**
 * Renderē requirements sarakstu.
 * Grupē pēc GrupasID → grupas Nosaukums (no GROUPS keša).
 */
function renderRequirements(activeReqIds, isSourcePanel) {
  const container = $("#requirements");
  container.empty();
  const requirements = getAllRequirements();
  const reqTaxLinks  = getAllRequirementTaxonomyLinks(); // { ReqID, TaxID }
  const hasSel = activeReqIds !== null;

  // Sagrupē pēc grupas nosaukuma
  const groups = {};
  requirements.forEach(r => {
    const groupName = getGroupName(r.GrupasID) || getReqPrefix(r.ID);
    if (!groups[groupName]) groups[groupName] = [];
    groups[groupName].push(r);
  });

  Object.entries(groups).forEach(([groupName, reqs]) => {
    const groupHasActive = hasSel && reqs.some(r => activeReqIds.has(r.ID));
    if (!isSourcePanel && displayMode === "filter" && hasSel && !groupHasActive) return;

    container.append(`<div class="req-group-header">${groupName}</div>`);

    reqs.forEach(r => {
      const isActive      = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
      const isWithoutTax  = reqTaxLinks.some(rt => rt.ReqID === r.ID) ? "" : "withouttax";
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) return;

      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      const activeClass = isActive ? "active" : "";

      container.append(`
        <div class="requirement-item ${activeClass} ${dimmedClass} ${isWithoutTax}" data-id="${r.ID}">
          <span class="item-label"><strong>${r.Kods}</strong> <small>${r.Apraksts}</small></span>
          ${renderItemActions("requirement", r.ID, false)}
        </div>
      `);
    });
  });
}

function renderTaxonomy(activeElements, isSourcePanel) {
  $("#taxonomy").empty();
  const activeIds = new Set(activeElements || []);
  const hasSel    = activeElements !== null;
  renderTaxonomyNode(null, 0, activeIds, hasSel, isSourcePanel || false, getAllTaxonomy());
}

/**
 * Renderē paperu sarakstu.
 * Autori ir masīvs — parāda kā komatu atdalītu sarakstu.
 */
function renderPapers(activePaperIds, isSourcePanel) {
  const container = $("#papers");
  container.empty();
  const hasSel = activePaperIds !== null;
  const papers = getAllPapers();

  const list = (!isSourcePanel && displayMode === "filter" && activePaperIds)
    ? papers.filter(p => activePaperIds.has(p.ID))
    : papers;

  list.forEach(p => {
    const isActive    = activePaperIds ? activePaperIds.has(p.ID) : selected.papers.has(p.ID);
    const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
    const activeClass = isActive ? "active" : "";
    const autori      = Array.isArray(p.Autori) ? p.Autori.join(", ") : (p.Autori || "");
    const url         = p.URL
      ? `href="${p.URL}" target="_blank"`
      : `href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.Nosaukums)}" target="_blank"`;

    container.append(`
      <div class="paper-item ${activeClass} ${dimmedClass}" data-id="${p.ID}">
        <span class="item-label">
          <small>${autori}</small>
          <a ${url}><strong>${p.Nosaukums}</strong></a>
          <small>(${p.Gads})</small>
        </span>
        ${renderItemActions("paper", p.ID, false)}
      </div>
    `);
  });
}

function renderMethods(activeElements, isSourcePanel) {
  $("#methods").empty();
  const activeIds = new Set(activeElements || []);
  const hasSel    = activeElements !== null;
  renderMethodsNode(null, 0, activeIds, hasSel, isSourcePanel || false, getAllMethods());
}