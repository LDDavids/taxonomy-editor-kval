/**
 * keypressListener.js — Taustiņu nospiešanas klausītājs, kas nodrošina ātras režīmu pārslēgšanas iespējas.
 * 
 */

const keypressListener = (event) => {
  const infoDialog = document.getElementById("infoDialog");
  const isInfoOpen = infoDialog && !infoDialog.hidden;

  if (event.key.toLowerCase() === "i") {
    const infoControl = isInfoOpen
      ? document.getElementById("infoClose")
      : document.getElementById("info");
    if (infoControl) {
      event.preventDefault();
      infoControl.click();
    }
    return;
  }

  if (event.key === "Escape") { // Pāriet atpakaļ uz index.html
    if (isInfoOpen) return;
    return;
  }

  if (isInfoOpen) return;

  switch (event.key.toLowerCase()) {

    // Pārslēdz stāvoli
    // Filtra loģikas režīmi
    case "a": { // Pārslēdz uz "OR"
        const orMode = document.getElementById("modeOr");
        if (!orMode || orMode.checked) return;
        orMode.checked = true;
        orMode.dispatchEvent(new Event("change", { bubbles: true }));
        break;
    }
    case "s": { // Pārslēdz uz "AND"
        const andMode = document.getElementById("modeAnd");
        if (!andMode || andMode.checked) return;
        andMode.checked = true;
        andMode.dispatchEvent(new Event("change", { bubbles: true }));
        break;
    }
    
    // Skata režīmi
    case "f": { // Pārslēdz uz "Highlight" režīmu
        const highlight = document.getElementById("displayHighlight");
        if (!highlight || highlight.checked) return;
        highlight.checked = true;
        highlight.dispatchEvent(new Event("change", { bubbles: true }));
        break;
    }
    case "g": { // Pārslēdz uz "Filter" režīmu
        const filter = document.getElementById("displayFilter");
        if (!filter || filter.checked) return;
        filter.checked = true;
        filter.dispatchEvent(new Event("change", { bubbles: true }));
        break;
    }

    case "r": { // Notīra selected stāvokli un rāda visu
      if (typeof resetExplorerView === "function") resetExplorerView();
      // Clears trace mode summary diagram
      const traceModeSummary = document.getElementById("traceModeSummary");
      if (traceModeSummary) traceModeSummary.innerHTML = "";
      break;
    }

    // Skatīšanas un rediģēšanas režīmi
    case "w": { // Pārslēdz uz "Skatīt" režīmu
      const editDisable = document.getElementById("editDisable");
      if (!editDisable || editDisable.checked) return;
      editDisable.checked = true;
      editDisable.dispatchEvent(new Event("change", { bubbles: true }));
      break;
    }
    case "e": { // Pārslēdz uz "Rediģēt" režīmu
      const editEnable = document.getElementById("editEnable");
      if (!editEnable || editEnable.checked) return;
      editEnable.checked = true;
      editEnable.dispatchEvent(new Event("change", { bubbles: true }));
      break;
    }


    // Pārslēdz skatus
    case "d": { // Pārslēdz uz "Dati" skatu
      const dataLink = document.querySelector('a[href="../Data/index.html"]');
      if (dataLink) {
        dataLink.click();
      }
      break;
    }

    // Pāriet uz create lapām
    case "1": { // Requirements create
      window.location.href = "../Requirements/create.html";
      break;
    }
    case "2": { // Taxonomy create
      window.location.href = "../Taxonomy/create.html";
      break;
    }
    case "3": { // Papers create
      window.location.href = "../Papers/create.html";
      break;
    }
    case "4": { // Methods create
      window.location.href = "../Methods/create.html";
      break;
    }
  }
};

document.addEventListener("keydown", keypressListener);
