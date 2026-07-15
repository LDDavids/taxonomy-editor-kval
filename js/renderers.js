/**
 * renderers.js — DOM renderēšanas funkcijas.
 */

function renderTaxonomyNode(parent, level, activeIds, hasSel, isSourcePanel, taxonomy = getAllTaxonomy(), contextIds = new Set()) {
  taxonomy
    .filter(t => t.ParentID === parent)
    .sort(compareTreeItems)
    .forEach(t => {
      const isActive    = activeIds.has(t.ID);
      const isContext   = !isActive && contextIds.has(t.ID);
      const hasChildren = taxonomy.some(child => child.ParentID === t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive && !isContext) {
        renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy, contextIds);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const contextClass = isContext ? "context-link" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive && !isContext) ? "dimmed" : "";
      const gapClass = getTaxonomyConnectionClasses(t.ID, hasChildren);
      const gapInfo = hasChildren ? null : getTaxonomyGapInfo(t.ID);
      const itemTitle = hasChildren ? "Vecāka elements" : (gapInfo ? gapInfo.title : "");
      const titleAttr = itemTitle ? ` title="${itemTitle}"` : "";
      $("#taxonomy").append(`
        <div class="taxonomy-item ${activeClass} ${contextClass} ${dimmedClass} ${gapClass} t-level-${level}" data-id="${t.ID}"${titleAttr}>
          ${renderTaxonomyDragHandle(t.ID)}
          <span class="item-label"><strong>${t.Kods}</strong> ${t.Nosaukums}</span>
          ${renderItemActions("taxonomy", t.ID, true)}
        </div>
      `);
      renderTaxonomyNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, taxonomy, contextIds);
    });
}

