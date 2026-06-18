/**
 * traceModeSummary.js — Rāda īsu OR/AND loģikas kopsavilkumu pie Show only related režīma.
 */

function getActiveTraceSource() {
  if (selected.papers.size > 0) return "papers";
  if (selected.requirements.size > 0) return "requirements";
  if (selected.taxonomy.size > 0) return "taxonomy";
  if (selected.methods.size > 0) return "methods";
  return null;
}

function getRelationLabel(mode) {
  return mode === "AND" ? "Kopīgs" : "Jebkurš";
}

function getTraceModeTitle() {
  return filterMode === "AND" ? "AND" : "OR";
}

function getTraceModeParts(source) {
  const selectedMode = filterMode === "AND" ? "AND" : "OR";
  const anyMode = "OR";
  const parts = {
    requirements: [
      { type: "node", value: "Requirements" },
      { type: "arrow", value: "→" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "→" },
      { type: "node", value: "Taxonomy" },
      { type: "arrow", value: "→" },
      { type: "mode", value: selectedMode },
      { type: "arrow", value: "→" },
      { type: "node", value: "Papers" },
      { type: "arrow", value: "→" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "→" },
      { type: "node", value: "Methods" }
    ],
    taxonomy: [
      { type: "node", value: "Requirements" },
      { type: "arrow", value: "←" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "←" },
      { type: "node", value: "Taxonomy" },
      { type: "arrow", value: "→" },
      { type: "mode", value: selectedMode },
      { type: "arrow", value: "→" },
      { type: "node", value: "Papers" },
      { type: "arrow", value: "→" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "→" },
      { type: "node", value: "Methods" }
    ],
    papers: [
      { type: "node", value: "Requirements" },
      { type: "arrow", value: "←" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "←" },
      { type: "node", value: "Taxonomy" },
      { type: "arrow", value: "←" },
      { type: "mode", value: selectedMode },
      { type: "arrow", value: "←" },
      { type: "node", value: "Papers" },
      { type: "arrow", value: "→" },
      { type: "mode", value: selectedMode },
      { type: "arrow", value: "→" },
      { type: "node", value: "Methods" }
    ],
    methods: [
      { type: "node", value: "Requirements" },
      { type: "arrow", value: "←" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "←" },
      { type: "node", value: "Taxonomy" },
      { type: "arrow", value: "←" },
      { type: "mode", value: anyMode },
      { type: "arrow", value: "←" },
      { type: "node", value: "Papers" },
      { type: "arrow", value: "←" },
      { type: "mode", value: selectedMode },
      { type: "arrow", value: "←" },
      { type: "node", value: "Methods" }
    ]
  };
  return parts[source] || [];
}

function renderTraceModePart(part, source) {
  if (part.type === "node") {
    return `<span class="trace-mode-node ${part.value.toLowerCase() === source ? "source" : ""}">${part.value}</span>`;
  }
  if (part.type === "mode") {
    const modeClass = part.value === "AND" ? "and" : "or";
    return `<span class="trace-mode-link ${modeClass}" title="${getRelationLabel(part.value)}">${getRelationLabel(part.value)}</span>`;
  }
  return `<span class="trace-mode-arrow">${part.value}</span>`;
}

function renderTraceModeSummary() {
  const summary = document.getElementById("traceModeSummary");
  if (!summary) return;

  const source = getActiveTraceSource();
  if (!source) {
    summary.hidden = true;
    summary.innerHTML = "";
    return;
  }

  summary.hidden = false;
  summary.innerHTML = `
    <span class="trace-mode-badge">${getTraceModeTitle()}</span>
    <span class="trace-mode-details">
      ${getTraceModeParts(source).map(part => renderTraceModePart(part, source)).join("")}
    </span>
  `;
}
