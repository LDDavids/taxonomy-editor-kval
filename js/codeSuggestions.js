/** 
 * codeSuggestions.js — Koda ģenerēšanas un ieteikumu funkcijas, balstoties uz esošajiem kodiem.
 * 
 */
function getNumericSuffix(code, prefix) {
  if (!code || !prefix || !code.startsWith(prefix)) return null;
  const suffix = code.slice(prefix.length);
  return /^\d+$/.test(suffix) ? suffix : null;
}

function getNextCodeFromPrefix(items, prefix, minWidth = 1) {
  if (!prefix) return "";
  let max = 0;
  let width = minWidth;

  items.forEach(item => {
    const suffix = getNumericSuffix(item.Kods, prefix);
    if (suffix === null) return;
    const value = parseInt(suffix, 10);
    if (value > max) {
      max = value;
      width = suffix.length;
    }
  });

  const next = String(max + 1).padStart(width || 1, "0");
  return `${prefix}${next}`;
}

function getCodeParts(code) {
  const match = String(code || "").trim().match(/^(.*?)(\d+)$/);
  if (!match) return null;
  return {
    prefix: match[1],
    suffix: match[2],
    value: parseInt(match[2], 10)
  };
}

function getDominantCodePrefix(items) {
  const counts = new Map();
  items.forEach(item => {
    const parts = getCodeParts(item.Kods);
    if (!parts || !parts.prefix) return;
    const current = counts.get(parts.prefix) || { count: 0, max: 0 };
    current.count += 1;
    current.max = Math.max(current.max, parts.value);
    counts.set(parts.prefix, current);
  });

  let bestPrefix = "";
  let best = { count: 0, max: 0 };
  counts.forEach((value, prefix) => {
    if (
      value.count > best.count ||
      (value.count === best.count && value.max > best.max)
    ) {
      bestPrefix = prefix;
      best = value;
    }
  });
  return bestPrefix;
}

function normalizeRequirementPrefix(prefix, groupName = "") {
  const raw = String(prefix || "").trim();
  if (/^[A-ZĀČĒĢĪĶĻŅŠŪŽ]+-$/.test(raw)) return raw;
  if (/^[A-ZĀČĒĢĪĶĻŅŠŪŽ]+$/.test(raw)) return `${raw}-`;

  const initials = String(groupName || "")
    .replace(/[–—/&]+/g, " ")
    .split(/\s+/)
    .map(word => word.trim()[0])
    .filter(Boolean)
    .join("")
    .toUpperCase();

  return initials ? `${initials}-` : "";
}

function normalizeKodaPrefiks(prefix, code) {
  return String(prefix || "").trim() || String(code || "").trim();
}

// Iegūst nākamo ieteicamo kodu elementam, balstoties uz vecāku ID (var būt taxonomy vai method)
function suggestChildCode(items, parentId) {
  const parent = parentId ? items.find(item => item.ID === parentId) : null;
  const siblings = items.filter(item => (item.ParentID || "") === (parentId || ""));
  const prefix = parent?.KodaPrefiks || "";
  return getNextCodeFromPrefix(siblings, prefix);
}

// Iegūst nākamo ieteicamo kodu prasībai, balstoties uz grupas ID
function suggestRequirementCode(groupId) {
  if (!groupId || groupId === "__no_group__") return "";
  const group = getAllGroups().find(g => g.ID === groupId);
  const siblings = getAllRequirements().filter(r => r.GrupasID === groupId);
  const prefix = getDominantCodePrefix(siblings) || normalizeRequirementPrefix(group?.KodaPrefiks, group?.Nosaukums);
  return getNextCodeFromPrefix(siblings, prefix, 3);
}

// Iegūst nākamo ieteicamo kodu metodei, balstoties uz vecāku metodes ID
function bindAutoCode(input, getSuggestion) {
  if (!input) return;
  input.dataset.autoCode = input.value ? "manual" : "auto";
  input.addEventListener("input", () => {
    input.dataset.autoCode = "manual";
  });

  return function updateSuggestion(force = false) {
    if (!force && input.dataset.autoCode === "manual") return;
    const suggestion = getSuggestion();
    input.value = suggestion;
    input.dataset.autoCode = suggestion ? "auto" : "";
  };
}
