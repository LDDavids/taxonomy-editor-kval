/**
 * events.js — Notikumu apstrādātāji.
 */

$(function () {
  let draggedTaxonomyId = null;
  let draggedMethodId = null;
  let draggedRequirementId = null;
  let draggedGroupId = null;

  function rememberSourceAnchor(source, element, containerSelector) {
    if (displayMode !== "filter") {
      clearPendingSourceAnchor();
      return;
    }
    const container = document.querySelector(containerSelector);
    if (!container || !element) return;
    const containerRect = container.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    setPendingSourceAnchor(source, $(element).data("id"), elementRect.top - containerRect.top);
  }

  function getDeleteItemLabel(type, id) {
    const getters = {
      taxonomy: getTaxonomyById,
      method: getMethodById,
      paper: getPaperById,
      requirement: getRequirementById,
      group: getGroupById
    };
    const item = getters[type]?.(id);
    if (!item) return id;
    if (type === "paper") return item.Nosaukums || item.Kods || id;
    if (type === "requirement") return [item.Kods, item.Apraksts || item.Nosaukums].filter(Boolean).join(" ") || id;
    return [item.Kods, item.Nosaukums].filter(Boolean).join(" ") || item.Nosaukums || id;
  }

  // Filtra režīma maiņa (OR / AND)
  $("#filterMode input[name='mode']").on("change", function () {
    filterMode = $(this).val();
    clearPendingSourceAnchor();
    updateView();
  });

  // Attēlošanas režīma maiņa (highlight / filter)
  $("#displayMode input[name='display']").on("change", function () {
    displayMode = $(this).val();
    clearPendingSourceAnchor();
    updateView();
  });

  // Rediģēšanas režīma maiņa (disable / enable)
  $("#editMode input[name='edit']").on("change", function () {
    editMode = $(this).val();
    syncEditModeButtons();
    updateView();
  });

  $("#paperSortBy").on("change", function () {
    paperSortBy = $(this).val() || "year-desc";
    syncPaperSortControls();
    updateView();
  });

  // ── Rediģēšanas darbības ────────────────────────────────────────────────────
  $(document).on("click", ".item-action", async function (event) {
    event.stopPropagation();
 
    const action = $(this).data("action");
    const type   = $(this).data("type");
    const id     = $(this).data("id");
    if (!action || !type || !id) return;

    if (action === "view") {
      if (editMode !== "enable") navigateToView(type, action, id);
      return;
    }

    if (editMode !== "enable") return;

    if (action === "add-requirement") {
      window.location.href = `../Requirements/create.html?groupId=${encodeURIComponent(id)}`;
      return;
    }

    if (action === "add-child" || action === "edit") {
      navigateToView(type, action, id);
      return;
    }
 
    if (action === "delete") {
      const labels = {
        taxonomy:    `problem feature '${getDeleteItemLabel(type, id)}' and all its descendants`,
        method:      `solution feature '${getDeleteItemLabel(type, id)}' and all its descendants`,
        paper:       `paper '${getDeleteItemLabel(type, id)}'`,
        requirement: `requirement '${getDeleteItemLabel(type, id)}'`,
        group:       `group '${getDeleteItemLabel(type, id)}' (requirements are not deleted)`
      };
      const confirmed = await showActionDialog({
        title: "Confirm Deletion",
        message: `Delete ${labels[type] || id}?`,
        confirmText: "Delete",
        cancelText: "Cancel",
        danger: true
      });
      if (!confirmed) return;
 
      const actions = {
        method:      { fn: deleteMethod,       clear: selected.methods },
        taxonomy:    { fn: deleteTaxonomyItem, clear: selected.taxonomy },
        paper:       { fn: deletePaper,        clear: selected.papers },
        requirement: { fn: deleteRequirement,  clear: selected.requirements },
        group:       { fn: deleteGroup,        clear: null }
      };
 
      const { fn: deleteFn, clear: clearSet } = actions[type] || {};
      if (!deleteFn) return;
 
      deleteFn(id)
        .then(() => {
          if (clearSet) clearSet.clear();
          updateView();
        })
        .catch(err => {
          console.error("Delete failed:", err);
          showActionNotice("Dzēšana neizdevās", err.message);
        });
    }
  });

  // ── Klikšķu apstrāde uz paneļu elementiem ──────────────────────────────────
  $(document).on("click", ".paper-item", function () {
    const pid = $(this).data("id");
    rememberSourceAnchor("papers", this, "#papers");
    selected.requirements.clear();
    selected.taxonomy.clear();
    selected.methods.clear();
    if (selected.papers.has(pid)) selected.papers.delete(pid);
    else selected.papers.add(pid);
    updateView();
  });

  $(document).on("click", ".requirement-item", function () {
    const rid = $(this).data("id");
    rememberSourceAnchor("requirements", this, "#requirements");
    selected.papers.clear();
    selected.taxonomy.clear();
    selected.methods.clear();
    if (selected.requirements.has(rid)) selected.requirements.delete(rid);
    else selected.requirements.add(rid);
    updateView();
  });

  $(document).on("click", ".taxonomy-item", function () {
    const tid = $(this).data("id");
    rememberSourceAnchor("taxonomy", this, "#taxonomy");
    selected.papers.clear();
    selected.requirements.clear();
    selected.methods.clear();
    toggleBranchSelection(selected.taxonomy, getTaxonomyBranchIds(tid), getTaxonomyAncestorIds(tid));
    updateView();
  });

  $(document).on("click", ".method-item", function () {
    const mid = $(this).data("id");
    rememberSourceAnchor("methods", this, "#methods");
    selected.papers.clear();
    selected.requirements.clear();
    selected.taxonomy.clear();
    toggleBranchSelection(selected.methods, getMethodBranchIds(mid), getMethodAncestorIds(mid));
    updateView();
  });

  $(document).on("click", ".drag-handle", function (event) {
    event.stopPropagation();
  });

  $(document).on("dragstart", ".taxonomy-drag-handle", function (event) {
    if (editMode !== "enable") return false;
    draggedTaxonomyId = $(this).data("id");
    event.originalEvent.dataTransfer.effectAllowed = "move";
    event.originalEvent.dataTransfer.setData("text/plain", draggedTaxonomyId);
    markDraggedTreeBranch("taxonomy", draggedTaxonomyId, getAllTaxonomy());
  });

  $(document).on("dragend", ".taxonomy-drag-handle", function () {
    draggedTaxonomyId = null;
    $(".taxonomy-item").removeClass("dragging drag-branch-child drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("dragover", ".taxonomy-item", function (event) {
    if (editMode !== "enable" || !draggedTaxonomyId) return;
    const targetId = $(this).data("id");
    if (!targetId || targetId === draggedTaxonomyId || isTaxonomyDescendant(targetId, draggedTaxonomyId)) return;

    event.preventDefault();
    event.originalEvent.dataTransfer.dropEffect = "move";
    const mode = getTaxonomyDropMode(this, event.originalEvent);
    $(".taxonomy-item").removeClass("drag-over-before drag-over-after drag-over-inside");
    $(this).addClass(`drag-over-${mode}`);
  });

  $(document).on("dragleave", ".taxonomy-item", function () {
    $(this).removeClass("drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("drop", ".taxonomy-item", async function (event) {
    if (editMode !== "enable" || !draggedTaxonomyId) return;
    event.preventDefault();
    const targetId = $(this).data("id");
    const mode = getTaxonomyDropMode(this, event.originalEvent);
    $(".taxonomy-item").removeClass("dragging drag-branch-child drag-over-before drag-over-after drag-over-inside");

    try {
      await moveTaxonomyItem(draggedTaxonomyId, targetId, mode);
      updateView();
    } catch (err) {
      console.error("Taxonomy move failed:", err);
      window.alert("Pārvietošana neizdevās: " + err.message);
    } finally {
      draggedTaxonomyId = null;
    }
  });

  $(document).on("dragstart", ".method-drag-handle", function (event) {
    if (editMode !== "enable") return false;
    draggedMethodId = $(this).data("id");
    event.originalEvent.dataTransfer.effectAllowed = "move";
    event.originalEvent.dataTransfer.setData("text/plain", draggedMethodId);
    markDraggedTreeBranch("method", draggedMethodId, getAllMethods());
  });

  $(document).on("dragend", ".method-drag-handle", function () {
    draggedMethodId = null;
    $(".method-item").removeClass("dragging drag-branch-child drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("dragover", ".method-item", function (event) {
    if (editMode !== "enable" || !draggedMethodId) return;
    const targetId = $(this).data("id");
    if (!targetId || targetId === draggedMethodId || isMethodDescendant(targetId, draggedMethodId)) return;

    event.preventDefault();
    event.originalEvent.dataTransfer.dropEffect = "move";
    const mode = getTaxonomyDropMode(this, event.originalEvent);
    $(".method-item").removeClass("drag-over-before drag-over-after drag-over-inside");
    $(this).addClass(`drag-over-${mode}`);
  });

  $(document).on("dragleave", ".method-item", function () {
    $(this).removeClass("drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("drop", ".method-item", async function (event) {
    if (editMode !== "enable" || !draggedMethodId) return;
    event.preventDefault();
    const targetId = $(this).data("id");
    const mode = getTaxonomyDropMode(this, event.originalEvent);
    $(".method-item").removeClass("dragging drag-branch-child drag-over-before drag-over-after drag-over-inside");

    try {
      await moveMethodItem(draggedMethodId, targetId, mode);
      updateView();
    } catch (err) {
      console.error("Method move failed:", err);
      window.alert("Pārvietošana neizdevās: " + err.message);
    } finally {
      draggedMethodId = null;
    }
  });

  $(document).on("dragstart", ".requirement-drag-handle", function (event) {
    if (editMode !== "enable") return false;
    draggedRequirementId = $(this).data("id");
    event.originalEvent.dataTransfer.effectAllowed = "move";
    event.originalEvent.dataTransfer.setData("text/plain", draggedRequirementId);
    $(this).closest(".requirement-item").addClass("dragging");
  });

  $(document).on("dragstart", ".group-drag-handle", function (event) {
    if (editMode !== "enable") return false;
    draggedGroupId = $(this).data("id");
    event.originalEvent.dataTransfer.effectAllowed = "move";
    event.originalEvent.dataTransfer.setData("text/plain", draggedGroupId);
    $(this).closest(".req-group-header").addClass("dragging");
  });

  $(document).on("dragend", ".group-drag-handle", function () {
    draggedGroupId = null;
    $(".req-group-header").removeClass("dragging drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("dragend", ".requirement-drag-handle", function () {
    draggedRequirementId = null;
    $(".requirement-item, .req-group-header").removeClass("dragging drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("dragover", ".requirement-item", function (event) {
    if (editMode !== "enable" || !draggedRequirementId) return;
    const targetId = $(this).data("id");
    if (!targetId || targetId === draggedRequirementId) return;

    event.preventDefault();
    event.originalEvent.dataTransfer.dropEffect = "move";
    const mode = getRequirementDropMode(this, event.originalEvent);
    $(".requirement-item, .req-group-header").removeClass("drag-over-before drag-over-after drag-over-inside");
    $(this).addClass(`drag-over-${mode}`);
  });

  $(document).on("dragover", ".req-group-header", function (event) {
    if (editMode !== "enable" || (!draggedRequirementId && !draggedGroupId)) return;
    const groupId = $(this).attr("data-group-id") || null;
    if (draggedGroupId && (!groupId || groupId === draggedGroupId)) return;
    event.preventDefault();
    event.originalEvent.dataTransfer.dropEffect = "move";
    $(".requirement-item, .req-group-header").removeClass("drag-over-before drag-over-after drag-over-inside");
    if (draggedGroupId) {
      const mode = getRequirementDropMode(this, event.originalEvent);
      $(this).addClass(`drag-over-${mode}`);
    } else {
      $(this).addClass("drag-over-inside");
    }
  });

  $(document).on("dragleave", ".requirement-item, .req-group-header", function () {
    $(this).removeClass("drag-over-before drag-over-after drag-over-inside");
  });

  $(document).on("drop", ".requirement-item", async function (event) {
    if (editMode !== "enable" || !draggedRequirementId) return;
    event.preventDefault();
    const targetId = $(this).data("id");
    const mode = getRequirementDropMode(this, event.originalEvent);
    $(".requirement-item, .req-group-header").removeClass("dragging drag-over-before drag-over-after drag-over-inside");

    try {
      await moveRequirementItem(draggedRequirementId, targetId, mode);
      updateView();
    } catch (err) {
      console.error("Requirement move failed:", err);
      window.alert("Pārvietošana neizdevās: " + err.message);
    } finally {
      draggedRequirementId = null;
    }
  });

  $(document).on("drop", ".req-group-header", async function (event) {
    if (editMode !== "enable" || (!draggedRequirementId && !draggedGroupId)) return;
    event.preventDefault();
    const groupId = $(this).attr("data-group-id") || null;
    $(".requirement-item, .req-group-header").removeClass("dragging drag-over-before drag-over-after drag-over-inside");

    try {
      if (draggedGroupId) {
        const mode = getRequirementDropMode(this, event.originalEvent);
        await moveGroupItem(draggedGroupId, groupId, mode);
      } else {
        await moveRequirementToGroup(draggedRequirementId, groupId);
      }
      updateView();
    } catch (err) {
      console.error("Move failed:", err);
      window.alert("Pārvietošana neizdevās: " + err.message);
    } finally {
      draggedRequirementId = null;
      draggedGroupId = null;
    }
  });

});

function getTaxonomyDropMode(element, event) {
  const rect = element.getBoundingClientRect();
  const y = (event.clientY - rect.top) / rect.height;
  const x = event.clientX - rect.left;
  if (x > 30 && y >= 0.25 && y <= 0.75) return "inside";
  return y < 0.5 ? "before" : "after";
}

function syncPaperSortControls() {
  $("#paperSortBy").val(paperSortBy);
}

function toggleBranchSelection(targetSet, branchIds, ancestorIds = new Set()) {
  const allSelected = [...branchIds].every(id => targetSet.has(id));
  branchIds.forEach(id => {
    if (allSelected) targetSet.delete(id);
    else targetSet.add(id);
  });
  if (allSelected) {
    ancestorIds.forEach(id => targetSet.delete(id));
  }
}

function markDraggedTreeBranch(type, rootId, items) {
  const selector = type === "taxonomy" ? ".taxonomy-item" : ".method-item";
  const childIds = getDescendantIds(rootId, items);
  $(selector).each(function () {
    const id = $(this).data("id");
    if (id === rootId) $(this).addClass("dragging");
    else if (childIds.has(id)) $(this).addClass("drag-branch-child");
  });
}

function getRequirementDropMode(element, event) {
  const rect = element.getBoundingClientRect();
  const y = (event.clientY - rect.top) / rect.height;
  return y < 0.5 ? "before" : "after";
}

function isTaxonomyDescendant(candidateId, ancestorId) {
  let current = getTaxonomyById(candidateId);
  while (current && current.ParentID) {
    if (current.ParentID === ancestorId) return true;
    current = getTaxonomyById(current.ParentID);
  }
  return false;
}

function getSortedTaxonomySiblings(parentId, excludeId) {
  return getAllTaxonomy()
    .filter(t => (t.ParentID || null) === (parentId || null) && t.ID !== excludeId)
    .sort(compareTreeItems);
}

async function moveTaxonomyItem(draggedId, targetId, mode) {
  const dragged = getTaxonomyById(draggedId);
  const target = getTaxonomyById(targetId);
  if (!dragged || !target) throw new Error("Elements nav atrasts.");
  if (draggedId === targetId || isTaxonomyDescendant(targetId, draggedId)) {
    throw new Error("Elementu nevar pārvietot zem paša bērna.");
  }

  let newParentId;
  let siblings;
  let insertAt;

  if (mode === "inside") {
    newParentId = targetId;
    siblings = getSortedTaxonomySiblings(newParentId, draggedId);
    insertAt = siblings.length;
  } else {
    newParentId = target.ParentID || null;
    siblings = getSortedTaxonomySiblings(newParentId, draggedId);
    const targetIndex = siblings.findIndex(t => t.ID === targetId);
    if (targetIndex === -1) throw new Error("Mērķa lokācija nav atrasta.");
    insertAt = mode === "before" ? targetIndex : targetIndex + 1;
  }

  siblings.splice(insertAt, 0, { ...dragged, ParentID: newParentId });
  const updates = siblings.map((item, index) => ({
    id: item.ID,
    ParentID: item.ID === draggedId ? newParentId : (item.ParentID || null),
    SortOrder: (index + 1) * 10
  }));

  await updateTaxonomyLayout(updates);
}

function isMethodDescendant(candidateId, ancestorId) {
  let current = getMethodById(candidateId);
  while (current && current.ParentID) {
    if (current.ParentID === ancestorId) return true;
    current = getMethodById(current.ParentID);
  }
  return false;
}

function getSortedMethodSiblings(parentId, excludeId) {
  return getAllMethods()
    .filter(m => (m.ParentID || null) === (parentId || null) && m.ID !== excludeId)
    .sort(compareTreeItems);
}

async function moveMethodItem(draggedId, targetId, mode) {
  const dragged = getMethodById(draggedId);
  const target = getMethodById(targetId);
  if (!dragged || !target) throw new Error("Elements nav atrasts.");
  if (draggedId === targetId || isMethodDescendant(targetId, draggedId)) {
    throw new Error("Elementu nevar pārvietot zem paša bērna.");
  }

  let newParentId;
  let siblings;
  let insertAt;

  if (mode === "inside") {
    newParentId = targetId;
    siblings = getSortedMethodSiblings(newParentId, draggedId);
    insertAt = siblings.length;
  } else {
    newParentId = target.ParentID || null;
    siblings = getSortedMethodSiblings(newParentId, draggedId);
    const targetIndex = siblings.findIndex(m => m.ID === targetId);
    if (targetIndex === -1) throw new Error("Mērķa lokācija nav atrasta.");
    insertAt = mode === "before" ? targetIndex : targetIndex + 1;
  }

  siblings.splice(insertAt, 0, { ...dragged, ParentID: newParentId });
  const updates = siblings.map((item, index) => ({
    id: item.ID,
    ParentID: item.ID === draggedId ? newParentId : (item.ParentID || null),
    SortOrder: (index + 1) * 10
  }));

  await updateMethodLayout(updates);
}

function getSortedRequirementSiblings(groupId, excludeId) {
  return getAllRequirements()
    .filter(r => (r.GrupasID || null) === (groupId || null) && r.ID !== excludeId)
    .sort(compareTreeItems);
}

async function moveRequirementItem(draggedId, targetId, mode) {
  const dragged = getRequirementById(draggedId);
  const target = getRequirementById(targetId);
  if (!dragged || !target) throw new Error("Elements nav atrasts.");

  const newGroupId = target.GrupasID || null;
  const siblings = getSortedRequirementSiblings(newGroupId, draggedId);
  const targetIndex = siblings.findIndex(r => r.ID === targetId);
  if (targetIndex === -1) throw new Error("Mērķa lokācija nav atrasta.");
  siblings.splice(mode === "before" ? targetIndex : targetIndex + 1, 0, { ...dragged, GrupasID: newGroupId });

  const updates = siblings.map((item, index) => ({
    id: item.ID,
    GrupasID: item.ID === draggedId ? newGroupId : (item.GrupasID || null),
    SortOrder: (index + 1) * 10
  }));

  await updateRequirementLayout(updates);
}

async function moveRequirementToGroup(draggedId, groupId) {
  const dragged = getRequirementById(draggedId);
  if (!dragged) throw new Error("Elements nav atrasts.");

  const siblings = getSortedRequirementSiblings(groupId, draggedId);
  siblings.push({ ...dragged, GrupasID: groupId || null });

  const updates = siblings.map((item, index) => ({
    id: item.ID,
    GrupasID: item.ID === draggedId ? (groupId || null) : (item.GrupasID || null),
    SortOrder: (index + 1) * 10
  }));

  await updateRequirementLayout(updates);
}

async function moveGroupItem(draggedId, targetId, mode) {
  const dragged = getGroupById(draggedId);
  const target = getGroupById(targetId);
  if (!dragged || !target) throw new Error("Grupa nav atrasta.");

  const groups = getAllGroups().filter(g => g.ID !== draggedId).sort(compareTreeItems);
  const targetIndex = groups.findIndex(g => g.ID === targetId);
  if (targetIndex === -1) throw new Error("Mērķa lokācija nav atrasta.");
  groups.splice(mode === "before" ? targetIndex : targetIndex + 1, 0, dragged);

  const updates = groups.map((group, index) => ({
    id: group.ID,
    SortOrder: (index + 1) * 10
  }));

  await updateGroupLayout(updates);
}

// index.html ielādēšanas laikā iestata notikumu apstrādātājus un sākotnējo skatu
$(function () {
    initData()
      .then(() => {
        $("#loadingIndicator").hide();
        filterMode  = $("#filterMode input[name='mode']:checked").val()    || filterMode;
        displayMode = $("#displayMode input[name='display']:checked").val() || displayMode;
        editMode    = $("#editMode input[name='edit']:checked").val()       || editMode;
        paperSortBy = $("#paperSortBy").val() || paperSortBy;
        syncEditModeButtons();
        syncPaperSortControls();
        updateView();
      })
      .catch(err => {
        $("#loadingIndicator").text("Kļūda ielādējot datus: " + err.message).addClass("text-danger");
        console.error("initData failed:", err);
      });
  });



// ── Navigācija uz CRUD skatiem ────────────────────────────────────────────────
function getViewDirectory(type) {
  const map = {
    taxonomy:    "Taxonomy",
    requirement: "Requirements",
    paper:       "Papers",
    method:      "Methods",
    group:       "Groups"
  };
  return map[type] || null;
}

// Navigē uz atbilstošo CRUD skatu, pamatojoties uz elementa tipu un darbību
function navigateToView(type, action, id) {
  const viewDir = getViewDirectory(type);
  if (!viewDir) return;
  let target;
  if (action === "view") target = `../${viewDir}/view.html?id=${encodeURIComponent(id)}`;
  else if (action === "add-child") target = `../${viewDir}/create.html?parentId=${encodeURIComponent(id)}`;
  else if (action === "edit") target = `../${viewDir}/update.html?id=${encodeURIComponent(id)}`;
  if (target) window.location.href = target;
}
