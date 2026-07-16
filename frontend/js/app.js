import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

const AI_THINK_MS = 900;
const HIGHLIGHT_MS = 2200;

let gameId = null;
let selectedPlace = null;
let lastState = null;
let lastAnalysis = null;
let aiHighlight = null; // [row, col] case placée par l'IA
let highlightTimer = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
  } else if (state.current_player === "ai") {
    el.textContent = "L'IA réfléchit…";
  } else {
    el.textContent = "À vous : placez la pièce reçue sur une case vide";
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
    selectedPlace,
    aiHighlight
  );
  renderAIPanel(document.getElementById("ai-panel"), lastAnalysis);
  updateStatus(state);
}

function setAiHighlight(cell) {
  if (highlightTimer) clearTimeout(highlightTimer);
  aiHighlight = cell;
  highlightTimer = setTimeout(() => {
    aiHighlight = null;
    if (lastState) refreshUI(lastState);
  }, HIGHLIGHT_MS);
}

function extractAiPlace(analysis, state) {
  if (analysis?.best_move?.place) return analysis.best_move.place;
  for (let i = state.history.length - 1; i >= 0; i--) {
    const h = state.history[i];
    if (h.action === "place" && h.by === "ai") return h.cell;
  }
  return null;
}

async function submitMove(body) {
  const state = await api(`/api/games/${gameId}/move`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  selectedPlace = null;
  refreshUI(state);
  if (!state.is_over && state.current_player === "ai") {
    await sleep(AI_THINK_MS);
    await triggerAIMove();
  }
}

async function triggerAIMove() {
  const data = await api(`/api/games/${gameId}/ai-move`, { method: "POST" });
  selectedPlace = null;
  const placed = extractAiPlace(data.ai_analysis, data.state);
  if (placed) setAiHighlight(placed);
  refreshUI(data.state, data.ai_analysis);
}

async function onHumanAction(action) {
  const stateRes = lastState || await api(`/api/games/${gameId}`);

  if (stateRes.awaiting === "pick") {
    if (action.type !== "give") return;
    await submitMove({ place: null, give: action.pieceId });
    return;
  }

  if (action.type === "place") {
    selectedPlace = [action.row, action.col];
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

  if (action.type === "give" && selectedPlace) {
    await submitMove({ place: selectedPlace, give: action.pieceId });
  }
}

async function init() {
  const data = await api("/api/games", { method: "POST" });
  gameId = data.game_id;
  selectedPlace = null;
  lastAnalysis = null;
  aiHighlight = null;
  refreshUI(data.state);
}

init();
