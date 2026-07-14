/**
 * traceModeSummary.js — Rāda OR/AND trace loģiku kā abstraktu diagrammu.
 */

const TRACE_COLUMN_ORDER = ["requirements", "taxonomy", "papers", "methods"];

// Atrod kolonnu, no kuras lietotājs pašlaik sāk trace apskati.
function getActiveTraceSource() {
  if (selected.papers.size > 0) return "papers";
  if (selected.requirements.size > 0) return "requirements";
  if (selected.taxonomy.size > 0) return "taxonomy";
  if (selected.methods.size > 0) return "methods";
  return null;
}

function getTraceModeTitle() {
  return filterMode === "AND" ? "AND" : "OR";
}

function getTraceExampleLabel(source) {
  const labels = {
    requirements: "Requirement",
    taxonomy: "Problem",
    papers: "Publication",
    methods: "Solution"
  };
  return labels[source] || "Element";
}

// Nosaka, kāds loģikas operators jāparāda katrai pārejai starp blakus kolonnām.
function getTraceEdgeMode(source, leftColumn) {
  const selectedMode = getTraceModeTitle();
  const modesBySource = {
    requirements: {
      requirements: "OR",
      taxonomy: selectedMode,
      papers: "OR"
    },
    taxonomy: {
      requirements: "OR",
      taxonomy: selectedMode,
      papers: "OR"
    },
    papers: {
      requirements: "OR",
      taxonomy: selectedMode,
      papers: selectedMode
    },
    methods: {
      requirements: "OR",
      taxonomy: "OR",
      papers: selectedMode
    }
  };
  return modesBySource[source]?.[leftColumn] || "OR";
}

// Nosaka nākamās kolonnas idejisko mezglu skaitu pēc pārejas operatora.
function getNextTraceExampleCount(currentCount, mode, hasMultipleSourceItems) {
  if (mode === "OR") return Math.min(3, currentCount + 1);
  return hasMultipleSourceItems
    ? Math.max(1, currentCount - 1)
    : Math.min(3, currentCount + 1);
}

// Aprēķina visu četru kolonnu idejiskos mezglu skaitus no atlasītās kolonnas uz abām pusēm.
function getTraceExampleCounts(source) {
  const sourceIndex = TRACE_COLUMN_ORDER.indexOf(source);
  const counts = {};
  const hasMultipleSourceItems = selected[source]?.size > 1;
  counts[source] = hasMultipleSourceItems ? 2 : 1;

  for (let index = sourceIndex - 1; index >= 0; index -= 1) {
    const leftColumn = TRACE_COLUMN_ORDER[index];
    const rightColumn = TRACE_COLUMN_ORDER[index + 1];
    const mode = getTraceEdgeMode(source, leftColumn);
    counts[leftColumn] = getNextTraceExampleCount(counts[rightColumn], mode, hasMultipleSourceItems);
  }

  for (let index = sourceIndex + 1; index < TRACE_COLUMN_ORDER.length; index += 1) {
    const leftColumn = TRACE_COLUMN_ORDER[index - 1];
    const rightColumn = TRACE_COLUMN_ORDER[index];
    const mode = getTraceEdgeMode(source, leftColumn);
    counts[rightColumn] = getNextTraceExampleCount(counts[leftColumn], mode, hasMultipleSourceItems);
  }

  return counts;
}

// Nolasa konkrētas kolonnas idejisko mezglu skaitu.
function getTraceExampleCount(column, source) {
  return getTraceExampleCounts(source)[column] || 1;
}

// Izveido vienu abstraktu diagrammas mezglu.
function renderTraceExampleNode(label, className = "") {
  return `<span class="trace-example-node ${className}">${label}</span>`;
}

// Izveido vienas kolonnas mezglu grupu ar abstraktiem nosaukumiem.
function renderTraceExampleColumn(column, source) {
  const count = getTraceExampleCount(column, source);
  const label = getTraceExampleLabel(column);
  const isSource = column === source;
  const nodes = [];

  for (let index = 1; index <= count; index += 1) {
    const nodeLabel = count === 1 ? label : `${label} ${index}`;
    nodes.push(renderTraceExampleNode(nodeLabel, isSource ? "source" : ""));
  }

  return `
    <div class="trace-example-column ${isSource ? "source-column" : ""}" style="--trace-node-count: ${nodes.length};">
      ${nodes.join("")}
    </div>
  `;
}

