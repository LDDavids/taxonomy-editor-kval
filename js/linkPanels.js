/**
 * linkPanels.js — Kopīgas funkcijas saišu paneļiem.
 * Izmanto visās create/update lapās.
 */

// ── Checkbox elements ─────────────────────────────────────────────────────────
// Pievienots jauns parametrs 'itemClass' (piemēram, 'taxonomy-item' vai 'method-item')
function makeCheckbox(panelId, id, labelHtml, isChecked = false, level = 0, itemClass = '', title = '') {
  const div = document.createElement('div');
  
  // Saliekam klases precīzi pēc style.css struktūras: [itemClass].t-level-[X]
  // Ja itemClass nav padots (piemēram, requirements/papers), izmantojam noklusēto 'link-item'
  const baseClass = itemClass || 'link-item';
  div.className = `${baseClass} t-level-${level} ${isChecked ? 'checked' : ''}`;
  div.dataset.panel = panelId;
  div.style.cursor = 'pointer';
  if (title) div.title = title;
  
  div.innerHTML = `
    <input type="checkbox" class="form-check-input link-check flex-shrink-0 me-2"
           id="chk-${panelId}-${id}" value="${id}" ${isChecked ? 'checked' : ''}>
    <span class="item-label w-100 d-block m-0" style="cursor:pointer; user-select:none;">
      ${labelHtml}
    </span>
  `;

  // Klikšķis jebkur rindā pārslēdz checkbox; input pats apstrādā savu klikšķi.
  div.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a')) return;
    if (e.target.tagName === 'INPUT') return;
    e.preventDefault();
    const chk = div.querySelector('input');
    chk.checked = !chk.checked;
    chk.dispatchEvent(new Event('change'));
  });

  // Stāvokļa vizuāla pārslēgšana, kad checkbox mainās
  div.querySelector('input').addEventListener('change', function () {
    div.classList.toggle('checked', this.checked);
    div.classList.remove('ai-link-added', 'ai-link-removed');
  });

  return div;
}

// ── Rekursīvs koka renderētājs (taxonomy / methods) ──────────────────────────
// Pievienots 'itemClass', lai to pārsūtītu uz makeCheckbox
function renderTree(panelId, parent, level, items, checkedIds, container, itemClass) {
  items
    .filter(t => t.ParentID === parent)
    .sort(compareTreeItems)
    .forEach(t => {
      const isChecked = checkedIds.has(t.ID);
      const hasChildren = items.some(child => child.ParentID === t.ID);
      let gapStatus = "";
      let title = "";
      if (itemClass === 'taxonomy-item') {
        const gapInfo = hasChildren ? null : getTaxonomyGapInfo(t.ID);
        gapStatus = getTaxonomyVisualStatus(t.ID, hasChildren);
        if (gapInfo) gapStatus = `${gapStatus} ${gapInfo.className}`;
        title = hasChildren ? "Vecāka elements" : (gapInfo ? gapInfo.title : "");
      } else if (itemClass === 'method-item') {
        gapStatus = hasChildren ? "parent-node" : getMethodGapStats(t.ID).status;
        title = hasChildren ? "Vecāka elements" : getMethodGapInfo(t.ID).title;
      }
      
      // Izveido elementu, padodot attiecīgā paneļa CSS klases nosaukumu
      container.appendChild(makeCheckbox(
        panelId, t.ID,
        `<strong>${t.Kods}</strong> ${t.Nosaukums}`,
        isChecked, level, `${itemClass} ${gapStatus}`.trim(), title
      ));
      
      // Rekursīvi tūlīt ielādē bērnus dziļumā
      renderTree(panelId, t.ID, level + 1, items, checkedIds, container, itemClass);
    });
}

