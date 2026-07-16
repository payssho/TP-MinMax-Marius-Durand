const NS = "http://www.w3.org/2000/svg";

const GRAD_IDS = {
  lightSide: "grad-light-side",
  darkSide: "grad-dark-side",
  lightTop: "grad-light-top",
  darkTop: "grad-dark-top",
};

function el(name, attrs = {}) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function ensureGradients(svgRoot) {
  let defs = svgRoot.querySelector("defs");
  if (!defs) {
    defs = el("defs");
    svgRoot.insertBefore(defs, svgRoot.firstChild);
  }
  if (defs.querySelector(`#${GRAD_IDS.lightSide}`)) return;

  const specs = [
    [GRAD_IDS.lightSide, "#dcc9a3", "#9a7348"],
    [GRAD_IDS.darkSide, "#7a5235", "#3d2515"],
    [GRAD_IDS.lightTop, "#faf0dc", "#e8d5b0"],
    [GRAD_IDS.darkTop, "#a07048", "#6b4528"],
  ];

  for (const [id, c1, c2] of specs) {
    const grad = el("linearGradient", { id, x1: "0%", y1: "0%", x2: "100%", y2: "0%" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": c1 }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": c2 }));
    defs.appendChild(grad);
  }
}

function palette(light) {
  return light
    ? {
        side: `url(#${GRAD_IDS.lightSide})`,
        top: `url(#${GRAD_IDS.lightTop})`,
        rim: "#b89968",
        hole: "#1a120c",
        holeInner: "#0a0705",
        leftFace: "#c9b088",
        rightFace: "#a08050",
      }
    : {
        side: `url(#${GRAD_IDS.darkSide})`,
        top: `url(#${GRAD_IDS.darkTop})`,
        rim: "#3d2817",
        hole: "#120c08",
        holeInner: "#050403",
        leftFace: "#5a3820",
        rightFace: "#3d2512",
      };
}

function drawTopHighlight(g, piece, rx, ryTop, topY, pal) {
  if (piece.round) {
    g.appendChild(el("ellipse", {
      cx: -rx * 0.22,
      cy: topY - ryTop * 0.12,
      rx: rx * 0.32,
      ry: ryTop * 0.22,
      fill: "rgba(255,255,255,0.18)",
    }));
  }
}

function renderRoundPiece(g, piece, rx, ryTop, bodyH, footY, pal) {
  const topY = footY - bodyH;

  g.appendChild(el("ellipse", {
    cx: 0, cy: footY + 3, rx: rx * 1.05, ry: ryTop * 0.85,
    fill: "rgba(0,0,0,0.4)",
  }));

  // Corps toujours opaque
  g.appendChild(el("rect", {
    x: -rx, y: topY, width: rx * 2, height: bodyH,
    fill: pal.side,
  }));
  g.appendChild(el("ellipse", {
    cx: 0, cy: footY, rx, ry: ryTop,
    fill: pal.side,
  }));

  // Dessus opaque
  g.appendChild(el("ellipse", {
    cx: 0, cy: topY, rx, ry: ryTop,
    fill: pal.top, stroke: pal.rim, "stroke-width": 1.2,
  }));
  drawTopHighlight(g, piece, rx, ryTop, topY, pal);

  // Creux = trou centré sur le dessus uniquement
  if (!piece.solid) {
    const holeRx = rx * 0.45;
    const holeRy = ryTop * 0.45;
    g.appendChild(el("ellipse", {
      cx: 0, cy: topY, rx: holeRx, ry: holeRy,
      fill: pal.hole,
    }));
    g.appendChild(el("ellipse", {
      cx: 0, cy: topY + holeRy * 0.2, rx: holeRx * 0.72, ry: holeRy * 0.45,
      fill: pal.holeInner,
    }));
  }
}

