const selected = {
  papers: new Set(),
  requirements: new Set(),
  taxonomy: new Set(),
  methods: new Set()
};

const taxById = Object.fromEntries(TAXONOMY.map(t => [t.id, t]));
function ancestors(taxId) {
  const result = [];
  let current = taxById[taxId];

  while (current) {
    if (current.parent) result.push(current.parent);
    current = taxById[current.parent];
  }
  return result;
}

function activeTaxonomyFromPapers() {
  return PAPER_TAXONOMY
    .filter(pt => selected.papers.has(pt.paper_id))
    .map(pt => pt.taxonomy_id);
}

function activeTaxonomyFromRequirements() {
  return REQUIREMENT_TAXONOMY
    .filter(rt => selected.requirements.has(rt.reqId))
    .map(rt => rt.taxonomy_id);
}

function isSolutionMethodId(tid) {
  return typeof tid === "string" && (tid === "SM" || tid.startsWith("SM"));
}

function isStructuralTaxonomyId(tid) {
  return typeof tid === "string" && !isSolutionMethodId(tid);
}

let filterMode = "OR";

$(function () {
  renderRequirements(REQUIREMENTS);
  renderTaxonomy();
  renderPapers(PAPERS);
  renderMethods([]);
});

function renderRequirements(reqs) {
  const container = $("#requirements");
  container.empty();

  reqs.forEach(r => {
    const isWithoutTax = REQUIREMENT_TAXONOMY.some(rt => rt.reqId === r.id) ? "" : "withouttax";
    const isActive = selected.requirements.has(r.id) ? "active" : "";
    container.append(`
      <div class="requirement-item ${isActive} ${isWithoutTax}" data-id="${r.id}">
        <strong>${r.id}</strong> <small>${r.description}</small>
      </div>
    `);
  });
}

function renderTaxonomy(activeElements) {
  $("#taxonomy").empty();

  var active = new Set(activeElements); 
  var visible = new Set([...active]);
  // If nothing active show all elements in-active
  if (visible.size === 0) {
    visible = new Set(TAXONOMY.map(t => t.id));
    active = new Set(selected.taxonomy);
  }
  
  // ensure ancestors are visible
  active.forEach(t => ancestors(t).forEach(a => visible.add(a)));

  function renderNode(parent, level = 0) {
    TAXONOMY
      .filter(t => t.parent === parent && visible.has(t.id) && !isSolutionMethodId(t.id))
      .forEach(t => {
        const cls = active.has(t.id) ? "active" : "";
        $("#taxonomy").append(`
          <div style="margin-left:${level * 20}px" class="taxonomy-item ${cls}" data-id="${t.id}">
            ${t.id} ${t.label}
          </div>
        `);
        renderNode(t.id, level + 1);
      });
  }

  renderNode(null);
}


function renderPapers(paperList) { 
  const container = $("#papers");
  container.empty();

  paperList.forEach(p => {
    const isActive = selected.papers.has(p.id) ? "active" : "";
    container.append(`
      <div class="paper-item ${isActive}" data-id="${p.id}">
        <small>${p.authors}</small> <a href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.title)}" target="_blank"><strong>${p.title}</strong></a><small>(${p.year})</small>
      </div>
    `);
  });
}

function renderMethods(activeElements) {
  const container = $("#methods");
  container.empty();

  let active = new Set(activeElements || []);
  let visible = new Set([...active]);

  // If nothing active show full SM tree
  if (visible.size === 0) {
    visible = new Set(
      TAXONOMY
        .filter(t => isSolutionMethodId(t.id))
        .map(t => t.id)
    );
    active = new Set(selected.methods);
  }

  // ensure ancestors are visible
  active.forEach(t => ancestors(t).forEach(a => visible.add(a)));

  function renderNode(parent, level = 0) {
    TAXONOMY
      .filter(t => t.parent === parent && visible.has(t.id) && isSolutionMethodId(t.id))
      .forEach(t => {
        const cls = active.has(t.id) ? "active" : "";

        $("#methods").append(`
          <div style="margin-left:${level * 16}px"
               class="method-item ${cls}"
               data-id="${t.id}">
            ${t.id} ${t.label}
          </div>
        `);

        renderNode(t.id, level + 1);
      });
  }

  renderNode("SM"); // start from Solution Methods root
}


$(document).on("click", ".paper-item", function () {
  const pid = $(this).data("id");

  selected.requirements.clear();
  selected.taxonomy.clear();
  selected.methods.clear();

  if (selected.papers.has(pid)) {
    selected.papers.delete(pid);
  } else {
    selected.papers.add(pid);
  }

  const taxIds = new Set();
  const methodIds = new Set();

  // Papers → taxonomy
  PAPER_TAXONOMY.forEach(pt => {
    if (selected.papers.has(pt.paper_id)) {
      if (isSolutionMethodId(pt.taxonomy_id)) methodIds.add(pt.taxonomy_id);
      else taxIds.add(pt.taxonomy_id);
    }
  });

  // Taxonomy → requirements
  const reqIds = new Set();
  REQUIREMENT_TAXONOMY.forEach(rt => {
    if (taxIds.has(rt.taxonomyId)) {
      reqIds.add(rt.reqId);
    }
  });

  const activeTaxonomyElements = new Set(taxIds);
  const activeMethodElements = new Set(methodIds);

  renderTaxonomy(activeTaxonomyElements);
  renderMethods(activeMethodElements);
  renderRequirements(REQUIREMENTS.filter(r => reqIds.has(r.id)));
  renderPapers(PAPERS); // re-render to preserve highlighting
});

