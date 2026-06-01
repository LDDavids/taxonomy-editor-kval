// codeSuggestions.js — Koda ģenerēšanas un ieteikumu funkcijas, balstoties uz esošajiem kodiem.
function getNumericSuffix(code, prefix) {
  if (!code || !prefix || !code.startsWith(prefix)) return null;
  const suffix = code.slice(prefix.length);
  return /^\d+$/.test(suffix) ? suffix : null;
}

function getNextCodeFromPrefix(items, prefix) {
  if (!prefix) return "";
  let max = 0;
  let width = 0;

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

function getPrefixBeforeNumber(code) {
  const match = String(code || "").match(/^(.*?)(\d+)$/);
  return match ? match[1] : "";
}

// Iegūst visizplatītāko prefiksu pirms skaitļa no dotā item saraksta
function inferCommonPrefix(codes) {
  const counts = {};
  codes.forEach(code => {
    const prefix = getPrefixBeforeNumber(code);
    if (!prefix) return;
    counts[prefix] = (counts[prefix] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}

// Iegūst nākamo ieteicamo kodu elementam, balstoties uz vecāku ID (var būt taxonomy vai method)
function suggestChildCode(items, parentId) {
  const parent = parentId ? items.find(item => item.ID === parentId) : null;
  const siblings = items.filter(item => (item.ParentID || "") === (parentId || ""));
  const prefix = parent?.BernuKodaPrefikss || parent?.Kods || inferCommonPrefix(siblings.map(item => item.Kods));
  return getNextCodeFromPrefix(siblings, prefix);
}

// Iegūst nākamo ieteicamo kodu prasībai, balstoties uz grupas ID
function suggestRequirementCode(groupId) {
  if (!groupId || groupId === "__no_group__") return "";
  const group = getAllGroups().find(g => g.ID === groupId);
  const siblings = getAllRequirements().filter(r => r.GrupasID === groupId);
  const prefix = group?.BernuKodaPrefikss || inferCommonPrefix(siblings.map(r => r.Kods));
  return getNextCodeFromPrefix(siblings, prefix);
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