function renderSquarePiece(g, piece, hw, depth, bodyH, footY, pal) {
  const topY = footY - bodyH;
  const skew = depth * 0.55;

  // Coin arrière (haut de l'écran) et avant (bas = vers le spectateur)
  const bl = [-hw, footY];
  const br = [hw, footY];
  const fl = [-hw + skew, footY + depth];
  const fr = [hw + skew, footY + depth];

  const tbl = [-hw, topY];
  const tbr = [hw, topY];
  const tfl = [-hw + skew, topY + depth];
  const tfr = [hw + skew, topY + depth];

  g.appendChild(el("ellipse", {
    cx: skew / 2, cy: footY + depth + 4, rx: hw * 1.15, ry: depth * 0.9,
    fill: "rgba(0,0,0,0.4)",
  }));

  // Bloc plein : 3 faces visibles (gauche, droite, avant)
  g.appendChild(el("polygon", {
    points: [...bl, ...fl, ...tfl, ...tbl].join(" "),
    fill: pal.leftFace, stroke: pal.rim, "stroke-width": 0.8,
  }));
  g.appendChild(el("polygon", {
    points: [...br, ...fr, ...tfr, ...tbr].join(" "),
    fill: pal.rightFace, stroke: pal.rim, "stroke-width": 0.8,
  }));
  // Face avant — sans elle le carré paraît « ouvert / à moitié vide »
  g.appendChild(el("polygon", {
    points: [...fl, ...fr, ...tfr, ...tfl].join(" "),
    fill: pal.side, stroke: pal.rim, "stroke-width": 0.8,
  }));

  // Dessus opaque
  g.appendChild(el("polygon", {
    points: [...tbl, ...tbr, ...tfr, ...tfl].join(" "),
    fill: pal.top, stroke: pal.rim, "stroke-width": 1.2,
  }));
  g.appendChild(el("polygon", {
    points: [
      tbl[0] + hw * 0.15, tbl[1] + depth * 0.2,
      tbr[0] - hw * 0.15, tbr[1] + depth * 0.2,
      tbr[0] - hw * 0.05, tbr[1] + depth * 0.45,
      tbl[0] + hw * 0.25, tbl[1] + depth * 0.45,
    ].join(" "),
    fill: "rgba(255,255,255,0.12)",
  }));

  // Creux = trou sur le dessus uniquement (structure du bloc reste pleine)
  if (!piece.solid) {
    const holeHw = hw * 0.4;
    const holeDepth = depth * 0.4;
    const cy = topY + depth * 0.3;
    const htl = [-holeHw, cy];
    const htr = [holeHw, cy];
    const hfl = [-holeHw + skew * 0.4, cy + holeDepth];
    const hfr = [holeHw + skew * 0.4, cy + holeDepth];
    g.appendChild(el("polygon", {
      points: [...htl, ...htr, ...hfr, ...hfl].join(" "),
      fill: pal.hole,
      stroke: pal.rim,
      "stroke-width": 0.8,
    }));
    g.appendChild(el("polygon", {
      points: [
        htl[0] * 0.55, htl[1] + holeDepth * 0.15,
        htr[0] * 0.55, htr[1] + holeDepth * 0.15,
        hfr[0] * 0.55, hfr[1] - holeDepth * 0.1,
        hfl[0] * 0.55, hfl[1] - holeDepth * 0.1,
      ].join(" "),
      fill: pal.holeInner,
    }));
  }
}

export function renderPiece(parent, cx, cy, size, piece, { interactive = false, selected = false } = {}) {
  const svgRoot = parent.closest("svg") || parent;
  ensureGradients(svgRoot);

  const g = el("g", {
    transform: `translate(${cx},${cy})`,
    class: "quarto-piece",
  });
  g.dataset.pieceId = String(piece.id);

  const footY = size * 0.22;
  // Grand ≈ 3× plus haut que petit pour bien différencier
  const bodyH = piece.tall ? size * 0.72 : size * 0.22;
  const pal = palette(piece.light);

  if (piece.round) {
    const rx = size * 0.3;
    const ryTop = size * 0.11;
    renderRoundPiece(g, piece, rx, ryTop, bodyH, footY, pal);
  } else {
    const hw = size * 0.28;
    const depth = size * 0.14;
    renderSquarePiece(g, piece, hw, depth, bodyH, footY, pal);
  }

  g.classList.add(piece.tall ? "piece-tall" : "piece-short");
  if (interactive) g.classList.add("piece-interactive");
  if (selected) g.classList.add("piece-selected");

  parent.appendChild(g);
  return g;
}

export function renderLegendPiece(parent, x, y, size, attrs) {
  renderPiece(parent, x, y, size, {
    id: -1,
    tall: attrs.tall ?? false,
    light: attrs.light ?? true,
    round: attrs.round ?? true,
    solid: attrs.solid ?? true,
  });
}

export function formatPieceLabel(piece) {
  return [
    piece.tall ? "grand" : "petit",
    piece.light ? "clair" : "foncé",
    piece.round ? "rond" : "carré",
    piece.solid ? "plein" : "creux",
  ].join(", ");
}
