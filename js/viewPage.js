/**
 * viewPage.js — Loģika elementu skatīšanas lapām (view.html).
 * 
 */

function getEntityType() {
  return document.body.dataset.entity;
}

function getParams() {
  return Object.fromEntries(new URLSearchParams(window.location.search));
}

function text(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  return String(value);
}

function byId(items, id) {
  return items.find(item => item.ID === id) || null;
}

function labelFor(item) {
  if (!item) return "—";
  if (item.Autori) return `${item.Nosaukums}`;
  if (item.Kods && item.Nosaukums) return `${item.Kods} ${item.Nosaukums}`;
  if (item.Kods && item.Apraksts) return `${item.Kods} ${item.Apraksts}`;
  return item.Kods || item.Nosaukums || item.ID;
}

function hasTreeChildren(item, items) {
  return items.some(entry => entry.ParentID === item.ID);
}

function gapClassFor(item, type) {
  if (type === "taxonomy") {
    const hasChildren = hasTreeChildren(item, TAXONOMY);
    const gapInfo = hasChildren ? null : getTaxonomyGapInfo(item.ID);
    return [
      getTaxonomyVisualStatus(item.ID, hasChildren),
      gapInfo ? gapInfo.className : ""
    ].filter(Boolean).join(" ");
  }
  if (type === "method") {
    return hasTreeChildren(item, METHODS) ? "parent-node" : getMethodGapStats(item.ID).status;
  }
  if (type === "requirement") return getRequirementGapStats(item.ID).status;
  if (type === "paper") return getPaperGapStats(item.ID).status;
  return "";
}

function itemTitleFor(item, type) {
  if (type === "taxonomy") {
    const hasChildren = hasTreeChildren(item, TAXONOMY);
    if (hasChildren) return "Vecāka elements";
    const gapInfo = getTaxonomyGapInfo(item.ID);
    return gapInfo ? gapInfo.title : "";
  }
  if (type === "method") {
    if (hasTreeChildren(item, METHODS)) return "Vecāka elements";
    const gapInfo = getMethodGapInfo(item.ID);
    return gapInfo ? gapInfo.title : "";
  }
  if (type === "requirement") {
    const gapInfo = getRequirementGapInfo(item.ID);
    return gapInfo ? gapInfo.title : "";
  }
  if (type === "paper") {
    const gapInfo = getPaperGapInfo(item.ID);
    return gapInfo ? gapInfo.title : "";
  }
  return "";
}

function directoryFor(type) {
  return {
    taxonomy: "Taxonomy",
    method: "Methods",
    paper: "Papers",
    requirement: "Requirements",
    group: "Groups"
  }[type];
}

function viewHref(type, id) {
  return `../${directoryFor(type)}/view.html?id=${encodeURIComponent(id)}`;
}

function editHref(type, id) {
  return `../${directoryFor(type)}/update.html?id=${encodeURIComponent(id)}`;
}

function deleteUrl(type, id) {
  const routes = {
    taxonomy: "taxonomy",
    method: "methods",
    paper: "papers",
    requirement: "requirements",
    group: "groups"
  };
  return `${API}/${routes[type]}/${encodeURIComponent(id)}`;
}

function deleteLabel(type, item) {
  return {
    taxonomy: `taxonomy elementu '${labelFor(item)}' un visus tā pēcnācējus`,
    method: `metodi '${labelFor(item)}' un visus tās pēcnācējus`,
    paper: `rakstu '${labelFor(item)}'`,
    requirement: `prasību '${labelFor(item)}'`,
    group: `grupu '${labelFor(item)}'`
  }[type] || `elementu '${labelFor(item)}'`;
}

function setValue(id, value) {
  const element = document.getElementById(id);
  if (element) element.innerHTML = text(value);
}

function setLinkValue(id, item, type) {
  const element = document.getElementById(id);
  if (!element) return;
  if (!item) {
    element.innerHTML = "—";
    element.removeAttribute("href");
    return;
  }
  element.textContent = type === "group" ? (item.Nosaukums || item.ID || "—") : labelFor(item);
  element.href = viewHref(type, item.ID);
}