function renderMethodsNode(parent, level, activeIds, hasSel, isSourcePanel, methods = getAllMethods(), contextIds = new Set()) {
  methods
    .filter(t => t.ParentID === parent)
    .sort(compareTreeItems)
    .forEach(t => {
      const isActive    = activeIds.has(t.ID);
      const isContext   = !isActive && contextIds.has(t.ID);
      const hasChildren = methods.some(child => child.ParentID === t.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive && !isContext) {
        renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods, contextIds);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const contextClass = isContext ? "context-link" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive && !isContext) ? "dimmed" : "";
      const gapClass = getMethodConnectionClasses(t.ID, hasChildren);
      const itemTitle = hasChildren ? "Vecāka elements" : getMethodGapInfo(t.ID).title;
      $("#methods").append(`
        <div class="method-item ${activeClass} ${contextClass} ${dimmedClass} ${gapClass} t-level-${level}" data-id="${t.ID}" title="${itemTitle}">
          ${renderDragHandle("method", t.ID)}
          <span class="item-label"><strong>${t.Kods}</strong> ${t.Nosaukums}</span>
          ${renderItemActions("method", t.ID, true)}
        </div>
      `);
      renderMethodsNode(t.ID, level + 1, activeIds, hasSel, isSourcePanel, methods, contextIds);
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

function renderRequirements(activeReqIds, isSourcePanel, contextReqIds = new Set()) {
  const container   = $("#requirements");
  container.empty();
  const requirements = getAllRequirements();
  const hasSel       = activeReqIds !== null;
  const contextIds   = new Set(contextReqIds || []);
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

    const groupHasActive = hasSel && reqs.some(r => activeReqIds.has(r.ID) || contextIds.has(r.ID));
    const keepEditableGroupVisible = editMode === "enable" && reqs.length === 0;
    if (!keepEditableGroupVisible && !isSourcePanel && displayMode === "filter" && hasSel && !groupHasActive) return;

    container.append(`
      <div class="req-group-header d-flex align-items-center justify-content-between" data-group-id="${groupId || ''}">
        <span>${renderDragHandle("group", groupId)} ${groupObj.Nosaukums}</span>
        ${groupId ? renderGroupActions(groupId) : ""}
      </div>
    `);

    reqs.sort(compareTreeItems).forEach(r => {
      const isActive     = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
      const isContext    = hasSel && !isActive && contextIds.has(r.ID);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive && !isContext) return;

      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive && !isContext) ? "dimmed" : "";
      const activeClass = isActive ? "active" : "";
      const contextClass = isContext ? "context-link" : "";
      const gapInfo = getRequirementGapInfo(r.ID);

      container.append(`
        <div class="requirement-item ${activeClass} ${contextClass} ${dimmedClass} ${getRequirementConnectionClasses(r.ID)}" data-id="${r.ID}" title="${gapInfo.title}">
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
    const groupHasActive = hasSel && noGroupReqs.some(r => activeReqIds.has(r.ID) || contextIds.has(r.ID));
    if (editMode === "enable" || isSourcePanel || displayMode !== "filter" || !hasSel || groupHasActive) {
      container.append(`
        <div class="req-group-header d-flex align-items-center justify-content-between" data-group-id="" style="opacity: 0.7; font-style: italic;">
          <span>No group</span>
        </div>
      `);

      noGroupReqs.sort(compareTreeItems).forEach(r => {
        const isActive     = hasSel ? activeReqIds.has(r.ID) : selected.requirements.has(r.ID);
        const isContext    = hasSel && !isActive && contextIds.has(r.ID);
        if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive && !isContext) return;

        const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive && !isContext) ? "dimmed" : "";
        const activeClass = isActive ? "active" : "";
        const contextClass = isContext ? "context-link" : "";
        const gapInfo = getRequirementGapInfo(r.ID);

        container.append(`
          <div class="requirement-item ${activeClass} ${contextClass} ${dimmedClass} ${getRequirementConnectionClasses(r.ID)}" data-id="${r.ID}" title="${gapInfo.title}">
            ${renderDragHandle("requirement", r.ID)}
            <span class="item-label"><strong>${r.Kods}</strong> <small>${r.Apraksts}</small></span>
            ${renderItemActions("requirement", r.ID, false)}
          </div>
        `);
      });
    }
  }
}

function renderTaxonomy(activeElements, isSourcePanel, contextElements = activeElements) {
  $("#taxonomy").empty();
  const activeIds = new Set(activeElements || []);
  const hasSel    = activeElements !== null;
  const contextIds = new Set(contextElements || []);
  renderTaxonomyNode(null, 0, activeIds, hasSel, isSourcePanel || false, getAllTaxonomy(), contextIds);
}

function renderPapers(activePaperIds, isSourcePanel, contextPaperIds = new Set()) {
  const container = $("#papers");
  container.empty();
  const hasSel = activePaperIds !== null;
  const papers = getAllPapers();
  const contextIds = new Set(contextPaperIds || []);

  const list = (!isSourcePanel && displayMode === "filter" && activePaperIds)
    ? papers.filter(p => activePaperIds.has(p.ID) || contextIds.has(p.ID))
    : papers;

  sortedPapers(list, paperSortBy).forEach(p => {
    const isActive    = activePaperIds ? activePaperIds.has(p.ID) : selected.papers.has(p.ID);
    const isContext   = hasSel && !isActive && contextIds.has(p.ID);
    const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive && !isContext) ? "dimmed" : "";
    const activeClass = isActive ? "active" : "";
    const contextClass = isContext ? "context-link" : "";
    const autori      = formatAuthors(p.Autori);
    const gapInfo     = getPaperGapInfo(p.ID);
    const url         = p.URL
      ? `href="${p.URL}" target="_blank"`
      : `href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.Nosaukums)}" target="_blank"`;

    container.append(`
      <div class="paper-item ${activeClass} ${contextClass} ${dimmedClass} ${getPaperConnectionClasses(p.ID)}" data-id="${p.ID}" title="${gapInfo.title}">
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

function renderMethods(activeElements, isSourcePanel, contextElements = new Set()) {
  $("#methods").empty();
  const activeIds = new Set(activeElements || []);
  const hasSel    = activeElements !== null;
  const contextIds = new Set(contextElements || []);
  renderMethodsNode(null, 0, activeIds, hasSel, isSourcePanel || false, getAllMethods(), contextIds);
}

function getGapMessageSourceItems(source) {
  const sourceMap = {
    papers: {
      ids: selected.papers,
      getInfo: getPaperGapInfo,
      getStats: getPaperGapStats
    },
    requirements: {
      ids: selected.requirements,
      getInfo: getRequirementGapInfo,
      getStats: getRequirementGapStats
    },
    taxonomy: {
      ids: selected.taxonomy,
      getInfo: getTaxonomyGapInfo,
      getStats: getTaxonomyGapStats
    },
    methods: {
      ids: selected.methods,
      getInfo: getMethodGapInfo,
      getStats: getMethodGapStats
    }
  };
  return sourceMap[source] || null;
}

function getGapMessageTarget(source, stats, gapInfo) {
  if (!stats || !gapInfo) return null;

  if (gapHasNoConnections(source, stats)) {
    if (source === "requirements") return "taxonomy";
    if (source === "taxonomy") return "papers";
    if (source === "papers") return "taxonomy";
    if (source === "methods") return "papers";
  }

  if (source === "requirements") {
    if (stats.taxonomyCount === 0) return "taxonomy";
    if (stats.paperCount === 0) return "papers";
    return null;
  }

  if (source === "taxonomy") {
    if (stats.requirementCount === 0 && stats.paperCount === 0) return "papers";
    if (stats.paperCount === 0) return "papers";
    if (stats.methodCount === 0) return "methods";
    if (stats.requirementCount === 0) return "requirements";
    return null;
  }

  if (source === "papers") {
    if (stats.taxonomyCount === 0) return "taxonomy";
    if (stats.requirementCount === 0) return "requirements";
    if (stats.methodCount === 0) return "methods";
    return null;
  }

  if (source === "methods") {
    if (stats.paperCount === 0) return "papers";
    if (stats.requirementCount === 0) return "requirements";
  }

  return null;
}

function getGapMessageTargets(source, stats, gapInfo) {
  if (!stats || !gapInfo) return [];
  if (gapHasNoConnections(source, stats)) {
    if (source === "taxonomy") return ["requirements", "papers"];
    if (source === "papers") return ["taxonomy", "methods"];
  }
  const target = getGapMessageTarget(source, stats, gapInfo);
  return target ? [target] : [];
}

function getGroupGapStats(source, result) {
  if (!result) return null;
  if (source === "requirements") {
    return {
      taxonomyCount: result.taxonomy?.size || 0,
      paperCount: result.papers?.size || 0
    };
  }
  if (source === "taxonomy") {
    return {
      requirementCount: result.requirements?.size || 0,
      paperCount: result.papers?.size || 0,
      methodCount: result.methods?.size || 0
    };
  }
  if (source === "papers") {
    return {
      taxonomyCount: result.taxonomy?.size || 0,
      requirementCount: result.requirements?.size || 0,
      methodCount: result.methods?.size || 0
    };
  }
  if (source === "methods") {
    return {
      paperCount: result.papers?.size || 0,
      requirementCount: result.requirements?.size || 0
    };
  }
  return null;
}

function getAndGroupGapTargets(source, result) {
  const stats = getGroupGapStats(source, result);
  if (!stats) return [];

  if (source === "requirements") {
    if (stats.taxonomyCount === 0) return ["taxonomy"];
    if (stats.paperCount === 0) return ["papers"];
  }

  if (source === "taxonomy") {
    const targets = [];
    if (stats.requirementCount === 0) targets.push("requirements");
    if (stats.paperCount === 0) targets.push("papers");
    if (stats.paperCount > 0 && stats.methodCount === 0) targets.push("methods");
    return targets;
  }

  if (source === "papers") {
    const targets = [];
    if (stats.taxonomyCount === 0) targets.push("taxonomy");
    if (stats.taxonomyCount > 0 && stats.requirementCount === 0) targets.push("requirements");
    if (stats.methodCount === 0) targets.push("methods");
    return targets;
  }

  if (source === "methods") {
    if (stats.paperCount === 0) return ["papers"];
    if (stats.requirementCount === 0) return ["requirements"];
  }

  return [];
}

function getAndGroupGapInfo(source, result) {
  const stats = getGroupGapStats(source, result);
  if (!stats) return null;
  return {
    className: "and-group-gap",
    stats
  };
}

function columnHasRenderedItems(columnId) {
  const selectors = {
    requirements: ".requirement-item",
    taxonomy: ".taxonomy-item",
    papers: ".paper-item",
    methods: ".method-item"
  };
  const selector = selectors[columnId];
  return selector ? document.querySelectorAll(`#${columnId} ${selector}`).length > 0 : true;
}

function gapHasNoConnections(source, stats) {
  if (!stats) return false;
  if (source === "taxonomy") {
    return stats.requirementCount === 0 && stats.paperCount === 0 && stats.methodCount === 0;
  }
  return Number(stats.linkCount) === 0;
}

function usesSplitNoConnectionGap(source) {
  return source === "taxonomy" || source === "papers";
}

function getGapMessageReasons(source, targetColumn, stats) {
  if (gapHasNoConnections(source, stats) && !usesSplitNoConnectionGap(source)) {
    if (source === "requirements") {
      return [
        "the Requirement may be too implementation-specific or operational to map directly to the current Problem Features",
        "the Requirement may need to be reformulated before it can be linked to scientific Problem Features",
        "the Problem Features or Publication corpus may not yet contain concepts that represent this industrial need"
      ];
    }
    if (source === "methods") {
      return [
        "the Solution Feature may not appear in the analyzed Publication corpus",
        "the Solution Feature may be too general, too specific, or represented under another Solution Feature category",
        "the Publication-Solution Feature annotation set may need to be extended before this element can be interpreted"
      ];
    }
  }

  if (source === "requirements" && targetColumn === "taxonomy") {
    return [
      "the Requirement may describe integration, usability, data, or business-rule aspects rather than an EVRP Problem Feature",
      "the Requirement may need to be reformulated before it can be linked to scientific Problem Features",
      "the Problem Features hierarchy may be incomplete or too coarse-grained for this industrial Requirement"
    ];
  }

  if (source === "requirements" && targetColumn === "papers") {
    return [
      "the Requirement-relevant problem variant may be underrepresented in the analyzed literature",
      "industrial Requirements may include operational constraints that are rarely modeled in algorithmic Publications",
      "the annotated corpus or Publication selection criteria may be too narrow to contain matching evidence"
    ];
  }

  if (source === "taxonomy" && targetColumn === "papers") {
    return [
      "this Problem Feature area may be weakly represented or absent in the analyzed Publication set",
      "matching Publications may use a broader, narrower, or different Problem Feature concept",
      "the selected Problem Feature level may be too specific for the available literature evidence"
    ];
  }

  if (source === "taxonomy" && targetColumn === "methods") {
    return [
      "the Problem Feature may be studied with only a narrow range of Solution Features",
      "the available Publications may focus on the problem formulation without clearly reporting Solution Features",
      "this may indicate opportunities for alternative Solution Features, hybrid approaches, decomposition, or learning-based techniques"
    ];
  }

  if (source === "taxonomy" && targetColumn === "requirements") {
    return [
      "the Problem Feature may describe a research trend that is not relevant for the current industrial context",
      "the capability may require data, infrastructure, planning processes, or system maturity that the enterprise does not yet have",
      "the Requirement set may express this need at a broader level, or the topic may not yet have been discussed with domain experts"
    ];
  }

  if (source === "papers" && targetColumn === "taxonomy") {
    return [
      "the Publication may not clearly state the Problem Features needed for annotation",
      "the Publication may address a formulation outside the current Problem Features scope",
      "the Problem Features hierarchy may need a broader or new concept to represent the Publication correctly"
    ];
  }

  if (source === "papers" && targetColumn === "methods") {
    return [
      "the Publication may not describe a Solution Feature clearly enough to annotate",
      "the Publication may focus on problem definition, experiments, or domain analysis rather than Solution Feature contribution",
      "the Solution Feature may need to be added or represented at a higher Solution Feature hierarchy level"
    ];
  }

  if (source === "papers" && targetColumn === "requirements") {
    return [
      "the Publication may cover a literature trend that is not present in the industrial Requirement set",
      "the feature may be theoretically relevant but unnecessary in this enterprise context",
      "the Requirement elicitation process may not yet include this research-covered capability"
    ];
  }

  if (source === "methods" && targetColumn === "papers") {
    return [
      "the selected Solution Feature may not be used in the analyzed Publication corpus",
      "the corpus may focus on other Solution Features for the relevant Problem Features",
      "the Solution Feature may be known generally but absent from the selected EVRP literature subset"
    ];
  }

  if (source === "methods" && targetColumn === "requirements") {
    return [
      "the Solution Feature appears in the research-side model but is not connected to Requirement-relevant Publications",
      "the associated research direction may be distant from current industrial needs",
      "the enterprise may not yet have the maturity, data, or infrastructure needed to motivate this Solution Feature"
    ];
  }

  return [
    "the gap may reflect a genuine research opportunity",
    "it may also result from corpus size, selection criteria, or the chosen Problem Feature abstraction level",
    "the gap should be interpreted before treating it as scientifically or practically important"
  ];
}

function getGapMessageText(source, targetColumn, gapInfo) {
  const gapType = gapInfo?.className || "";

  if (gapHasNoConnections(source, gapInfo?.stats) && !usesSplitNoConnectionGap(source)) {
    if (source === "requirements") {
      return "Unmapped Requirement. The selected Requirement has no traceability connections, so it is not yet linked to Problem Features, Publications, or Solution Features.";
    }
    if (source === "methods") {
      return "Unused Solution Feature. The selected Solution Feature has no Publication or Requirement coverage in the current dataset.";
    }
    return "No traceability connections. The current selection has no connections in any direction, so it cannot currently be interpreted through the Requirements-Problem Features-Publications-Solution Features chain.";
  }

  if (source === "requirements" && targetColumn === "taxonomy") {
    return "Requirement to Problem Features gap. The selected Requirement is not linked to Problem Features, so it cannot yet be compared with Publications.";
  }

  if (source === "requirements" && targetColumn === "papers") {
    return "Absence of matching Publications for the selected Requirement. The Requirement can be represented through Problem Features, but the analyzed literature does not provide matching scientific evidence.";
  }

  if (source === "taxonomy" && targetColumn === "papers") {
    if (gapType === "gap-weak-coverage") {
      return "Weak literature coverage for the selected Problem Feature. Matching Publications exist, but the available evidence is sparse or only indirect.";
    }
    if ((gapInfo?.stats?.requirementCount || 0) > 0) {
      return "Absence of matching Publications for the selected Problem Feature. The feature is relevant to Requirements, but no matching Publication coverage is available.";
    }
    return "No Publication coverage for the selected Problem Feature. No Publication is linked to this part of the Problem Feature space.";
  }

  if (source === "taxonomy" && targetColumn === "methods") {
    return "Weak Solution Feature coverage for the selected Problem Feature. Publications cover the problem area, but the connected Solution Feature coverage is narrow or missing.";
  }

  if (source === "taxonomy" && targetColumn === "requirements") {
    if ((gapInfo?.stats?.paperCount || 0) === 0) {
      return "Problem Feature absent from Requirements. No analyzed Requirement currently points to this part of the Problem Feature space.";
    }
    return "Literature-covered Problem Feature absent from Requirements. Publications cover this Problem Feature, but no analyzed Requirement currently points to the same area. This suggests a literature-to-practice gap rather than missing Publication coverage.";
  }

  if (source === "papers" && targetColumn === "taxonomy") {
    return "Publication to Problem Features gap. The selected Publication is not linked to Problem Features, so its problem coverage cannot yet be compared with Requirements.";
  }

  if (source === "papers" && targetColumn === "methods") {
    return "Missing Solution Feature annotation for the selected Publication. No Solution Feature is linked to this Publication.";
  }

  if (source === "papers" && targetColumn === "requirements") {
    return "Publication Problem Feature absent from Requirements. The selected Publication covers Problem Features that are not linked to the analyzed industrial Requirement set.";
  }

  if (source === "methods" && targetColumn === "papers") {
    return "No Publication coverage for the selected Solution Feature. The Solution Feature is not used by any Publication in the analyzed corpus.";
  }

  if (source === "methods" && targetColumn === "requirements") {
    return "Solution Feature absent from Requirement-relevant literature. The selected Solution Feature is used in research-side annotations, but it does not connect to the analyzed Requirement set.";
  }

  return "Detected analytical gap. The selected data shows a weak, missing, or underrepresented relationship in the traceability model.";
}

function getGroupGapMessageText(source, targetColumn, gapInfo) {
  if (source === "requirements" && targetColumn === "taxonomy") {
    return "Selected Requirement group annotation gap. The group cannot be represented as a shared Problem Feature combination.";
  }

  if (source === "requirements" && targetColumn === "papers") {
    return "Absence of matching Publications for selected Requirement group. The group maps to Problem Features, but no Publication covers the full combination.";
  }

  if (source === "taxonomy" && targetColumn === "requirements") {
    return "Literature features absent from Requirements for selected Problem Feature group. No analyzed Requirement matches the full combination.";
  }

  if (source === "taxonomy" && targetColumn === "papers") {
    return "Absence of matching Publications for selected Problem Feature group. No Publication covers the full feature combination.";
  }

  if (source === "taxonomy" && targetColumn === "methods") {
    return "Weak Solution Feature coverage for selected Problem Feature group. Publications cover the group, but Solution Feature diversity is missing.";
  }

  if (source === "papers" && targetColumn === "taxonomy") {
    return "Selected Publication group annotation gap. These Publications do not share a Problem Feature profile.";
  }

  if (source === "papers" && targetColumn === "requirements") {
    return "Literature features absent from Requirements for selected Publication group. Their shared Problem Feature coverage is not linked to Requirements.";
  }

  if (source === "papers" && targetColumn === "methods") {
    return "Weak Solution Feature coverage for selected Publication group. The group does not share a Solution Feature profile.";
  }

  if (source === "methods" && targetColumn === "papers") {
    return "No Publication coverage for selected Solution Feature group. The analyzed corpus does not use the full combination.";
  }

  if (source === "methods" && targetColumn === "requirements") {
    return "Solution Feature group absent from Requirement-relevant literature. The group does not connect to Requirements through Publications.";
  }

  return "Selected group gap. The selected elements do not have a shared traceability link.";
}

function getGapCandidatePriority(candidate) {
  if (candidate.groupGap) return -1;
  if (candidate.noConnections) return 0;
  const targetPriority = {
    papers: 1,
    methods: 2,
    requirements: 3,
    taxonomy: 4
  };
  return targetPriority[candidate.target] || 9;
}

function renderGapMessage(targetColumn, messages) {
  if (!targetColumn || !messages.length || columnHasRenderedItems(targetColumn)) return;

  const container = $(`#${targetColumn}`);
  if (!container.length) return;

  const card = $('<div class="gap-explanation-message" role="status"></div>');
  card.append($('<div class="gap-explanation-title"></div>').text("Detected gap"));

  messages.forEach(message => {
    const item = $('<div class="gap-explanation-entry"></div>');
    item.append($('<span></span>').text(message.text));
    if (message.reasons && message.reasons.length) {
      const reasons = $('<ul class="gap-explanation-reasons"></ul>');
      message.reasons.forEach(reason => {
        reasons.append($('<li></li>').text(reason));
      });
      item.append($('<strong></strong>').text("Possible explanations"));
      item.append(reasons);
    }
    card.append(item);
  });

  container.append(card);
}

function renderShowRelatedGapMessages(source, result = null) {
  if (displayMode !== "filter") return;

  const sourceConfig = getGapMessageSourceItems(source);
  if (!sourceConfig || sourceConfig.ids.size === 0) return;

  const candidates = [];

  sourceConfig.ids.forEach(id => {
    const stats = sourceConfig.getStats(id);
    const gapInfo = sourceConfig.getInfo(id);
    if (!gapInfo || !gapInfo.className || gapInfo.className === "covered") return;

    const noConnections = gapHasNoConnections(source, stats);
    const enrichedGapInfo = { ...gapInfo, stats };
    getGapMessageTargets(source, stats, gapInfo).forEach(target => {
      if (columnHasRenderedItems(target)) return;
      candidates.push({
        target,
        noConnections,
        gapClass: noConnections ? "no-connections" : gapInfo.className,
        text: getGapMessageText(source, target, enrichedGapInfo),
        reasons: getGapMessageReasons(source, target, stats)
      });
    });
  });

  if (filterMode === "AND" && sourceConfig.ids.size > 1) {
    const groupGapInfo = getAndGroupGapInfo(source, result);
    getAndGroupGapTargets(source, result).forEach(target => {
      if (!groupGapInfo || columnHasRenderedItems(target)) return;
      candidates.push({
        target,
        noConnections: false,
        groupGap: true,
        gapClass: groupGapInfo.className,
        text: getGroupGapMessageText(source, target, groupGapInfo),
        reasons: getGapMessageReasons(source, target, groupGapInfo.stats)
      });
    });
  }

  const uniqueCandidates = [];
  const seen = new Set();
  candidates.forEach(candidate => {
    const key = [candidate.target, candidate.gapClass].join(":");
    if (seen.has(key)) return;
    seen.add(key);
    uniqueCandidates.push(candidate);
  });

  uniqueCandidates.sort((a, b) => getGapCandidatePriority(a) - getGapCandidatePriority(b));
  const splitGroupGaps = uniqueCandidates.filter(candidate => candidate.groupGap);
  if (splitGroupGaps.length) {
    splitGroupGaps.forEach(candidate => renderGapMessage(candidate.target, [candidate]));
    return;
  }
  const splitNoConnectionGaps = uniqueCandidates.filter(candidate =>
    candidate.noConnections && usesSplitNoConnectionGap(source)
  );
  if (splitNoConnectionGaps.length > 1) {
    splitNoConnectionGaps.forEach(candidate => renderGapMessage(candidate.target, [candidate]));
    return;
  }
  const selectedGap = uniqueCandidates[0];
  if (selectedGap) renderGapMessage(selectedGap.target, [selectedGap]);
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
