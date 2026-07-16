const NS = "http://www.w3.org/2000/svg";

export function renderPiece(parent, x, y, size, piece, { interactive = false, selected = false } = {}) {
  const g = document.createElementNS(NS, "g");
  g.setAttribute("transform", `translate(${x},${y})`);
  g.dataset.pieceId = String(piece.id);

  const h = piece.tall ? size * 0.55 : size * 0.35;
  const base = piece.round ? size * 0.38 : size * 0.34;
  const fill = piece.light ? "#f5e6c8" : "#5c4033";
  const stroke = piece.light ? "#c4a574" : "#3d2817";

  const shadow = document.createElementNS(NS, "ellipse");
  shadow.setAttribute("cx", "2");
  shadow.setAttribute("cy", String(h + 4));
  shadow.setAttribute("rx", String(base));
  shadow.setAttribute("ry", String(base * 0.35));
  shadow.setAttribute("fill", "rgba(0,0,0,0.25)");
  g.appendChild(shadow);

  const body = document.createElementNS(NS, piece.round ? "circle" : "rect");
  if (piece.round) {
    body.setAttribute("cx", "0");
    body.setAttribute("cy", String(h / 2));
    body.setAttribute("r", String(base));
  } else {
    body.setAttribute("x", String(-base));
    body.setAttribute("y", String(h / 2 - base));
    body.setAttribute("width", String(base * 2));
    body.setAttribute("height", String(base * 2));
    body.setAttribute("rx", "4");
  }
  body.setAttribute("fill", piece.solid ? fill : "none");
  body.setAttribute("stroke", stroke);
  body.setAttribute("stroke-width", piece.solid ? "0" : "2.5");
  g.appendChild(body);

  const cap = document.createElementNS(NS, "circle");
  cap.setAttribute("cx", "0");
  cap.setAttribute("cy", String(-h / 2 + 4));
  cap.setAttribute("r", String(base * 0.45));
  cap.setAttribute("fill", piece.solid ? fill : "none");
  cap.setAttribute("stroke", stroke);
  cap.setAttribute("stroke-width", "2");
  g.appendChild(cap);

  if (interactive) {
    g.classList.add("piece-interactive");
  }
  if (selected) {
    g.classList.add("piece-selected");
  }
  parent.appendChild(g);
  return g;
}

export function formatPieceLabel(piece) {
  const attrs = [];
  attrs.push(piece.tall ? "grand" : "petit");
  attrs.push(piece.light ? "clair" : "foncé");
  attrs.push(piece.round ? "rond" : "carré");
  attrs.push(piece.solid ? "plein" : "creux");
  return attrs.join(", ");
}
