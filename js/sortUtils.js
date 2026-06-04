/**
 * function compareTreeItems(a, b) - salīdzina divus objektus pēc SortOrder, ja tas ir skaitlis, 
 * un pēc Kods alfabētiski, ja SortOrder nav vai ir vienādi.
 * @param {*} a 
 * @param {*} b 
 * @returns 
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
