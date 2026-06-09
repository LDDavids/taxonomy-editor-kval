/**
 * renderers.js — DOM renderēšanas funkcijas.
 */

function renderTaxonomyNode(parent, level, activeIds, hasSel, isSourcePanel, taxonomy = getAllTaxonomy()) {
  taxonomy
    .filter(t => t.ParentID === parent)
    .sort(compareTreeItems)
    .forEach(t => {
      const isActive    = activeIds.has(t.ID);
      const hasChildren = taxonomy.some(child => child.ParentID === t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      const gapStats = getTaxonomyGapStats(t.ID);
      const gapClass = hasChildren ? "parent-node" : gapStats.status;
      $("#taxonomy").append(`
        <div class="taxonomy-item ${activeClass} ${dimmedClass} ${gapClass} t-level-${level}" data-id="${t.ID}">
          ${renderTaxonomyDragHandle(t.ID)}
          <span class="item-label"><strong>${t.Kods}</strong> ${t.Nosaukums}</span>
          ${renderItemActions("taxonomy", t.ID, true)}
        </div>
      `);
      renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
    });
}

function renderMethodsNode(parent, level, activeIds, hasSel, isSourcePanel, methods = getAllMethods()) {
  methods
    .filter(t => t.ParentID === parent)
    .sort(compareTreeItems)
    .forEach(t => {
      const isActive    = activeIds.has(t.ID);
      const hasChildren = methods.some(child => child.ParentID === t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      const gapStats = getMethodGapStats(t.ID);
      const gapClass = hasChildren ? "parent-node" : gapStats.status;
      $("#methods").append(`
        <div class="method-item ${activeClass} ${dimmedClass} ${gapClass} t-level-${level}" data-id="${t.ID}">
          ${renderDragHandle("method", t.ID)}
          <span class="item-label"><strong>${t.Kods}</strong> ${t.Nosaukums}</span>
          ${renderItemActions("method", t.ID, true)}
        </div>
      `);
      renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods);
    });
}

function renderItemActions(type, id, canAddChild) {
  if (editMode !== "enable") {
    return `
      <span class="item-actions view-only-actions">
        <button type="button" class="item-action" data-action="view" data-type="${type}" data-id="${id}" title="View">
          <img src="../../icons/view.svg" alt="View" class="view-icon">
        </button>
      </span>`;
  }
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
  if (editMode !== "enable") {
    return `
      <span class="item-actions view-only-actions">
        <button type="button" class="item-action" data-action="view" data-type="group" data-id="${groupId}" title="View group">
          <img src="../../icons/view.svg" alt="View" class="view-icon">
        </button>
      </span>`;
  }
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

function renderDragHandle(type, id) {
  if (editMode !== "enable") return "";
  return `
    <span class="${type}-drag-handle drag-handle" draggable="true" data-id="${id}" title="Pārvietot elementu">
      ⋮⋮
    </span>`;
}

function renderTaxonomyDragHandle(id) {
  return renderDragHandle("taxonomy", id);
}

function renderRequirements(activeReqIds, isSourcePanel) {
  const container   = $("#requirements");
  container.empty();
  const requirements = getAllRequirements();
  const hasSel       = activeReqIds !== null;
  const allGroups    = getAllGroups();

  // Grupējam prasības pēc grupas ID, lai grupu secība nav atkarīga no nosaukuma.
  const groups = {};
  const NO_GROUP_KEY = "__no_group__";

  requirements.forEach(r => {
    const groupObj = r.GrupasID ? allGroups.find(g => g.ID === r.GrupasID) : null;
    if (groupObj) {
      if (!groups[groupObj.ID]) groups[groupObj.ID] = [];
      groups[groupObj.ID].push(r);
    } else {
      // Prasības bez grupas vai ar neeksistējošu grupu
      if (!groups[NO_GROUP_KEY]) groups[NO_GROUP_KEY] = [];
      groups[NO_GROUP_KEY].push(r);
    }
  });

  // Grupas bez prasībām arī jārāda (ja ir grupas bez requirements)
  allGroups.forEach(g => {
    if (!groups[g.ID]) groups[g.ID] = [];
  });

  // Renderējam grupas ar nosaukumiem (izņemot "no group")
  allGroups.slice().sort(compareTreeItems).forEach(groupObj => {
    const groupId = groupObj.ID;
    const reqs = groups[groupId] || [];

    const groupHasActive = hasSel && reqs.some(r => activeReqIds.has(r.ID));
    const keepEditableGroupVisible = editMode === "enable" && reqs.length === 0;
    if (!keepEditableGroupVisible && !isSourcePanel && displayMode === "filter" && hasSel && !groupHasActive) return;

    container.append(`
      <div class="req-group-header d-flex align-items-center justify-content-between" data-group-id="${groupId || ''}">
        <span>${renderDragHandle("group", groupId)}${groupObj.Nosaukums}</span>
        ${groupId ? renderGroupActions(groupId) : ""}
      </div>
    `);

    reqs.sort(compareTreeItems).forEach(r => {
      const isActive     = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
      const gapStats     = getRequirementGapStats(r.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) return;

      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      const activeClass = isActive ? "active" : "";

      container.append(`
        <div class="requirement-item ${activeClass} ${dimmedClass} ${gapStats.status}" data-id="${r.ID}">
          ${renderDragHandle("requirement", r.ID)}
          <span class="item-label"><strong>${r.Kods}</strong> <small>${r.Apraksts}</small></span>
          ${renderItemActions("requirement", r.ID, false)}
        </div>
      `);
    });
  });

  // Renderējam "No group" beigās, ja ir ungrupētas prasības
  const noGroupReqs = groups[NO_GROUP_KEY] || [];
  if (noGroupReqs.length > 0 || editMode === "enable") {
    const groupHasActive = hasSel && noGroupReqs.some(r => activeReqIds.has(r.ID));
    if (editMode === "enable" || isSourcePanel || displayMode !== "filter" || !hasSel || groupHasActive) {
      container.append(`
        <div class="req-group-header d-flex align-items-center justify-content-between" data-group-id="" style="opacity: 0.7; font-style: italic;">
          <span>No group</span>
        </div>
      `);

      noGroupReqs.sort(compareTreeItems).forEach(r => {
        const isActive     = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
        const gapStats     = getRequirementGapStats(r.ID);
        if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) return;

        const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
        const activeClass = isActive ? "active" : "";

        container.append(`
          <div class="requirement-item ${activeClass} ${dimmedClass} ${gapStats.status}" data-id="${r.ID}">
            ${renderDragHandle("requirement", r.ID)}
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

  sortedPapers(list, paperSortBy, paperSortDirection).forEach(p => {
    const isActive    = activePaperIds ? activePaperIds.has(p.ID) : selected.papers.has(p.ID);
    const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
    const activeClass = isActive ? "active" : "";
    const autori      = formatAuthors(p.Autori);
    const gapStats    = getPaperGapStats(p.ID);
    const url         = p.URL
      ? `href="${p.URL}" target="_blank"`
      : `href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.Nosaukums)}" target="_blank"`;

    container.append(`
      <div class="paper-item ${activeClass} ${dimmedClass} ${gapStats.status}" data-id="${p.ID}">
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

function getGapMapStatus(paperCount, requirementCount) {
  if (paperCount > 0 && requirementCount === 0) return "missing-requirements";
  if (paperCount === 0 && requirementCount > 0) return "missing-papers";
  if (paperCount > 0 && requirementCount > 0) return "covered";
  return "empty";
}

function getTaxonomyGapStats(taxonomyId) {
  const paperLinks = getAllPaperTaxonomyLinks();
  const requirementLinks = getAllRequirementTaxonomyLinks();
  const paperIds = new Set();
  const requirementIds = new Set();

  paperLinks.forEach(link => {
    if (link.TaxID === taxonomyId) paperIds.add(link.PaperID);
  });
  requirementLinks.forEach(link => {
    if (link.TaxID === taxonomyId) requirementIds.add(link.ReqID);
  });

  const paperCount = paperIds.size;
  const requirementCount = requirementIds.size;
  return {
    paperCount,
    requirementCount,
    linkCount: paperCount + requirementCount,
    status: getGapMapStatus(paperCount, requirementCount)
  };
}

function getRequirementGapStats(requirementId) {
  const taxonomyIds = new Set();
  const paperIds = new Set();

  getAllRequirementTaxonomyLinks().forEach(link => {
    if (link.ReqID === requirementId) taxonomyIds.add(link.TaxID);
  });
  getAllPaperRequirementLinks().forEach(link => {
    if (link.ReqID === requirementId) paperIds.add(link.PaperID);
  });
  getAllPaperTaxonomyLinks().forEach(link => {
    if (taxonomyIds.has(link.TaxID)) paperIds.add(link.PaperID);
  });

  const taxonomyCount = taxonomyIds.size;
  const paperCount = paperIds.size;
  return {
    taxonomyCount,
    paperCount,
    linkCount: taxonomyCount + paperCount,
    status: getGapMapStatus(paperCount, taxonomyCount)
  };
}

function getPaperGapStats(paperId) {
  const taxonomyIds = new Set();
  const requirementIds = new Set();

  getAllPaperTaxonomyLinks().forEach(link => {
    if (link.PaperID === paperId) taxonomyIds.add(link.TaxID);
  });
  getAllPaperRequirementLinks().forEach(link => {
    if (link.PaperID === paperId) requirementIds.add(link.ReqID);
  });
  getAllRequirementTaxonomyLinks().forEach(link => {
    if (taxonomyIds.has(link.TaxID)) requirementIds.add(link.ReqID);
  });

  const taxonomyCount = taxonomyIds.size;
  const requirementCount = requirementIds.size;
  return {
    taxonomyCount,
    requirementCount,
    linkCount: taxonomyCount + requirementCount,
    status: getGapMapStatus(taxonomyCount, requirementCount)
  };
}

function getMethodGapStats(methodId) {
  const paperIds = new Set();
  const taxonomyIds = new Set();
  const requirementIds = new Set();

  getAllPaperMethodLinks().forEach(link => {
    if (link.MethodID === methodId) paperIds.add(link.PaperID);
  });
  getAllPaperTaxonomyLinks().forEach(link => {
    if (paperIds.has(link.PaperID)) taxonomyIds.add(link.TaxID);
  });
  getAllRequirementTaxonomyLinks().forEach(link => {
    if (taxonomyIds.has(link.TaxID)) requirementIds.add(link.ReqID);
  });

  const paperCount = paperIds.size;
  const requirementCount = requirementIds.size;
  return {
    paperCount,
    requirementCount,
    linkCount: paperCount + requirementCount,
    status: getGapMapStatus(paperCount, requirementCount)
  };
}

function syncEditModeButtons() {
  if (editMode === "enable") {
    $(".edit-only-btn").show();
  } else {
    $(".edit-only-btn").hide();
  }
  if (typeof syncColumnLayoutControls === "function") {
    syncColumnLayoutControls();
  }
}
