import { renderLegendPiece } from "./pieces.js";

function initLegend() {
  const dialog = document.getElementById("rules-dialog");
  const btnOpen = document.getElementById("btn-rules");
  const btnClose = document.getElementById("btn-close-rules");

  btnOpen?.addEventListener("click", () => dialog?.showModal());
  btnClose?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  const items = document.querySelectorAll(".legend-item");
  const examples = [
    [{ tall: true, light: true, round: true, solid: true }, { tall: false, light: true, round: true, solid: true }],
    [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: false, round: true, solid: true }],
    [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: true, round: false, solid: true }],
    [{ tall: false, light: true, round: true, solid: true }, { tall: false, light: true, round: true, solid: false }],
  ];

  items.forEach((item, i) => {
    const svg = item.querySelector(".legend-svg");
    if (!svg) return;
    const [left, right] = examples[i];
    renderLegendPiece(svg, 18, 38, 36, left);
    renderLegendPiece(svg, 42, 38, 36, right);
  });
}

initLegend();
