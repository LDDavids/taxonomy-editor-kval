/**
 * escapeListener.js — nodrošina atgriešanos uz index lapu ar Escape taustiņu.
 */

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  event.preventDefault();
  window.location.href = "../Home/index.html";
});