$(document).on("click", ".requirement-item", function () {
  const rid = $(this).data("id");

  selected.papers.clear();
  selected.taxonomy.clear();
  selected.methods.clear();

  if (selected.requirements.has(rid)) {
    selected.requirements.delete(rid);
  } else {
    selected.requirements.add(rid);
  }

  const taxIds = new Set();

  // Requirements → taxonomy
  REQUIREMENT_TAXONOMY.forEach(rt => {
    if (selected.requirements.has(rt.reqId)) {
      taxIds.add(rt.taxonomyId);
    }
  });

  // Taxonomy → requirements
  const paperIds = new Set();
  if ($("#filterMode input[name='mode']:checked").val() === "OR") {
    PAPER_TAXONOMY.forEach(pt => {
    if (taxIds.has(pt.taxonomy_id)) {
      paperIds.add(pt.paper_id);
    }
  });
  } else {
    PAPERS.forEach(p => 
        {if ([...taxIds].every(
            t => PAPER_TAXONOMY.some(
                pt => pt.paper_id === p.id && pt.taxonomy_id === t))) 
        paperIds.add(p.id);
    });
  }

const methodIds = new Set();

PAPER_TAXONOMY.forEach(pt => {
  if (paperIds.has(pt.paper_id) && isSolutionMethodId(pt.taxonomy_id)) {
    methodIds.add(pt.taxonomy_id);
  }
});
  
  const activeTaxonomyElements = new Set(taxIds);

  renderTaxonomy(activeTaxonomyElements);
  renderRequirements(REQUIREMENTS);// re-render to preserve highlighting
  renderPapers(PAPERS.filter(p => paperIds.has(p.id))); 
  renderMethods(methodIds);
});

$(document).on("click", ".taxonomy-item", function () {
  const tid = $(this).data("id");

  selected.papers.clear();
  selected.requirements.clear();
  selected.methods.clear();

  if (selected.taxonomy.has(tid)) {
    selected.taxonomy.delete(tid);
  } else {
    selected.taxonomy.add(tid);
  }

  const taxIds = new Set(TAXONOMY.map(t => t.id));
  const reqsIds = new Set();
  const paperIds = new Set();
  // Requirements → taxonomy
  REQUIREMENT_TAXONOMY.forEach(rt => {
    if (selected.taxonomy.has(rt.taxonomyId)) {
      reqsIds.add(rt.reqId);
    }
  });

  if ($("#filterMode input[name='mode']:checked").val() === "OR") {
    PAPER_TAXONOMY.forEach(pt => {
        if (selected.taxonomy.has(pt.taxonomy_id)) {
            paperIds.add(pt.paper_id);
        }
    });
  } else {
    PAPERS.forEach(p => 
        {if ([...selected.taxonomy].every(
            t => PAPER_TAXONOMY.some(
                pt => pt.paper_id === p.id && pt.taxonomy_id === t))) 
        paperIds.add(p.id);
    });
  } 

   // Papers → methods
  const methodIds = new Set();
  PAPER_TAXONOMY.forEach(pt => {
    if (paperIds.has(pt.paper_id) && isSolutionMethodId(pt.taxonomy_id)) {
      methodIds.add(pt.taxonomy_id);
    }
  });
  
  const activeTaxonomyElements = new Set();

  renderTaxonomy(activeTaxonomyElements);
  renderRequirements(REQUIREMENTS.filter(r => reqsIds.has(r.id)));// re-render to preserve highlighting
  renderPapers(PAPERS.filter(p => paperIds.has(p.id))); 
  renderMethods(methodIds);
});

$(document).on("click", ".method-item", function () {
  const mid = $(this).data("id");

  selected.papers.clear();
  selected.requirements.clear();
  selected.taxonomy.clear();

  if (selected.methods.has(mid)) {
    selected.methods.delete(mid);
  } else {
    selected.methods.add(mid);
  }

  const paperIds = new Set();

  // Methods → papers
  if ($("#filterMode input[name='mode']:checked").val() === "OR") {
    PAPER_TAXONOMY.forEach(pt => {
      if (selected.methods.has(pt.taxonomy_id)) {
        paperIds.add(pt.paper_id);
      }
    });
  } else {
    PAPERS.forEach(p => {
      if ([...selected.methods].every(
        m => PAPER_TAXONOMY.some(
          pt => pt.paper_id === p.id && pt.taxonomy_id === m
        )
      )) {
        paperIds.add(p.id);
      }
    });
  }

  // Papers → taxonomy
  const taxIds = new Set();
  PAPER_TAXONOMY.forEach(pt => {
    if (paperIds.has(pt.paper_id) && !isSolutionMethodId(pt.taxonomy_id)) {
      taxIds.add(pt.taxonomy_id);
    }
  });

  // Structural taxonomy → requirements
  const reqIds = new Set();
  REQUIREMENT_TAXONOMY.forEach(rt => {
    if (taxIds.has(rt.taxonomyId)) {
      reqIds.add(rt.reqId);
    }
  });

  const activeMethodElements = new Set();

  renderMethods(activeMethodElements);
  renderPapers(PAPERS.filter(p => paperIds.has(p.id)));
  renderTaxonomy(taxIds);
  renderRequirements(REQUIREMENTS.filter(r => reqIds.has(r.id)));
});