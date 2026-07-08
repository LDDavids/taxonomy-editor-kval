/**
 * actionDialog.js — small in-page confirmation/notice dialog.
 */

function showActionDialog(options = {}) {
  const {
    title = "Apstiprināt darbību",
    message = "",
    confirmText = "Apstiprināt",
    cancelText = "Atcelt",
    danger = false,
    showCancel = true
  } = options;

  return new Promise(resolve => {
    const previousFocus = document.activeElement;

    const backdrop = document.createElement("div");
    backdrop.className = "action-dialog-backdrop";

    const dialog = document.createElement("div");
    dialog.className = "action-dialog";
    dialog.setAttribute("role", "alertdialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "actionDialogTitle");
    dialog.setAttribute("aria-describedby", "actionDialogMessage");

    const header = document.createElement("div");
    header.className = "action-dialog-header";

    const heading = document.createElement("h2");
    heading.className = "h6 mb-0";
    heading.id = "actionDialogTitle";
    heading.textContent = title;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "btn-close";
    closeButton.setAttribute("aria-label", "Aizvērt");

    header.append(heading, closeButton);

    const body = document.createElement("div");
    body.className = "action-dialog-body";
    const messageEl = document.createElement("p");
    messageEl.id = "actionDialogMessage";
    messageEl.textContent = message;
    body.append(messageEl);

    const footer = document.createElement("div");
    footer.className = "action-dialog-footer";

    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = danger ? "btn btn-danger" : "btn btn-primary";
    confirmButton.textContent = confirmText;

    let cancelButton = null;
    if (showCancel) {
      cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.className = "btn btn-outline-secondary";
      cancelButton.textContent = cancelText;
      footer.append(cancelButton);
    }
    footer.append(confirmButton);

    dialog.append(header, body, footer);
    document.body.append(backdrop, dialog);

    const cleanup = value => {
      document.removeEventListener("keydown", onKeyDown);
      backdrop.remove();
      dialog.remove();
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
      resolve(value);
    };

    const onKeyDown = event => {
      if (event.key === "Escape") cleanup(false);
    };

    closeButton.addEventListener("click", () => cleanup(false));
    backdrop.addEventListener("click", () => cleanup(false));
    if (cancelButton) cancelButton.addEventListener("click", () => cleanup(false));
    confirmButton.addEventListener("click", () => cleanup(true));
    document.addEventListener("keydown", onKeyDown);

    confirmButton.focus();
  });
}

function showActionNotice(title, message, confirmText = "OK") {
  return showActionDialog({
    title,
    message,
    confirmText,
    showCancel: false
  });
}