// Aprēķina vienmērīgi izvietotas Y koordinātas SVG līniju galiem.
function getTraceYPositions(count, height) {
  if (count <= 1) return [height / 2];
  const spacing = 18;
  const total = (count - 1) * spacing;
  const start = (height - total) / 2;
  return Array.from({ length: count }, (_, index) => start + index * spacing);
}

// Uzzīmē līnijas starp divām kolonnām atbilstoši AND vai OR idejiskajai formai.
function renderTraceConnectorPaths(leftCount, rightCount, mode, height, direction, markerId) {
  if (leftCount === 0 || rightCount === 0) return "";

  const leftY = getTraceYPositions(leftCount, height);
  const rightY = getTraceYPositions(rightCount, height);
  const startX = direction === "left" ? 64 : 0;
  const endX = direction === "left" ? 0 : 64;
  const startPositions = direction === "left" ? rightY : leftY;
  const endPositions = direction === "left" ? leftY : rightY;
  const marker = `marker-end="url(#${markerId})"`;

  if (mode === "AND") {
    return startPositions.flatMap(startY =>
      endPositions.map(endY => `<path ${marker} d="M ${startX} ${startY} L ${endX} ${endY}"></path>`)
    ).join("");
  }

  const linkCount = Math.max(leftCount, rightCount);
  return Array.from({ length: linkCount }, (_, index) => {
    const startY = startPositions[Math.min(index, startPositions.length - 1)];
    const endY = endPositions[Math.min(index, endPositions.length - 1)];
    const commonClass = leftCount > 1 && rightCount > 1 && index === 1 ? " common" : "";
    return `<path ${marker} class="${commonClass.trim()}" d="M ${startX} ${startY} L ${endX} ${endY}"></path>`;
  }).join("");
}

// Izveido savienojuma zonu starp divām kolonnām ar AND/OR marķieri un SVG līnijām.
function renderTraceConnector(source, leftColumn, rightColumn) {
  const sourceIndex = TRACE_COLUMN_ORDER.indexOf(source);
  const leftIndex = TRACE_COLUMN_ORDER.indexOf(leftColumn);
  const mode = getTraceEdgeMode(source, leftColumn);
  const direction = leftIndex < sourceIndex ? "left" : "right";
  const leftCount = getTraceExampleCount(leftColumn, source);
  const rightCount = getTraceExampleCount(rightColumn, source);
  const rowCount = Math.max(1, leftCount, rightCount);
  const height = rowCount === 1 ? 24 : (rowCount - 1) * 18 + 24;
  const markerId = `trace-arrow-${mode.toLowerCase()}-${direction}-${leftColumn}-${rightColumn}`;

  return `
    <div class="trace-example-lines ${mode.toLowerCase()} ${direction}" style="--trace-line-height: ${height}px;" aria-hidden="true">
      <span class="trace-example-mode">${mode}</span>
      <svg viewBox="0 0 64 ${height}" preserveAspectRatio="none">
        <defs>
          <marker id="${markerId}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 8 4 L 0 8 z"></path>
          </marker>
        </defs>
        ${renderTraceConnectorPaths(leftCount, rightCount, mode, height, direction, markerId)}
      </svg>
    </div>
  `;
}

// Saliek pilnu četru kolonnu diagrammu: kolonna, savienojums, kolonna utt.
function renderTraceExampleDiagram(source) {
  const parts = TRACE_COLUMN_ORDER.flatMap((column, index) => {
    const columnHtml = renderTraceExampleColumn(column, source);
    if (index === TRACE_COLUMN_ORDER.length - 1) return [columnHtml];
    const nextColumn = TRACE_COLUMN_ORDER[index + 1];
    return [
      columnHtml,
      renderTraceConnector(source, column, nextColumn)
    ];
  });

  return `<div class="trace-example-diagram">${parts.join("")}</div>`;
}

// Atjauno trace mode kopsavilkumu DOM, vai paslēpj to, ja nekas nav atlasīts.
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
  summary.innerHTML = renderTraceExampleDiagram(source);
}
