/**
 * columnLayout.js - Rūpējas par kolonnu izkārtojuma saglabāšanu, atjaunošanu un rediģēšanu.
 * 
 */
const COLUMN_LAYOUT_KEY = "taxonomyExplorerColumnLayout";
const DEFAULT_COLUMN_LAYOUT = [
  { id: "requirements", width: 25 },
  { id: "taxonomy", width: 17 },
  { id: "papers", width: 41 },
  { id: "methods", width: 17 }
];
const MIN_COLUMN_WIDTH = 10;

let draggedColumnId = null;
let resizingColumn = null;

function getColumnLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLUMN_LAYOUT_KEY) || "null");
    if (!Array.isArray(saved)) return DEFAULT_COLUMN_LAYOUT.map(item => ({ ...item }));

    const byId = new Map(saved.map(item => [item.id, item]));
    const layout = DEFAULT_COLUMN_LAYOUT.map(defaultItem => ({
      id: defaultItem.id,
      width: Number(byId.get(defaultItem.id)?.width) || defaultItem.width
    })).sort((a, b) => {
      const aIndex = saved.findIndex(item => item.id === a.id);
      const bIndex = saved.findIndex(item => item.id === b.id);
      return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
    });
    return normalizeWidths(layout);
  } catch {
    return DEFAULT_COLUMN_LAYOUT.map(item => ({ ...item }));
  }
}

function saveColumnLayout(layout) {
  localStorage.setItem(COLUMN_LAYOUT_KEY, JSON.stringify(layout));
}

function getColumnElement(columnId) {
  return document.querySelector(`.explorer-column[data-column="${columnId}"]`);
}

function applyColumnLayout() {
  const layout = normalizeWidths(getColumnLayout());
  layout.forEach((column, index) => {
    const element = getColumnElement(column.id);
    if (!element) return;
    element.style.order = index;
    element.style.width = `${column.width}%`;
    element.style.flexBasis = `${column.width}%`;
    element.style.maxWidth = `${column.width}%`;
    const resizer = element.querySelector(".column-resizer");
    if (resizer) {
      resizer.style.display = index === layout.length - 1 ? "none" : "";
      resizer.title = `Mainīt ${column.id} kolonnas platumu`;
    }
  });
}

function normalizeWidths(layout) {
  const total = layout.reduce((sum, item) => sum + item.width, 0);
  if (!total) return DEFAULT_COLUMN_LAYOUT.map(item => ({ ...item }));
  return layout.map(item => ({ ...item, width: (item.width / total) * 100 }));
}

function moveColumnTo(columnId, targetColumnId, mode) {
  const layout = getColumnLayout();
  const index = layout.findIndex(item => item.id === columnId);
  const targetIndex = layout.findIndex(item => item.id === targetColumnId);
  if (index < 0 || targetIndex < 0 || columnId === targetColumnId) return;
  const [column] = layout.splice(index, 1);
  const nextTargetIndex = layout.findIndex(item => item.id === targetColumnId);
  layout.splice(mode === "after" ? nextTargetIndex + 1 : nextTargetIndex, 0, column);
  saveColumnLayout(layout);
  applyColumnLayout();
}

function getColumnDropMode(element, event) {
  const rect = element.getBoundingClientRect();
  return event.clientX - rect.left > rect.width / 2 ? "after" : "before";
}

function getNextColumn(layout, columnId) {
  const index = layout.findIndex(item => item.id === columnId);
  if (index < 0 || index >= layout.length - 1) return null;
  return layout[index + 1];
}

function resizeColumnPair(columnId, deltaPercent) {
  const layout = getColumnLayout();
  const target = layout.find(item => item.id === columnId);
  const next = getNextColumn(layout, columnId);
  if (!target || !next) return false;

  const pairTotal = target.width + next.width;
  const requestedWidth = target.width + deltaPercent;
  const maxWidth = pairTotal - MIN_COLUMN_WIDTH;
  const nextTargetWidth = Math.max(MIN_COLUMN_WIDTH, Math.min(maxWidth, requestedWidth));
  target.width = nextTargetWidth;
  next.width = pairTotal - nextTargetWidth;

  saveColumnLayout(layout);
  applyColumnLayout();
  return nextTargetWidth === MIN_COLUMN_WIDTH || nextTargetWidth === maxWidth;
}

