export function renderAIPanel(panelEl, analysis) {
  if (!analysis) {
    panelEl.innerHTML = "<p>En attente du tour IA...</p>";
    return;
  }
  const { top_moves, nodes_explored, depth, best_move } = analysis;
  panelEl.innerHTML = `
    <h3>Analyse IA</h3>
    <p class="meta">Profondeur: ${depth} | Nœuds explorés: ${nodes_explored}</p>
    <ol class="move-list">
      ${top_moves.map((m, i) => `
        <li class="${m.cell.join(",") === best_move.join(",") ? "best" : ""}">
          <strong>#${i + 1}</strong>
          Case (${m.cell.join(", ")}) — Score: <em>${m.score.toFixed(1)}</em>
          <br><span class="label">${m.label}</span>
        </li>
      `).join("")}
    </ol>
    <p class="hint">Le coup en surbrillance est celui choisi par l'IA.</p>
  `;
}
