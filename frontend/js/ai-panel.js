function describeMove(m) {
  if (!m.place) return `Donner pièce #${m.give}`;
  if (m.give === null || m.give === undefined) return `Placer (${m.place.join(",")})`;
  return `Placer (${m.place.join(",")}), donner #${m.give}`;
}

export function renderAIPanel(panelEl, analysis) {
  if (!analysis) {
    panelEl.innerHTML = "<p>En attente du tour IA...</p>";
    return;
  }
  const { top_moves, nodes_explored, depth, best_move } = analysis;
  const bestKey = JSON.stringify(best_move);
  panelEl.innerHTML = `
    <h3>Analyse IA</h3>
    <p class="meta">Profondeur: ${depth} | Nœuds explorés: ${nodes_explored}</p>
    <ol class="move-list">
      ${top_moves.map((m, i) => `
        <li class="${JSON.stringify(m.move) === bestKey ? "best" : ""}">
          <strong>#${i + 1}</strong>
          ${describeMove(m.move)} — Score: <em>${m.score.toFixed(1)}</em>
          <br><span class="label">${m.label}</span>
        </li>
      `).join("")}
    </ol>
    <p class="hint">Stub actif — scores fictifs jusqu'à implémentation MinMax.</p>
  `;
}
