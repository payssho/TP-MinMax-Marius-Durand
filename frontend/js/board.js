import { renderPiece } from "./pieces.js";

const CELL = 80;
const PAD = 20;

export function renderBoard(boardEl, poolEl, pendingEl, state, onAction) {
  boardEl.innerHTML = "";
  poolEl.innerHTML = "";
  pendingEl.innerHTML = "";

  const { board, available_pieces, pending_piece, valid_moves, current_player, winner, awaiting } = state;
  const validPlaces = new Set(
    valid_moves.filter((m) => m.place).map((m) => m.place.join(","))
  );
  const validGives = new Set(valid_moves.map((m) => m.give));

  if (pending_piece && current_player === "human" && !winner) {
    pendingEl.textContent = "Pièce à placer (choisie par l'IA) :";
    const mini = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    mini.setAttribute("width", "48");
    mini.setAttribute("height", "48");
    pendingEl.appendChild(mini);
    renderPiece(mini, 24, 28, 40, pending_piece);
  } else if (awaiting === "pick" && current_player === "human" && !winner) {
    pendingEl.textContent = "Choisissez une pièce à donner à l'IA.";
  }

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = PAD + c * CELL + CELL / 2;
      const y = PAD + r * CELL + CELL / 2;
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", String(PAD + c * CELL));
      rect.setAttribute("y", String(PAD + r * CELL));
      rect.setAttribute("width", String(CELL - 4));
      rect.setAttribute("height", String(CELL - 4));
      rect.classList.add("board-cell");
      const key = `${r},${c}`;
      const piece = board.grid[r][c];
      if (!piece && validPlaces.has(key) && current_player === "human" && !winner) {
        rect.classList.add("playable");
        rect.addEventListener("click", () => onAction({ type: "place", row: r, col: c }));
      }
      boardEl.appendChild(rect);
      if (piece) {
        renderPiece(boardEl, x, y, 50, piece);
      }
    }
  }

  available_pieces.forEach((piece, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 40 + col * 80;
    const y = 50 + row * 80;
    const g = renderPiece(poolEl, x, y, 44, piece, {
      interactive: validGives.has(piece.id) && current_player === "human" && !winner,
    });
    if (validGives.has(piece.id) && current_player === "human" && !winner) {
      g.addEventListener("click", () => onAction({ type: "give", pieceId: piece.id }));
    }
  });
}
