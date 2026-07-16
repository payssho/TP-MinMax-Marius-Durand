import { renderPiece } from "./pieces.js";

const CELL = 80;
const PAD = 20;

/**
 * @param interactiveTurn {boolean} true si le joueur courant peut cliquer (humain en PvE, les deux en PvP)
 */
export function renderBoard(
  boardEl,
  poolEl,
  pendingEl,
  state,
  onAction,
  selectedPlace = null,
  aiHighlight = null,
  interactiveTurn = true
) {
  boardEl.innerHTML = "";
  poolEl.innerHTML = "";
  pendingEl.innerHTML = "";

  const { board, available_pieces, pending_piece, valid_moves, winner, awaiting } = state;
  const validPlaces = new Set(
    valid_moves.filter((m) => m.place).map((m) => m.place.join(","))
  );
  const validGives = new Set(
    valid_moves.filter((m) => m.give !== null && m.give !== undefined).map((m) => m.give)
  );
  const selectedKey = selectedPlace ? selectedPlace.join(",") : null;
  const aiKey = aiHighlight ? aiHighlight.join(",") : null;
  const canAct = interactiveTurn && !winner;
  const canPlace = awaiting === "place" && canAct;

  // Mini zone pièce : aperçu si à placer (pas encore posée), sinon emplacement vide
  if (pending_piece && awaiting === "place" && !selectedPlace) {
    const mini = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    mini.setAttribute("width", "48");
    mini.setAttribute("height", "64");
    pendingEl.appendChild(mini);
    renderPiece(mini, 24, 42, 40, pending_piece);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "pending-placeholder";
    placeholder.innerHTML = `<span class="pending-slot" aria-hidden="true"></span>`;
    pendingEl.appendChild(placeholder);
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
      const isSelected = selectedKey === key;
      const isAiPlace = aiKey === key;

      if (isAiPlace) rect.classList.add("ai-placed");

      if (!piece && validPlaces.has(key) && canPlace) {
        rect.classList.add("playable");
        if (isSelected) rect.classList.add("selected");
        rect.addEventListener("click", () => onAction({ type: "place", row: r, col: c }));
      }
      boardEl.appendChild(rect);

      if (piece) {
        const g = renderPiece(boardEl, x, y + 14, 48, piece);
        if (isAiPlace) g.classList.add("piece-ai-just-placed");
      } else if (isSelected && pending_piece) {
        renderPiece(boardEl, x, y + 14, 48, pending_piece);
      }
    }
  }

  const availableById = new Map(available_pieces.map((p) => [p.id, p]));
  const canPick = awaiting === "pick" && canAct;
  const canGiveAfterPlace = canPlace && !!selectedPlace && available_pieces.length > 0;

  for (let id = 0; id < 16; id++) {
    const col = id % 4;
    const row = Math.floor(id / 4);
    const x = 40 + col * 80;
    const y = 70 + row * 85;
    const piece = availableById.get(id);
    if (!piece) continue;
    const interactive = (canPick || canGiveAfterPlace) && validGives.has(piece.id);
    const g = renderPiece(poolEl, x, y, 46, piece, { interactive });
    if (interactive) {
      g.addEventListener("click", () => onAction({ type: "give", pieceId: piece.id }));
    }
  }
}
