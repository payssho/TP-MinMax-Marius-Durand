import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

let gameId = null;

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
    el.textContent = `Victoire : ${state.winner === "human" ? "Humain" : "IA"}`;
  } else if (state.is_over) {
    el.textContent = "Match nul";
  } else {
    el.textContent = `Tour : ${state.current_player === "human" ? "Humain" : "IA"}`;
  }
}

async function triggerAIMove() {
  const data = await api(`/api/games/${gameId}/ai-move`, { method: "POST" });
  renderBoard(document.getElementById("board"), data.state, onHumanMove);
  renderAIPanel(document.getElementById("ai-panel"), data.ai_analysis);
  updateStatus(data.state);
}

async function onHumanMove(cell) {
  const state = await api(`/api/games/${gameId}/move`, {
    method: "POST",
    body: JSON.stringify({ cell }),
  });
  renderBoard(document.getElementById("board"), state, onHumanMove);
  updateStatus(state);
  if (!state.is_over && state.current_player === "ai") {
    await triggerAIMove();
  }
}

async function init() {
  const data = await api("/api/games", { method: "POST" });
  gameId = data.game_id;
  renderBoard(document.getElementById("board"), data.state, onHumanMove);
  renderAIPanel(document.getElementById("ai-panel"), null);
  updateStatus(data.state);
}

init();
