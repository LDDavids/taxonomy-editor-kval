import { teamProject, toPublicationProject } from "./projectData.mjs";
import { createProjectTrace } from "./projectTrace.mjs";

const projectPicker = document.querySelector("#project-picker");
const columnGrid = document.querySelector("#project-columns");
const status = document.querySelector("#project-status");
const clearButton = document.querySelector("#clear-selection");

const selectedIds = new Set();
const itemViews = new Map();
let trace = () => [];
let currentLoad;

function renderSelection() {
  const relatedIds = new Set(trace(selectedIds).flat().filter(id => !selectedIds.has(id)));
  for (const [id, { row }] of itemViews) {
    row.classList.toggle("bg-primary-subtle", relatedIds.has(id) || selectedIds.has(id));
  }

  clearButton.disabled = selectedIds.size === 0;
  if (selectedIds.size === 0) {
    status.textContent = "Select elements to see their links.";
  } else {
    status.textContent = relatedIds.size
      ? `${relatedIds.size} related ${relatedIds.size === 1 ? "item" : "items"}`
      : "No links found for the selected elements.";
  }
}

function renderProject(project) {
  for (const column of project.columns) {
    const panel = document.createElement("section");
    panel.className = "card";

    const heading = document.createElement("h2");
    heading.className = "card-header h6 m-0";
    heading.textContent = column.label;

    const items = document.createElement("div");
    items.className = "list-group list-group-flush project-items";
    for (const item of column.items) {
      const row = document.createElement("label");
      row.className = "list-group-item d-flex gap-2 align-items-start";
      const input = document.createElement("input");
      input.className = "form-check-input flex-shrink-0";
      input.type = "checkbox";
      input.addEventListener("change", () => {
        if (input.checked) selectedIds.add(item.id);
        else selectedIds.delete(item.id);
        renderSelection();
      });

      const label = document.createElement("span");
      label.textContent = item.label;
      row.append(input, label);
      items.append(row);
      itemViews.set(item.id, { row, input });
    }

    if (column.items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "text-body-secondary p-3 mb-0";
      empty.textContent = "No elements in this column.";
      items.append(empty);
    }
    panel.append(heading, items);
    columnGrid.append(panel);
  }
  trace = createProjectTrace(project);
  renderSelection();
}

async function loadProject() {
  currentLoad?.abort();
  currentLoad = new AbortController();
  const { signal } = currentLoad;
  selectedIds.clear();
  itemViews.clear();
  columnGrid.replaceChildren();
  clearButton.disabled = true;

  if (projectPicker.value === "team") {
    renderProject(teamProject);
    return;
  }

  status.textContent = "Loading publication data…";
  try {
    const response = await fetch("/api/data", { signal });
    if (!response.ok) throw new Error(`Publication data request failed (${response.status})`);
    const data = await response.json();
    if (!signal.aborted) renderProject(toPublicationProject(data));
  } catch (error) {
    if (signal.aborted) return;
    status.textContent = "Could not load publication data. Try selecting the project again.";
    console.error(error);
  }
}

clearButton.addEventListener("click", () => {
  selectedIds.clear();
  for (const { input } of itemViews.values()) input.checked = false;
  renderSelection();
});
projectPicker.addEventListener("change", loadProject);
loadProject();
