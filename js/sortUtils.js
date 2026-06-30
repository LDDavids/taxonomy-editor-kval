/**
 * sortUtils.js — koku un rakstu kārtošanas palīgi.
 */

function compareTreeItems(a, b) {
  const aOrder = Number.isFinite(Number(a.SortOrder)) ? Number(a.SortOrder) : null;
  const bOrder = Number.isFinite(Number(b.SortOrder)) ? Number(b.SortOrder) : null;
  if (aOrder !== null && bOrder !== null && aOrder !== bOrder) return aOrder - bOrder;
  if (aOrder !== null && bOrder === null) return -1;
  if (aOrder === null && bOrder !== null) return 1;
  return String(a.Kods || '').localeCompare(String(b.Kods || ''), undefined, { numeric: true });
}

function sortedItems(items) {
  return items.slice().sort(compareTreeItems);
}

function getPaperYear(paper) {
  const year = Number(paper.Gads);
  return Number.isFinite(year) ? year : null;
}

function comparePaperStrings(a, b, field) {
  return String(a[field] || "").localeCompare(String(b[field] || ""), undefined, {
    numeric: true,
    sensitivity: "base"
  });
}

function comparePaperItems(a, b, sortBy) {
  if (sortBy === "title") return comparePaperStrings(a, b, "Nosaukums");

  const aYear = getPaperYear(a);
  const bYear = getPaperYear(b);
  if (aYear !== null && bYear !== null && aYear !== bYear) return aYear - bYear;
  if (aYear !== null && bYear === null) return -1;
  if (aYear === null && bYear !== null) return 1;
  return comparePaperStrings(a, b, "Nosaukums");
}

function parsePaperSort(sortValue = "year-desc") {
  const [field, direction] = String(sortValue).split("-");
  return {
    sortBy: field === "title" ? "title" : "year",
    direction: direction === "asc" ? "asc" : "desc"
  };
}

function sortedPapers(items, sortValue = "year-desc") {
  const { sortBy, direction } = parsePaperSort(sortValue);
  const multiplier = direction === "asc" ? 1 : -1;
  return items.slice().sort((a, b) => {
    const result = comparePaperItems(a, b, sortBy);
    if (result !== 0) return result * multiplier;
    return comparePaperStrings(a, b, "Nosaukums");
  });
}
