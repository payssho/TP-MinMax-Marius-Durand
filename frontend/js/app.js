import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

let gameId = null;
let selectedPlace = null;
let lastState = null;
let lastAnalysis = null;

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
  } else if (selectedPlace) {
    el.textContent = state.available_pieces.length > 0
      ? "Pièce placée — choisissez une pièce à donner à l'IA"
      : "Dernière pièce…";
  } else {
    el.textContent = state.current_player === "human"
      ? "À vous : placez la pièce reçue sur une case vide"
      : "L'IA joue...";
  }
}

function refreshUI(state, analysis = null) {
  lastState = state;
  if (analysis !== null) lastAnalysis = analysis;
  renderBoard(
    document.getElementById("board"),
    document.getElementById("piece-pool"),
    document.getElementById("pending-area"),
    state,
    onHumanAction,
    selectedPlace
  );
  renderAIPanel(document.getElementById("ai-panel"), lastAnalysis);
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
  const stateRes = lastState || await api(`/api/games/${gameId}`);

  if (stateRes.awaiting === "pick") {
    if (action.type !== "give") return;
    await submitMove({ place: null, give: action.pieceId });
    return;
  }

  // Phase place : d'abord cliquer une case → aperçu immédiat
  if (action.type === "place") {
    selectedPlace = [action.row, action.col];
    // Victoire / dernière case / plateau plein : valider tout de suite
    const endsGame = stateRes.valid_moves.some(
      (m) =>
        m.place &&
        m.place[0] === action.row &&
        m.place[1] === action.col &&
        (m.give === null || m.give === undefined)
    );
    if (endsGame) {
      await submitMove({ place: selectedPlace, give: null });
      return;
    }
    refreshUI(stateRes);
    return;
  }

  // Puis cliquer une pièce de la réserve à donner
  if (action.type === "give" && selectedPlace) {
    await submitMove({ place: selectedPlace, give: action.pieceId });
  }
}

async function init() {
  const data = await api("/api/games", { method: "POST" });
  gameId = data.game_id;
  selectedPlace = null;
  lastAnalysis = null;
  refreshUI(data.state);
}

init();
