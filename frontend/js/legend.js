import { renderLegendPiece } from "./pieces.js";

const EXAMPLES = [
  [{ tall: true, light: true, round: true, solid: true }, { tall: false, light: true, round: true, solid: true }],
  [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: false, round: true, solid: true }],
  [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: true, round: false, solid: true }],
  [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: true, round: true, solid: false }],
];

function fillLegend(root = document) {
  if (!root) return;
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

function openRules() {
  const dialog = document.getElementById("rules-dialog");
  fillLegend(dialog);
  dialog?.showModal();
}

function initLegend() {
  const dialog = document.getElementById("rules-dialog");
  const btnClose = document.getElementById("btn-close-rules");

  document.getElementById("btn-rules")?.addEventListener("click", openRules);
  document.getElementById("btn-rules-menu")?.addEventListener("click", openRules);

  btnClose?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
}

initLegend();
