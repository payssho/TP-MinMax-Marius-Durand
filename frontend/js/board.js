import { cubeToPixel, hexPoints } from "./hex.js";

const PLAYER_COLORS = { human: "#3b82f6", ai: "#ef4444" };

export function renderBoard(svgEl, state, onCellClick) {
  svgEl.innerHTML = "";
  const { board, valid_moves, current_player, winner } = state;
  const radius = board.radius;
  const cells = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      cells.push([q, r, -q - r]);
    }
  }
  const validSet = new Set(valid_moves.map((c) => c.join(",")));

  cells.forEach(([q, r, s]) => {
    const { x, y } = cubeToPixel(q, r);
    const key = `${q},${r},${s}`;
    const stack = board.stacks[key] || [];
    const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    polygon.setAttribute("points", hexPoints(x, y));
    polygon.classList.add("hex-cell");
    if (q === 0 && r === 0 && s === 0) polygon.classList.add("hex-center");
    if (validSet.has(key) && current_player === "human" && !winner) {
      polygon.classList.add("hex-playable");
      polygon.addEventListener("click", () => onCellClick([q, r, s]));
    }
    svgEl.appendChild(polygon);

    if (stack.length > 0) {
      const owner = stack[stack.length - 1];
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", 10 + stack.length * 2);
      circle.setAttribute("fill", PLAYER_COLORS[owner]);
      circle.setAttribute("class", "hex-piece");
      svgEl.appendChild(circle);
    }
  });
}
