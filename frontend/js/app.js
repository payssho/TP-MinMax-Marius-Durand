import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

const AI_THINK_MS = 900;
const HIGHLIGHT_MS = 2200;

let gameId = null;
let gameMode = "pve"; // "pve" | "pvp"
let selectedPlace = null;
let lastState = null;
let lastAnalysis = null;
let aiHighlight = null;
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

function playerLabel(player) {
  if (gameMode === "pvp") {
    return player === "human" ? "Joueur 1" : "Joueur 2";
  }
  return player === "human" ? "Humain" : "IA";
}

function opponentWord() {
  return gameMode === "pvp" ? "l'adversaire" : "l'IA";
}

function updateStatus(state) {
  const el = document.getElementById("status");
  if (state.winner) {
    el.textContent = `Quarto ! Victoire : ${playerLabel(state.winner)}`;
  } else if (state.is_over) {
    el.textContent = "Match nul";
  } else if (state.awaiting === "pick") {
    el.textContent = `À ${playerLabel(state.current_player)} : choisissez une pièce pour ${opponentWord()}`;
  } else if (selectedPlace) {
    el.textContent = state.available_pieces.length > 0
      ? `Pièce placée — choisissez une pièce à donner à ${opponentWord()}`
      : "Dernière pièce…";
  } else if (gameMode === "pve" && state.current_player === "ai") {
    el.textContent = "L'IA réfléchit…";
  } else {
    el.textContent = `À ${playerLabel(state.current_player)} : placez la pièce reçue sur une case vide`;
  }
}

function refreshUI(state, analysis = null) {
  lastState = state;
  if (analysis !== null) lastAnalysis = analysis;

  const interactiveTurn =
    !state.is_over && (gameMode === "pvp" || state.current_player === "human");

  renderBoard(
    document.getElementById("board"),
    document.getElementById("piece-pool"),
    document.getElementById("pending-area"),
    state,
    onHumanAction,
    selectedPlace,
    aiHighlight,
    interactiveTurn
  );

  const aiPanel = document.getElementById("ai-panel");
  if (gameMode === "pve") {
    aiPanel.classList.remove("hidden");
    renderAIPanel(aiPanel, lastAnalysis);
  } else {
    aiPanel.classList.remove("hidden");
    aiPanel.innerHTML =
      "<h3>Mode 2 joueurs</h3><p class=\"hint\">Les deux joueurs jouent à tour de rôle sur le même écran. Pas d'analyse IA.</p>";
  }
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
  if (!state.is_over && gameMode === "pve" && state.current_player === "ai") {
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

  // En PvP et PvE, les deux joueurs humains (ou humain seul) utilisent les clics
  // En PvE, le tour "ai" est géré par triggerAIMove — on ignore les clics
  if (gameMode === "pve" && stateRes.current_player === "ai" && !stateRes.is_over) {
    return;
  }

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

function showMenu() {
  document.getElementById("menu-screen").classList.remove("hidden");
  document.getElementById("game-screen").classList.add("hidden");
  gameId = null;
  lastState = null;
  lastAnalysis = null;
  selectedPlace = null;
  aiHighlight = null;
  if (highlightTimer) clearTimeout(highlightTimer);
}

async function startGame(mode) {
  gameMode = mode;
  const data = await api("/api/games", {
    method: "POST",
    body: JSON.stringify({ mode }),
  });
  gameId = data.game_id;
  selectedPlace = null;
  lastAnalysis = null;
  aiHighlight = null;

  document.getElementById("menu-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.remove("hidden");
  document.getElementById("game-subtitle").textContent =
    mode === "pvp" ? "Humain vs Humain" : "Humain vs Bot";

  refreshUI(data.state);
}

function init() {
  document.querySelectorAll(".btn-mode").forEach((btn) => {
    btn.addEventListener("click", () => startGame(btn.dataset.mode));
  });
  document.getElementById("btn-menu")?.addEventListener("click", showMenu);
  showMenu();
}

init();
