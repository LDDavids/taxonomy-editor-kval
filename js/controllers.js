/**
 * controllers.js — Skata kontrolieri.
 */

function updateView() {
  if (selected.papers.size > 0) updateFromPaperSelection();
  else if (selected.requirements.size > 0) updateFromRequirementSelection();
  else if (selected.taxonomy.size > 0) updateFromTaxonomySelection();
  else if (selected.methods.size > 0) updateFromMethodSelection();
  else showAllView();
  if (typeof renderTraceModeSummary === "function") renderTraceModeSummary();
}

function showAllView() {
  clearPendingSourceAnchor();
  renderRequirements(null, true);
  renderTaxonomy([], true);
  renderPapers(null, true);
  renderMethods([], true);
}

function resetExplorerView() {
  selected.papers.clear();
  selected.requirements.clear();
  selected.taxonomy.clear();
  selected.methods.clear();
  clearPendingSourceAnchor();
  showAllView();
}

function setPendingSourceAnchor(source, id, offset) {
  pendingSourceAnchor = {
    source,
    id,
    offset: Number(offset) || 0
  };
}

function clearPendingSourceAnchor() {
  pendingSourceAnchor = {
    source: null,
    id: null,
    offset: 0
  };
}

function restorePendingSourceAnchor() {
  if (displayMode !== "filter" || !pendingSourceAnchor.source || !pendingSourceAnchor.id) return;

  const containers = {
    papers: "papers",
    requirements: "requirements",
    taxonomy: "taxonomy",
    methods: "methods"
  };
  const itemClasses = {
    papers: "paper-item",
    requirements: "requirement-item",
    taxonomy: "taxonomy-item",
    methods: "method-item"
  };
  const container = document.getElementById(containers[pendingSourceAnchor.source]);
  const itemClass = itemClasses[pendingSourceAnchor.source];
  if (!container || !itemClass) {
    clearPendingSourceAnchor();
    return;
  }

  const escapedId = window.CSS?.escape ? CSS.escape(pendingSourceAnchor.id) : String(pendingSourceAnchor.id).replace(/"/g, '\\"');
  const item = container.querySelector(`.${itemClass}[data-id="${escapedId}"]`);
  if (!item) {
    clearPendingSourceAnchor();
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  container.scrollTop += itemRect.top - containerRect.top - pendingSourceAnchor.offset;
  clearPendingSourceAnchor();
}

function renderTraceResult(result, source) {
  renderPapers(result.papers, source === "papers", result.paperContext);
  renderTaxonomy(result.taxonomy, source === "taxonomy", result.taxonomyContext);
  renderRequirements(result.requirements, source === "requirements", result.requirementContext);
  renderMethods(result.methods, source === "methods", result.methodContext);
  renderShowRelatedGapMessages(source, result);
  restorePendingSourceAnchor();
}

// Papers izvēle — paper_tax → taxonomy, paper_method → methods, req_tax → requirements
function updateFromPaperSelection() {
  renderTraceResult(traceFromPaperSelection(selected.papers, filterMode), "papers");
}

// Requirements izvēle — req_tax → taxonomy, paper_tax → papers → paper_method → methods
function updateFromRequirementSelection() {
  renderTraceResult(traceFromRequirementSelection(selected.requirements, filterMode), "requirements");
}

// Taxonomy izvēle — req_tax → requirements, paper_tax → papers, paper_method → methods
function updateFromTaxonomySelection() {
  renderTraceResult(traceFromTaxonomySelection(getExpandedSelectedTaxonomyIds(), filterMode), "taxonomy");
}

// Methods izvēle — paper_method → papers → paper_tax → taxonomy, req_tax → requirements
function updateFromMethodSelection() {
  renderTraceResult(traceFromMethodSelection(getExpandedSelectedMethodIds(), filterMode), "methods");
}
