/**
 * pdfPaperAssistant.js — kopīga PDF balstīta AI aizpildīšanas loģika.
 */

function setAiStatus(element, message, className = "text-muted") {
  if (!element) return;
  element.className = `small ${className}`;
  element.textContent = message;
}

function setCheckedIds(panelId, ids) {
  const selected = new Set(ids || []);
  document.querySelectorAll(`[data-panel="${panelId}"] input.link-check`).forEach(input => {
    const checked = selected.has(input.value);
    input.checked = checked;
    const item = input.closest("[data-panel]");
    if (item) item.classList.toggle("checked", checked);
  });
}

function clearAiLinkMarkers() {
  document.querySelectorAll(".ai-link-added, .ai-link-removed").forEach(item => {
    item.classList.remove("ai-link-added", "ai-link-removed");
  });
}

function markAiLinkChanges(panelId, beforeIds, afterIds) {
  const before = new Set(beforeIds || []);
  const after = new Set(afterIds || []);

  document.querySelectorAll(`[data-panel="${panelId}"] input.link-check`).forEach(input => {
    const item = input.closest("[data-panel]");
    if (!item) return;
    if (!before.has(input.value) && after.has(input.value)) item.classList.add("ai-link-added");
    if (before.has(input.value) && !after.has(input.value)) item.classList.add("ai-link-removed");
  });
}

function applyPaperSuggestion(form, suggestion, options = {}) {
  if (suggestion.Nosaukums) form.Nosaukums.value = suggestion.Nosaukums;
  if (suggestion.URL) form.URL.value = suggestion.URL;
  if (suggestion.Gads) form.Gads.value = suggestion.Gads;
  if (Array.isArray(suggestion.Autori)) form.Autori.value = authorsToInputValue(suggestion.Autori);

  clearAiLinkMarkers();
  setCheckedIds("taxonomy", suggestion.taxonomyIds);
  setCheckedIds("methods", suggestion.methodIds);

  if (options.markChanges) {
    markAiLinkChanges("taxonomy", options.beforeTaxonomyIds, suggestion.taxonomyIds);
    markAiLinkChanges("methods", options.beforeMethodIds, suggestion.methodIds);
  }
}

function initPaperPdfAiTool({ formId, buttonId, statusId, fileInputId, includeExistingLinks = false, markChanges = false }) {
  const form = document.getElementById(formId);
  const button = document.getElementById(buttonId);
  const status = document.getElementById(statusId);
  const fileInput = document.getElementById(fileInputId);

  if (!form || !button || !status || !fileInput) return;

  button.addEventListener("click", async function () {
    const title = form.Nosaukums.value.trim();
    const url = form.URL.value.trim();
    const pdf = fileInput.files[0];

    if (!pdf) {
      setAiStatus(status, "Vispirms pievieno raksta PDF failu.", "text-danger");
      fileInput.focus();
      return;
    }
    if (pdf.type && pdf.type !== "application/pdf") {
      setAiStatus(status, "Var pievienot tikai PDF failu.", "text-danger");
      return;
    }
    if (pdf.size > 20 * 1024 * 1024) {
      setAiStatus(status, "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB.", "text-danger");
      return;
    }

    button.disabled = true;
    setAiStatus(status, "AI nolasa PDF un meklē raksta datus...", "text-muted");

    try {
      const beforeTaxonomyIds = includeExistingLinks ? getChecked("taxonomy") : [];
      const beforeMethodIds = includeExistingLinks ? getChecked("methods") : [];
      const suggestion = await suggestPaperFromPdf({
        title,
        url,
        pdf,
        existingTaxonomyIds: beforeTaxonomyIds,
        existingMethodIds: beforeMethodIds
      });
      if (suggestion.found === false) {
        setAiStatus(status, suggestion.notes || "Raksts ar tieši šādu nosaukumu netika atrasts.", "text-danger");
        return;
      }

      applyPaperSuggestion(form, suggestion, {
        markChanges,
        beforeTaxonomyIds,
        beforeMethodIds
      });

      const note = suggestion.notes ? ` ${suggestion.notes}` : "";
      setAiStatus(status, `AI aizpildīja priekšlikumu. Pārbaudi pirms saglabāšanas.${note}`, "text-success");
    } catch (err) {
      setAiStatus(status, err.message, "text-danger");
    } finally {
      button.disabled = false;
    }
  });
}
