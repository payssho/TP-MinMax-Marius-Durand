import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

let gameId = null;
let selectedPlace = null;

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function updateStatus(state) {
  const el = document.getElementById("status");
  if (state.winner) {
    el.textContent = `Quarto ! Victoire : ${state.winner === "human" ? "Humain" : "IA"}`;
  } else if (state.is_over) {
    el.textContent = "Match nul";
  } else if (state.awaiting === "pick") {
    el.textContent = state.current_player === "human"
      ? "À vous : choisissez une pièce pour l'IA"
      : "L'IA choisit une pièce...";
  } else {
    el.textContent = state.current_player === "human"
      ? "À vous : placez la pièce, puis choisissez-en une pour l'IA"
      : "L'IA joue...";
  }
}

function refreshUI(state, analysis = null) {
  renderBoard(
    document.getElementById("board"),
    document.getElementById("piece-pool"),
    document.getElementById("pending-area"),
    state,
    onHumanAction
  );
  renderAIPanel(document.getElementById("ai-panel"), analysis);
  updateStatus(state);
}

async function submitMove(body) {
  const state = await api(`/api/games/${gameId}/move`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  selectedPlace = null;
  refreshUI(state);
  if (!state.is_over && state.current_player === "ai") {
    await triggerAIMove();
  }
}

async function triggerAIMove() {
  const data = await api(`/api/games/${gameId}/ai-move`, { method: "POST" });
  selectedPlace = null;
  refreshUI(data.state, data.ai_analysis);
}

async function onHumanAction(action) {
  const stateRes = await api(`/api/games/${gameId}`);
  if (stateRes.awaiting === "pick") {
    await submitMove({ place: null, give: action.pieceId });
    return;
  }
  if (action.type === "place") {
    selectedPlace = [action.row, action.col];
    document.getElementById("status").textContent =
      `Case (${action.row},${action.col}) sélectionnée — choisissez une pièce à donner à l'IA`;
    return;
  }
  if (action.type === "give" && selectedPlace) {
    await submitMove({ place: selectedPlace, give: action.pieceId });
  }
}

async function init() {
  const data = await api("/api/games", { method: "POST" });
  gameId = data.game_id;
  refreshUI(data.state);
}

init();
