/**
 * renderers.js — DOM renderēšanas funkcijas.
 */

function renderTaxonomyNode(parent, level, activeIds, hasSel, isSourcePanel, taxonomy = getAllTaxonomy()) {
  taxonomy
    .filter(t => t.ParentID === parent)
    .forEach(t => {
      const isActive    = activeIds.has(t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      $("#taxonomy").append(`
        <div class="taxonomy-item ${activeClass} ${dimmedClass} t-level-${level}" data-id="${t.ID}">
          <span class="item-label">${t.Kods} ${t.Nosaukums}</span>
          ${renderItemActions("taxonomy", t.ID, true)}
        </div>
      `);
      renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
    });
}

function renderMethodsNode(parent, level, activeIds, hasSel, isSourcePanel, methods = getAllMethods()) {
  methods
    .filter(t => t.ParentID === parent)
    .forEach(t => {
      const isActive    = activeIds.has(t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      $("#methods").append(`
        <div class="method-item ${activeClass} ${dimmedClass} t-level-${level}" data-id="${t.ID}">
          <span class="item-label">${t.Kods} ${t.Nosaukums}</span>
          ${renderItemActions("method", t.ID, true)}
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

function renderGroupActions(groupId) {
  if (editMode !== "enable") return "";
  return `
    <span class="item-actions">
      <button type="button" class="item-action" data-action="add-requirement" data-type="group" data-id="${groupId}" title="Add requirement">
        <img src="../../icons/plus.svg" alt="Add" class="add-icon">
      </button>
      <button type="button" class="item-action" data-action="edit" data-type="group" data-id="${groupId}" title="Edit group">
        <img src="../../icons/edit.svg" alt="Edit" class="edit-icon">
      </button>
      <button type="button" class="item-action" data-action="delete" data-type="group" data-id="${groupId}" title="Delete group">
        <img src="../../icons/cross.svg" alt="Delete" class="delete-icon">
      </button>
    </span>`;
}

function renderRequirements(activeReqIds, isSourcePanel) {
  const container   = $("#requirements");
  container.empty();
  const requirements = getAllRequirements();
  const reqTaxLinks  = getAllRequirementTaxonomyLinks();
  const hasSel       = activeReqIds !== null;
  const allGroups    = getAllGroups();

  // Grupējam prasības pēc grupas nosaukuma
  const groups = {};
  const NO_GROUP_KEY = "__no_group__";

  requirements.forEach(r => {
    const groupObj = r.GrupasID ? allGroups.find(g => g.ID === r.GrupasID) : null;
    if (groupObj) {
      const groupName = groupObj.Nosaukums;
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(r);
    } else {
      // Prasības bez grupas vai ar neeksistējošu grupu
      if (!groups[NO_GROUP_KEY]) groups[NO_GROUP_KEY] = [];
      groups[NO_GROUP_KEY].push(r);
    }
  });

  // Grupas bez prasībām arī jārāda (ja ir grupas bez requirements)
  allGroups.forEach(g => {
    if (!groups[g.Nosaukums]) groups[g.Nosaukums] = [];
  });

  // Renderējam grupas ar nosaukumiem (izņemot "no group")
  Object.entries(groups).forEach(([groupKey, reqs]) => {
    if (groupKey === NO_GROUP_KEY) return; // renderēs beigās

    const groupHasActive = hasSel && reqs.some(r => activeReqIds.has(r.ID));
    if (!isSourcePanel && displayMode === "filter" && hasSel && !groupHasActive) return;

    const groupObj = allGroups.find(g => g.Nosaukums === groupKey);
    const groupId  = groupObj ? groupObj.ID : null;

    container.append(`
      <div class="req-group-header d-flex align-items-center justify-content-between">
        <span>${groupKey}</span>
        ${groupId ? renderGroupActions(groupId) : ""}
      </div>
    `);

    reqs.forEach(r => {
      const isActive     = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
      const isWithoutTax = reqTaxLinks.some(rt => rt.ReqID === r.ID) ? "" : "withouttax";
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

  // Renderējam "No group" beigās, ja ir ungrupētas prasības
  const noGroupReqs = groups[NO_GROUP_KEY] || [];
  if (noGroupReqs.length > 0) {
    const groupHasActive = hasSel && noGroupReqs.some(r => activeReqIds.has(r.ID));
    if (isSourcePanel || displayMode !== "filter" || !hasSel || groupHasActive) {
      container.append(`
        <div class="req-group-header d-flex align-items-center justify-content-between" style="opacity: 0.7; font-style: italic;">
          <span>No group</span>
        </div>
      `);

      noGroupReqs.forEach(r => {
        const isActive     = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
        const isWithoutTax = reqTaxLinks.some(rt => rt.ReqID === r.ID) ? "" : "withouttax";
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
    }
  }
}

function renderTaxonomy(activeElements, isSourcePanel) {
  $("#taxonomy").empty();
  const activeIds = new Set(activeElements || []);
  const hasSel    = activeElements !== null;
  renderTaxonomyNode(null, 0, activeIds, hasSel, isSourcePanel || false, getAllTaxonomy());
}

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

function syncEditModeButtons() {
  if (editMode === "enable") {
    $(".edit-only-btn").show();
  } else {
    $(".edit-only-btn").hide();
  }
}