// ── Requirements saraksts ar grupām ──────────────────────────────────────────
function renderRequirementsList(containerId, checkedIds = new Set()) {
  const container = document.getElementById(containerId);
  const allGroups = getAllGroups();
  const groups = {};
  const NO_GROUP_KEY = "__no_group__";

  getAllRequirements().forEach(r => {
    const group = r.GrupasID ? allGroups.find(g => g.ID === r.GrupasID) : null;
    const key = group ? group.ID : NO_GROUP_KEY;
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  });

  sortedItems(allGroups).forEach(group => {
    const reqs = groups[group.ID] || [];
    const header = document.createElement('div');
    header.className = 'req-group-header';
    header.textContent = group.Nosaukums;
    container.appendChild(header);
    sortedItems(reqs).forEach(r => {
      const gapStatus = getRequirementGapStats(r.ID).status;
      const gapInfo = getRequirementGapInfo(r.ID);
      // Šeit izmanto standarta requirement-item klasi, ja nepieciešams, vai atstāj tukšu
      container.appendChild(makeCheckbox(
        'requirements', r.ID,
        `<strong>${r.Kods}</strong> <span class="text-muted small">${r.Apraksts}</span>`,
        checkedIds.has(r.ID), 0, `requirement-item ${gapStatus}`, gapInfo.title
      ));
    });
  });

  const noGroupReqs = groups[NO_GROUP_KEY] || [];
  if (noGroupReqs.length > 0) {
    const header = document.createElement('div');
    header.className = 'req-group-header';
    header.textContent = 'No group';
    container.appendChild(header);

    sortedItems(noGroupReqs).forEach(r => {
      const gapStatus = getRequirementGapStats(r.ID).status;
      const gapInfo = getRequirementGapInfo(r.ID);
      container.appendChild(makeCheckbox(
        'requirements', r.ID,
        `<strong>${r.Kods}</strong> <span class="text-muted small">${r.Apraksts}</span>`,
        checkedIds.has(r.ID), 0, `requirement-item ${gapStatus}`, gapInfo.title
      ));
    });
  }
}

// ── Papers saraksts ───────────────────────────────────────────────────────────
function renderPapersList(containerId, checkedIds = new Set()) {
  const container = document.getElementById(containerId);
  getAllPapers().forEach(p => {
    const autori = formatAuthors(p.Autori);
    const gapStatus = getPaperGapStats(p.ID).status;
    const gapInfo = getPaperGapInfo(p.ID);
    const href = p.URL
      ? p.URL
      : `https://scholar.google.com/scholar?q=${encodeURIComponent(p.Nosaukums)}`;
    container.appendChild(makeCheckbox(
      'papers', p.ID,
        `<span>
          <small class="text-muted">${autori}</small><br>
          <a href="${href}" target="_blank" rel="noopener"><strong>${p.Nosaukums}</strong></a>
          <small class="text-muted">(${p.Gads})</small>
      </span>`,
      checkedIds.has(p.ID), 0, `paper-item ${gapStatus}`, gapInfo.title
    ));
  });
}

// ── Taxonomy koks ─────────────────────────────────────────────────────────────
function renderTaxonomyList(containerId, checkedIds = new Set()) {
  const container = document.getElementById(containerId);
  const items = getAllTaxonomy();
  
  // Padodam klasi 'taxonomy-item', lai aktivizētu .taxonomy-item.t-level-X no style.css
  renderTree('taxonomy', null, 0, items, checkedIds, container, 'taxonomy-item');
  renderTree('taxonomy', "", 0, items, checkedIds, container, 'taxonomy-item');
}

// ── Methods koks ──────────────────────────────────────────────────────────────
function renderMethodsList(containerId, checkedIds = new Set()) {
  const container = document.getElementById(containerId);
  const items = getAllMethods();
  
  // Padodam klasi 'method-item', lai aktivizētu .method-item.t-level-X no style.css
  renderTree('methods', null, 0, items, checkedIds, container, 'method-item');
  renderTree('methods', "", 0, items, checkedIds, container, 'method-item');
}

// ── Palīgfunkcijas ─────────────────────────────────────────────────────────────
function getChecked(panelId) {
  return [...document.querySelectorAll(`[data-panel="${panelId}"] input.link-check:checked`)]
    .map(c => c.value);
}

function selectAll(panelId) {
  document.querySelectorAll(`[data-panel="${panelId}"] input.link-check`).forEach(c => {
    c.checked = true;
    // Atrod tuvāko vecāku neatkarīgi no tā, vai tā klase ir taxonomy-item, method-item vai link-item
    const item = c.closest('[data-panel]');
    if (item) item.classList.add('checked');
  });
}

function clearAll(panelId) {
  document.querySelectorAll(`[data-panel="${panelId}"] input.link-check`).forEach(c => {
    c.checked = false;
    const item = c.closest('[data-panel]');
    if (item) item.classList.remove('checked');
  });
}

// Req_tax keša uzmeklēšana
function getReqTaxIds(reqId) {
  return new Set(REQ_TAX.filter(r => r.ReqID === reqId).map(r => r.TaxID));
}