function stopColumnResize() {
  if (!resizingColumn) return;
  if (resizingColumn.handle?.releasePointerCapture && resizingColumn.pointerId !== null) {
    try {
      resizingColumn.handle.releasePointerCapture(resizingColumn.pointerId);
    } catch {
      // Pointer capture may already be released by the browser.
    }
  }
  resizingColumn = null;
  $("body").removeClass("column-resizing");
}

function resetColumnLayout() {
  saveColumnLayout(DEFAULT_COLUMN_LAYOUT.map(item => ({ ...item })));
  applyColumnLayout();
}

function syncColumnLayoutControls() {
  const visible = editMode === "enable";
  $("body").toggleClass("column-layout-enabled", visible);
}

$(function () {
  applyColumnLayout();

  $(document).on("dragstart", ".column-drag-title", function (event) {
    if (editMode !== "enable") return false;
    draggedColumnId = $(this).data("column");
    $(this).closest(".explorer-column").addClass("column-dragging");
    event.originalEvent.dataTransfer.effectAllowed = "move";
    event.originalEvent.dataTransfer.setData("text/plain", draggedColumnId);
  });

  $(document).on("dragover", ".explorer-column .card-header", function (event) {
    if (editMode !== "enable" || !draggedColumnId) return;
    const targetColumnId = $(this).closest(".explorer-column").data("column");
    if (!targetColumnId || targetColumnId === draggedColumnId) return;
    event.preventDefault();
    event.originalEvent.dataTransfer.dropEffect = "move";
    const mode = getColumnDropMode(this, event.originalEvent);
    $(".explorer-column").removeClass("column-drop-before column-drop-after");
    $(this).closest(".explorer-column").addClass(`column-drop-${mode}`);
  });

  $(document).on("drop", ".explorer-column .card-header", function (event) {
    if (editMode !== "enable" || !draggedColumnId) return;
    event.preventDefault();
    const mode = getColumnDropMode(this, event.originalEvent);
    moveColumnTo(draggedColumnId, $(this).closest(".explorer-column").data("column"), mode);
    $(".explorer-column").removeClass("column-dragging column-drop-before column-drop-after");
    draggedColumnId = null;
  });

  $(document).on("dragend", ".column-drag-title", function () {
    $(".explorer-column").removeClass("column-dragging column-drop-before column-drop-after");
    draggedColumnId = null;
  });

  $(document).on("pointerdown", ".column-resizer", function (event) {
    if (editMode !== "enable") return;
    const grid = document.querySelector(".explorer-grid");
    if (!grid) return;
    const pointerEvent = event.originalEvent;
    resizingColumn = {
      columnId: $(this).data("column"),
      startX: pointerEvent.clientX,
      gridWidth: grid.getBoundingClientRect().width,
      handle: event.currentTarget,
      pointerId: pointerEvent.pointerId
    };
    $("body").addClass("column-resizing");
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(pointerEvent.pointerId);
    }
    event.preventDefault();
  });

  $(document).on("pointermove", function (event) {
    if (!resizingColumn) return;
    const pointerEvent = event.originalEvent;
    const deltaPercent = ((pointerEvent.clientX - resizingColumn.startX) / resizingColumn.gridWidth) * 100;
    const reachedMinimum = resizeColumnPair(resizingColumn.columnId, deltaPercent);
    if (reachedMinimum) {
      stopColumnResize();
      return;
    }
    resizingColumn.startX = pointerEvent.clientX;
  });

  $(document).on("pointerup pointercancel", function () {
    stopColumnResize();
  });

  $(document).on("click", "#resetColumnLayout", function () {
    if (editMode !== "enable") return;
    resetColumnLayout();
  });
});
