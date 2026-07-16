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
        rightFace: "#8f6a3e",
        frontFace: "#b89560",
        topSolid: "#f0e0c0",
      }
    : {
        side: `url(#${GRAD_IDS.darkSide})`,
        top: `url(#${GRAD_IDS.darkTop})`,
        rim: "#3d2817",
        hole: "#120c08",
        holeInner: "#050403",
        leftFace: "#5a3820",
        rightFace: "#2e1a0c",
        frontFace: "#4a2e18",
        topSolid: "#8a6040",
      };
}

function renderRoundPiece(g, piece, rx, ryTop, bodyH, footY, pal) {
  const topY = footY - bodyH;

  g.appendChild(el("ellipse", {
    cx: 0, cy: footY + 3, rx: rx * 1.08, ry: ryTop * 0.9,
    fill: "rgba(0,0,0,0.4)",
  }));

  // Corps cylindre opaque (couleurs solides, pas de gradient SVG)
  g.appendChild(el("rect", {
    x: -rx, y: topY, width: rx * 2, height: bodyH,
    fill: pal.frontFace,
  }));
  // Ombre latérale pour le volume
  g.appendChild(el("rect", {
    x: rx * 0.35, y: topY, width: rx * 0.65, height: bodyH,
    fill: pal.rightFace,
    opacity: 0.55,
  }));
  g.appendChild(el("ellipse", {
    cx: 0, cy: footY, rx, ry: ryTop,
    fill: pal.frontFace,
  }));

  // Dessus opaque
  g.appendChild(el("ellipse", {
    cx: 0, cy: topY, rx, ry: ryTop,
    fill: pal.topSolid, stroke: pal.rim, "stroke-width": 1.2,
  }));

  if (piece.solid) {
    g.appendChild(el("ellipse", {
      cx: -rx * 0.22, cy: topY - ryTop * 0.12,
      rx: rx * 0.32, ry: ryTop * 0.22,
      fill: "rgba(255,255,255,0.18)",
    }));
  } else {
    // Creux = trou sur le dessus uniquement
    const holeRx = rx * 0.42;
    const holeRy = ryTop * 0.42;
    g.appendChild(el("ellipse", {
      cx: 0, cy: topY, rx: holeRx, ry: holeRy,
      fill: pal.hole,
    }));
    g.appendChild(el("ellipse", {
      cx: 0, cy: topY + holeRy * 0.22, rx: holeRx * 0.7, ry: holeRy * 0.42,
      fill: pal.holeInner,
    }));
    // Anneau du bord du trou
    g.appendChild(el("ellipse", {
      cx: 0, cy: topY, rx: holeRx, ry: holeRy,
      fill: "none", stroke: pal.rim, "stroke-width": 1,
    }));
  }
}

function renderSquarePiece(g, piece, hw, depth, bodyH, footY, pal) {
  const topY = footY - bodyH;
  // Perspective isométrique plus marquée → faces latérales bien visibles
  const skewX = depth * 0.65;
  const skewY = depth;

  const bl = [-hw, footY];
  const br = [hw, footY];
  const fl = [-hw + skewX, footY + skewY];
  const fr = [hw + skewX, footY + skewY];

  const tbl = [-hw, topY];
  const tbr = [hw, topY];
  const tfl = [-hw + skewX, topY + skewY];
  const tfr = [hw + skewX, topY + skewY];

  g.appendChild(el("ellipse", {
    cx: skewX / 2, cy: footY + skewY + 4, rx: hw * 1.2, ry: skewY * 0.85,
    fill: "rgba(0,0,0,0.4)",
  }));

  // 3 faces opaques (couleurs solides — pas de gradient SVG fragile)
  g.appendChild(el("polygon", {
    points: [...bl, ...fl, ...tfl, ...tbl].join(" "),
    fill: pal.leftFace,
    stroke: pal.rim,
    "stroke-width": 1,
  }));
  g.appendChild(el("polygon", {
    points: [...br, ...fr, ...tfr, ...tbr].join(" "),
    fill: pal.rightFace,
    stroke: pal.rim,
    "stroke-width": 1,
  }));
  g.appendChild(el("polygon", {
    points: [...fl, ...fr, ...tfr, ...tfl].join(" "),
    fill: pal.frontFace,
    stroke: pal.rim,
    "stroke-width": 1,
  }));

  // Dessus : toujours opaque ; trou = découpe evenodd si creux
  if (piece.solid) {
    g.appendChild(el("polygon", {
      points: [...tbl, ...tbr, ...tfr, ...tfl].join(" "),
      fill: pal.topSolid,
      stroke: pal.rim,
      "stroke-width": 1.2,
    }));
    g.appendChild(el("polygon", {
      points: [
        tbl[0] + hw * 0.18, tbl[1] + skewY * 0.22,
        tbr[0] - hw * 0.12, tbr[1] + skewY * 0.22,
        tbr[0] - hw * 0.02, tbr[1] + skewY * 0.48,
        tbl[0] + hw * 0.28, tbl[1] + skewY * 0.48,
      ].join(" "),
      fill: "rgba(255,255,255,0.14)",
    }));
  } else {
    const holeHw = hw * 0.38;
    const holeD = skewY * 0.38;
    const cy = topY + skewY * 0.28;
    const htl = [-holeHw, cy];
    const htr = [holeHw, cy];
    const hfl = [-holeHw + skewX * 0.38, cy + holeD];
    const hfr = [holeHw + skewX * 0.38, cy + holeD];

    const outer = `M ${tbl.join(" ")} L ${tbr.join(" ")} L ${tfr.join(" ")} L ${tfl.join(" ")} Z`;
    const inner = `M ${htl.join(" ")} L ${htr.join(" ")} L ${hfr.join(" ")} L ${hfl.join(" ")} Z`;
    g.appendChild(el("path", {
      d: `${outer} ${inner}`,
      fill: pal.topSolid,
      stroke: pal.rim,
      "stroke-width": 1.2,
      "fill-rule": "evenodd",
    }));
    // Fond du trou (noir) — la structure du bloc reste pleine en dessous
    g.appendChild(el("polygon", {
      points: [...htl, ...htr, ...hfr, ...hfl].join(" "),
      fill: pal.hole,
    }));
    g.appendChild(el("polygon", {
      points: [
        htl[0] * 0.55, htl[1] + holeD * 0.2,
        htr[0] * 0.55, htr[1] + holeD * 0.2,
        hfr[0] * 0.5, hfr[1] - holeD * 0.05,
        hfl[0] * 0.5, hfl[1] - holeD * 0.05,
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
    const hw = size * 0.27;
    const depth = size * 0.2; // plus d'épaisseur isométrique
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
