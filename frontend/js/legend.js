import { renderLegendPiece } from "./pieces.js";

const EXAMPLES = [
  [{ tall: true, light: true, round: true, solid: true }, { tall: false, light: true, round: true, solid: true }],
  [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: false, round: true, solid: true }],
  [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: true, round: false, solid: true }],
  [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: true, round: true, solid: false }],
];

function fillLegend(root = document) {
  const items = root.querySelectorAll(".legend-item");
  items.forEach((item, i) => {
    const svg = item.querySelector(".legend-svg");
    if (!svg) return;
    svg.innerHTML = "";
    const [left, right] = EXAMPLES[i % EXAMPLES.length];
    renderLegendPiece(svg, 18, 38, 36, left);
    renderLegendPiece(svg, 42, 38, 36, right);
  });
}

function initLegend() {
  const dialog = document.getElementById("rules-dialog");
  const btnOpen = document.getElementById("btn-rules");
  const btnClose = document.getElementById("btn-close-rules");

  fillLegend(document.getElementById("menu-screen") || document);
  fillLegend(dialog || document);

  btnOpen?.addEventListener("click", () => {
    fillLegend(dialog);
    dialog?.showModal();
  });
  btnClose?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
}

initLegend();