function linkItem(item, type) {
  const itemClass = {
    taxonomy: "taxonomy-item",
    method: "method-item",
    requirement: "requirement-item",
    paper: "paper-item",
    group: "req-group-header"
  }[type] || "link-item";
  const classes = [
    itemClass,
    gapClassFor(item, type),
    "text-decoration-none",
    "text-reset"
  ].filter(Boolean).join(" ");
  const title = itemTitleFor(item, type);
  const titleAttr = title ? ` title="${title}"` : "";

  const content = type === "requirement"
    ? `<span class="item-label w-100 d-block m-0"><strong>${item.Kods || ""}</strong> <small>${item.Apraksts || ""}</small></span>`
    : `<span class="item-label w-100 d-block m-0"><strong>${item.Kods || ""}</strong> ${item.Nosaukums || item.Apraksts || ""}</span>`;

  return `<a class="${classes}" href="${viewHref(type, item.ID)}"${titleAttr}>${content}</a>`;
}

function paperItem(paper) {
  const autori = formatAuthors(paper.Autori);
  const href = viewHref("paper", paper.ID);
  const gapClass = gapClassFor(paper, "paper");
  const title = itemTitleFor(paper, "paper");
  const titleAttr = title ? ` title="${title}"` : "";
  return `
    <a class="paper-item ${gapClass} text-decoration-none text-reset" href="${href}"${titleAttr}>
      <span class="item-label w-100 d-block m-0">
        <small>${autori}</small>
        <strong>${paper.Nosaukums || paper.Kods || ""}</strong>
        <small>(${text(paper.Gads)})</small>
      </span>
    </a>`;
}

function setList(id, items, renderItem) {
  const element = document.getElementById(id);
  if (!element) return;
  element.innerHTML = items.length
    ? items.map(renderItem).join("")
    : `<div class="text-muted small p-2">Nav saistītu elementu.</div>`;
  setListHeaderCount(element, items.length);
}

function setListHeaderCount(listElement, count) {
  const title = listElement.closest(".card")?.querySelector(".card-header .fw-semibold");
  if (!title) return;
  if (!title.dataset.baseText) title.dataset.baseText = title.textContent.trim();
  title.innerHTML = `${title.dataset.baseText} <span class="link-count">(${count})</span>`;
}

function paperTaxIds(paperId) {
  return new Set(PAPER_TAX.filter(link => link.PaperID === paperId).map(link => link.TaxID));
}

function paperMethodIds(paperId) {
  return new Set(PAPER_METHOD.filter(link => link.PaperID === paperId).map(link => link.MethodID));
}

function reqTaxIds(reqId) {
  return new Set(REQ_TAX.filter(link => link.ReqID === reqId).map(link => link.TaxID));
}

function setCommonTitle(item) {
  const title = document.getElementById("viewTitle");
  if (title) title.textContent = labelFor(item);
}

function setTitle(value) {
  const title = document.getElementById("viewTitle");
  if (title) title.textContent = value || "—";
}

function renderActions(type, item) {
  const actionsEl = document.getElementById("viewActions");
  if (!actionsEl) return;
  actionsEl.innerHTML = `
    <a href="${editHref(type, item.ID)}" class="btn btn-outline-primary">Rediģēt</a>
    <button type="button" class="btn btn-outline-danger" id="deleteViewItem">Dzēst</button>
  `;
  document.getElementById("deleteViewItem").addEventListener("click", async () => {
    const confirmed = await showActionDialog({
      title: "Apstiprināt dzēšanu",
      message: `Dzēst ${deleteLabel(type, item)}?`,
      confirmText: "Dzēst",
      cancelText: "Atcelt",
      danger: true
    });
    if (!confirmed) return;
    const res = await fetch(deleteUrl(type, item.ID), { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      await showActionNotice("Dzēšana neizdevās", body.error || res.statusText);
      return;
    }
    window.location.href = "../Home/index.html";
  });
}

function fillTaxonomy(item) {
  const parent = item.ParentID ? byId(TAXONOMY, item.ParentID) : null;
  const children = TAXONOMY.filter(t => t.ParentID === item.ID).sort(compareTreeItems);
  const reqs = REQ_TAX.filter(link => link.TaxID === item.ID).map(link => byId(REQUIREMENTS, link.ReqID)).filter(Boolean);
  const papers = PAPER_TAX.filter(link => link.TaxID === item.ID).map(link => byId(PAPERS, link.PaperID)).filter(Boolean);

  setValue("fieldKods", item.Kods);
  setValue("fieldNosaukums", item.Nosaukums);
  setValue("fieldApraksts", item.Apraksts);
  setLinkValue("fieldParent", parent, "taxonomy");
  setList("children-list", children, item => linkItem(item, "taxonomy"));
  setList("requirements-list", reqs, item => linkItem(item, "requirement"));
  setList("papers-list", papers, paperItem);
}

function fillMethod(item) {
  const parent = item.ParentID ? byId(METHODS, item.ParentID) : null;
  const children = METHODS.filter(m => m.ParentID === item.ID).sort(compareTreeItems);
  const papers = PAPER_METHOD.filter(link => link.MethodID === item.ID).map(link => byId(PAPERS, link.PaperID)).filter(Boolean);

  setValue("fieldKods", item.Kods);
  setValue("fieldNosaukums", item.Nosaukums);
  setValue("fieldApraksts", item.Apraksts);
  setLinkValue("fieldParent", parent, "method");
  setList("children-list", children, item => linkItem(item, "method"));
  setList("papers-list", papers, paperItem);
}

function fillPaper(item) {
  const tax = [...paperTaxIds(item.ID)].map(id => byId(TAXONOMY, id)).filter(Boolean);
  const methods = [...paperMethodIds(item.ID)].map(id => byId(METHODS, id)).filter(Boolean);
  const scholarUrl = item.URL || `https://scholar.google.com/scholar?q=${encodeURIComponent(item.Nosaukums || "")}`;
  const scholar = document.getElementById("fieldScholar");

  setTitle(item.Nosaukums || item.Kods || item.ID);
  setValue("fieldGads", item.Gads);
  if (scholar) {
    scholar.href = scholarUrl;
    scholar.textContent = item.URL ? "Atvērt rakstu" : "Meklēt Google Scholar";
  }
  setValue("fieldNosaukums", item.Nosaukums);
  setValue("fieldAutori", item.Autori);
  setList("taxonomy-list", tax, item => linkItem(item, "taxonomy"));
  setList("methods-list", methods, item => linkItem(item, "method"));
}

function fillRequirement(item) {
  const group = item.GrupasID ? byId(GROUPS, item.GrupasID) : null;
  const tax = [...reqTaxIds(item.ID)].map(id => byId(TAXONOMY, id)).filter(Boolean);

  setValue("fieldKods", item.Kods);
  setValue("fieldApraksts", item.Apraksts);
  setLinkValue("fieldGroup", group, "group");
  setList("taxonomy-list", tax, item => linkItem(item, "taxonomy"));
}

function fillGroup(item) {
  const reqs = REQUIREMENTS.filter(req => req.GrupasID === item.ID).sort(compareTreeItems);

  setValue("fieldKods", item.Kods);
  setValue("fieldNosaukums", item.Nosaukums);
  setValue("fieldApraksts", item.Apraksts);
  setList("requirements-list", reqs, item => linkItem(item, "requirement"));
}

function findEntity(type, id) {
  const map = {
    taxonomy: () => byId(TAXONOMY, id),
    method: () => byId(METHODS, id),
    paper: () => byId(PAPERS, id),
    requirement: () => byId(REQUIREMENTS, id),
    group: () => byId(GROUPS, id)
  };
  return map[type]?.() || null;
}

function fillEntity(type, item) {
  const fillers = {
    taxonomy: fillTaxonomy,
    method: fillMethod,
    paper: fillPaper,
    requirement: fillRequirement,
    group: fillGroup
  };
  fillers[type](item);
}

async function initViewPage() {
  const type = getEntityType();
  const { id } = getParams();
  const titleEl = document.getElementById("viewTitle");
  const errorEl = document.getElementById("viewError");

  try {
    await initData();
    const item = findEntity(type, id);
    if (!item) {
      if (titleEl) titleEl.textContent = "Elements nav atrasts";
      if (errorEl) {
        errorEl.textContent = `Neizdevās atrast elementu ar ID: ${text(id)}`;
        errorEl.classList.remove("d-none");
      }
      return;
    }

    setCommonTitle(item);
    renderActions(type, item);
    fillEntity(type, item);
  } catch (err) {
    if (titleEl) titleEl.textContent = "Kļūda";
    if (errorEl) {
      errorEl.textContent = err.message;
      errorEl.classList.remove("d-none");
    }
  }
}

document.addEventListener("DOMContentLoaded", initViewPage);
