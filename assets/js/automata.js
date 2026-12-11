/* =========================================================
   Generador de diagramas SVG.
   Dos vistas: la cadena de estados de una producción y el
   autómata léxico del terminal elegido.
   ========================================================= */
(function () {
  "use strict";

  const CFA = (window.CFA = window.CFA || {});
  let uid = 0;

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function rhsOf(production) {
    if (!production) return [];
    if (Array.isArray(production)) return production;
    if (Array.isArray(production.rhs)) return production.rhs;
    if (typeof production.rhs === "string") return production.rhs.trim().split(/\s+/).filter(Boolean);
    return [];
  }

  function isTerminal(symbol) {
    return Boolean(CFA.TERMINALS && CFA.TERMINALS[symbol]);
  }

  function symbolText(symbol) {
    if (CFA.TERMINALS && CFA.TERMINALS[symbol]) return CFA.TERMINALS[symbol].lexeme;
    return symbol;
  }

  function terminalTitle(symbol) {
    const item = CFA.TERMINALS && CFA.TERMINALS[symbol];
    return item ? item.title : "no terminal";
  }

  function markerId(prefix) {
    uid += 1;
    return prefix + "-arrow-" + uid;
  }

  function arrowDefs(id, color) {
    return (
      '<defs><marker id="' +
      id +
      '" viewBox="0 0 7 7" refX="6.4" refY="3.5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M0,0 L7,3.5 L0,7 z" fill="' +
      color +
      '"></path></marker></defs>'
    );
  }

  function stateCircle(cx, cy, accept, label) {
    const ring = accept
      ? '<circle cx="' + cx + '" cy="' + cy + '" r="29" fill="none" stroke="var(--ink-soft)" stroke-width="1"></circle>'
      : "";
    return (
      '<g class="auto-state">' +
      ring +
      '<circle cx="' + cx + '" cy="' + cy + '" r="23" fill="var(--surface)" stroke="var(--ink-soft)" stroke-width="1.2"></circle>' +
      '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--ink)">' +
      esc(label) +
      "</text></g>"
    );
  }

  function startArrow(x1, y, x2) {
    const id = "auto-start-head";
    return (
      '<path d="M' + x1 + " " + y + " H" + x2 + '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' + id + ')"></path>' +
      '<circle cx="' + x1 + '" cy="' + y + '" r="2" fill="var(--ink-faint)"></circle>'
    );
  }

  /* ---------------- Producción ---------------- */
  function productionDiagram(ruleName, production) {
    const rhs = rhsOf(production);
    const n = rhs.length;
    const labels = rhs.map(symbolText);
    const widths = [];
    for (let i = 0; i < n; i += 1) {
      const current = labels[i] || "ε";
      const next = labels[i + 1] || "";
      widths.push(Math.max(76, Math.min(154, Math.max(current.length, next.length) * 7.1 + 36)));
    }
    const xs = [58];
    for (let i = 0; i < n; i += 1) xs.push(xs[i] + widths[i]);
    const contentWidth = xs[n] + 58;
    const width = Math.max(560, contentWidth);
    const height = 196;
    const y = 112;
    const marker = markerId("prod");
    const markerAccept = markerId("prod-accept");
    const recursive = ruleName && rhs.includes(ruleName);
    const startId = "auto-start-head";

    let parts = [];
    parts.push(
      '<svg viewBox="0 0 ' +
        width +
        " " +
        height +
        '" width="100%" role="img" aria-label="' +
        esc("Autómata de la producción " + (ruleName || "regla") + " con " + n + " transiciones") +
        '" style="min-width:' +
        Math.max(500, contentWidth) +
        'px;max-width:' +
        Math.max(760, contentWidth) +
        'px;height:auto;overflow:visible">'
    );
    parts.push(arrowDefs(marker, "var(--ink-faint)"));
    parts.push(arrowDefs(markerAccept, "var(--clay)"));
    parts.push(arrowDefs(startId, "var(--ink-faint)"));

    // arco de inicio
    parts.push(startArrow(15, y, xs[0] - 25));

    // estados
    for (let i = 0; i <= n; i += 1) {
      parts.push(stateCircle(xs[i], y, i === n, "Q" + i));
    }

    // transiciones
    for (let i = 0; i < n; i += 1) {
      const x1 = xs[i] + 24;
      const x2 = xs[i + 1] - 25;
      const mid = (x1 + x2) / 2;
      const label = labels[i] || "ε";
      const sub = isTerminal(rhs[i]) ? terminalTitle(rhs[i]) : "no terminal";
      parts.push(
        '<g class="auto-edge">' +
          '<path d="M' +
          x1 +
          " " +
          y +
          " L" +
          x2 +
          " " +
          y +
          '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
          marker +
          ')"></path>' +
          '<title>' +
          esc(label + " · " + sub) +
          "</title>" +
          '<text x="' +
          mid +
          '" y="' +
          (y - 15) +
          '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--ink-soft)">' +
          esc(label) +
          "</text>" +
          "</g>"
      );
    }

    if (recursive) {
      const from = xs[0];
      const to = xs[n];
      const top = 52;
      parts.push(
        '<g class="auto-recursion">' +
          '<path d="M' +
          from +
          " " +
          (y - 30) +
          " C " +
          from +
          " " +
          (top - 16) +
          ", " +
          to +
          " " +
          (top - 16) +
          ", " +
          to +
          " " +
          (y - 30) +
          '" fill="none" stroke="var(--clay)" stroke-width="1" stroke-dasharray="4 4" marker-end="url(#' +
          markerAccept +
          ')"></path>' +
          '<text x="' +
          (from + to) / 2 +
          '" y="' +
          (top - 16) +
          '" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".08em" fill="var(--clay)">RECURSIÓN · ' +
          esc(ruleName) +
          "</text></g>"
      );
    }

    parts.push(
      '<text x="' +
        xs[0] +
        '" y="' +
        (y + 48) +
        '" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".07em" fill="var(--ink-faint)">INICIO</text>'
    );
    parts.push(
      '<text x="' +
        xs[n] +
        '" y="' +
        (y + 48) +
        '" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".07em" fill="var(--ok)">ACEPTACIÓN</text>'
    );
    parts.push("</svg>");

    return {
      svg: parts.join(""),
      width,
      height,
      rhs,
      labels,
      states: Array.from({ length: n + 1 }, (_, i) => "Q" + i),
      transitions: labels.map((label, i) => ({
        from: "Q" + i,
        to: "Q" + (i + 1),
        label,
        symbol: rhs[i],
        kind: isTerminal(rhs[i]) ? "terminal" : "no terminal"
      })),
      recursive
    };
  }

  /* ---------------- Regla completa ---------------- */
  function compactState(cx, cy, accept, label) {
    const ring = accept
      ? '<circle cx="' + cx + '" cy="' + cy + '" r="26" fill="none" stroke="var(--ink-soft)" stroke-width="1"></circle>'
      : "";
    return (
      '<g class="auto-state">' +
      ring +
      '<circle cx="' + cx + '" cy="' + cy + '" r="20" fill="var(--surface)" stroke="var(--ink-soft)" stroke-width="1.1"></circle>' +
      '<text x="' + cx + '" y="' + (cy + 3.5) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--ink)">' +
      esc(label) +
      "</text></g>"
    );
  }

  function ruleOf(ruleName) {
    if (CFA.RULE_MAP && CFA.RULE_MAP[ruleName]) return CFA.RULE_MAP[ruleName];
    return (CFA.RULES || []).find((item) => item.name === ruleName) || null;
  }

  function ruleDiagram(ruleName) {
    const rule = ruleOf(ruleName);
    if (!rule) return { svg: "", width: 0, height: 0, lanes: [] };

    const laneHeight = 78;
    const top = 82;
    const firstX = 174;
    const busX = 112;
    const startX = 54;
    let counter = 0;

    const lanes = rule.productions.map((production, index) => {
      const rhs = rhsOf(production);
      const labels = rhs.map(symbolText);
      const widths = labels.map((label, i) => {
        const next = labels[i + 1] || "";
        return Math.max(74, Math.min(146, Math.max(label.length, next.length) * 6.4 + 34));
      });
      const xs = [firstX];
      for (let i = 0; i < widths.length; i += 1) xs.push(xs[i] + widths[i]);
      const y = top + index * laneHeight;
      const states = [];
      for (let i = 0; i <= rhs.length; i += 1) {
        counter += 1;
        states.push({ label: "Q" + counter, x: xs[i], y });
      }
      return { production, rhs, labels, xs, y, states };
    });

    const maxX = lanes.reduce((value, lane) => Math.max(value, lane.xs[lane.xs.length - 1]), firstX);
    const width = Math.max(720, maxX + 84);
    const height = Math.max(250, top + (lanes.length - 1) * laneHeight + 94);
    const startY = top + ((lanes.length - 1) * laneHeight) / 2;
    const marker = markerId("rule");
    const startId = "auto-start-head";

    const out = [];
    out.push(
      '<svg viewBox="0 0 ' +
        width +
        " " +
        height +
        '" width="100%" role="img" aria-label="' +
        esc("Esquema de " + rule.name + " con " + lanes.length + " alternativas") +
        '" style="min-width:' +
        Math.max(680, width) +
        "px;max-width:" +
        Math.max(900, width) +
        'px;height:auto;overflow:visible">'
    );
    out.push(arrowDefs(marker, "var(--ink-faint)"));
    out.push(arrowDefs(startId, "var(--ink-faint)"));
    out.push(
      '<text x="8" y="26" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".1em" fill="var(--ink-faint)">NFA · ' +
        esc(rule.name) +
        " · " +
        lanes.length +
        (lanes.length === 1 ? " ALTERNATIVA" : " ALTERNATIVAS") +
        "</text>"
    );

    // Tronco de inicio y distribución hacia cada alternativa.
    out.push(startArrow(4, startY, startX - 22));
    out.push(compactState(startX, startY, false, "Q0"));
    out.push(
      '<path d="M' +
        (startX + 21) +
        " " +
        startY +
        " H" +
        busX +
        '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1"></path>'
    );
    if (lanes.length > 1) {
      out.push(
        '<path d="M' +
          busX +
          " " +
          lanes[0].y +
          " V" +
          lanes[lanes.length - 1].y +
          '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1"></path>'
      );
    }

    lanes.forEach((lane, index) => {
      const branch = busX;
      out.push(
        '<g class="auto-branch"><title>' +
          esc("Alternativa " + (index + 1) + ": " + rhsOf(lane.production).join(" ")) +
          "</title>" +
          '<path d="M' +
          branch +
          " " +
          lane.y +
          " H" +
          (firstX - 20) +
          '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
          marker +
          ')"></path>' +
          '<text x="' +
          firstX +
          '" y="' +
          (lane.y - 31) +
          '" text-anchor="middle" font-family="Inter, sans-serif" font-size="8" letter-spacing=".08em" fill="var(--clay)">ALT ' +
          String(index + 1).padStart(2, "0") +
          "</text></g>"
      );

      lane.states.forEach((state, stateIndex) => {
        out.push(compactState(state.x, state.y, stateIndex === lane.states.length - 1, state.label));
      });

      for (let i = 0; i < lane.labels.length; i += 1) {
        const x1 = lane.xs[i] + 20;
        const x2 = lane.xs[i + 1] - 20;
        const mid = (x1 + x2) / 2;
        const label = lane.labels[i] || "ε";
        const sub = isTerminal(lane.rhs[i]) ? terminalTitle(lane.rhs[i]) : "expansión de " + lane.rhs[i];
        out.push(
          '<g class="auto-edge"><path d="M' +
            x1 +
            " " +
            lane.y +
            " L" +
            x2 +
            " " +
            lane.y +
            '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
            marker +
            ')"></path><title>' +
            esc(label + " · " + sub) +
            '</title><text x="' +
            mid +
            '" y="' +
            (lane.y - 11) +
            '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--ink-soft)">' +
            esc(label) +
            "</text></g>"
        );
      }

      if (lane.rhs.includes(rule.name)) {
        out.push(
          '<text x="' +
            (maxX + 36) +
            '" y="' +
            (lane.y + 4) +
            '" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="var(--clay)"><title>Alternativa recursiva</title>↺</text>'
        );
      }
    });

    out.push(
      '<text x="8" y="' +
        (height - 20) +
        '" font-family="Inter, sans-serif" font-size="9" fill="var(--ink-faint)">Cada lane es una alternativa, en el orden del catálogo. Q0 comparte el inicio; el doble círculo acepta.</text>'
    );
    out.push(
      '<text x="8" y="' +
        (height - 6) +
        '" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ink-faint)">↺ indica que la alternativa vuelve a referenciar la propia regla.</text>'
    );
    out.push("</svg>");

    return {
      svg: out.join(""),
      width,
      height,
      lanes: lanes.map((lane, index) => ({
        index,
        label: lane.production.label,
        rhs: lane.rhs,
        states: lane.states.map((state) => state.label),
        recursive: lane.rhs.includes(rule.name)
      }))
    };
  }

  /* ---------------- Mapa de las 21 reglas ---------------- */
  function completeDiagram(selectedRule) {
    const rules = CFA.RULES || [];
    const rowHeight = 62;
    const top = 92;
    const width = 960;
    const height = top + rules.length * rowHeight + 40;
    const marker = markerId("map");
    const startId = "auto-start-head";
    const out = [];

    out.push(
      '<svg viewBox="0 0 ' +
        width +
        " " +
        height +
        '" width="100%" role="img" aria-label="Mapa de las 21 reglas y sus 65 alternativas" style="min-width:860px;max-width:1060px;height:auto;overflow:visible">'
    );
    out.push(arrowDefs(marker, "var(--ink-faint)"));
    out.push(arrowDefs(startId, "var(--ink-faint)"));
    out.push(
      '<text x="10" y="24" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".1em" fill="var(--ink-faint)">MAPA COMPLETO · 21 REGLAS · 65 ALTERNATIVAS</text>' +
        '<text x="10" y="40" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ink-faint)">Cada línea de un ramillete es una alternativa. Pulsa una regla para abrir su esquema detallado.</text>' +
        '<text x="10" y="58" font-family="Inter, sans-serif" font-size="8" fill="var(--ink-faint)">S inicio · A aceptación · el número indica cuántas alternativas reúne la regla.</text>'
    );

    rules.forEach((rule, index) => {
      const y = top + index * rowHeight;
      const n = rule.productions.length;
      const selected = rule.name === selectedRule;
      const startX = 292;
      const acceptX = 842;
      const spread = n > 1 ? Math.min(6.2, 38 / (n - 1)) : 0;
      const lines = rule.productions
        .map((production, altIndex) => {
          const offset = (altIndex - (n - 1) / 2) * spread;
          return (
            '<path d="M' +
            (startX + 18) +
            " " +
            (y + offset) +
            " H" +
            (acceptX - 20) +
            '" fill="none" stroke="var(--sage)" stroke-width="1" opacity=".7"><title>' +
            esc("Alt " + (altIndex + 1) + ": " + rhsOf(production).join(" ")) +
            "</title></path>"
          );
        })
        .join("");

      out.push(
        '<a href="#/automata/' +
          rule.name +
          '" class="auto-rule-row" aria-label="' +
          esc("Abrir el esquema de " + rule.name) +
          '"><title>' +
          esc(rule.name + " · " + n + " alternativas") +
          "</title>" +
          '<rect class="auto-rule-row__bg" x="4" y="' +
          (y - 25) +
          '" width="' +
          (width - 8) +
          '" height="50" rx="4" fill="' +
          (selected ? "var(--sage-soft)" : "transparent") +
          '"></rect>' +
          '<text x="14" y="' +
          (y + 4) +
          '" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--ink)">' +
          String(index + 1).padStart(2, "0") +
          "  " +
          esc(rule.name) +
          "</text>" +
          '<text x="14" y="' +
          (y + 17) +
          '" font-family="Inter, sans-serif" font-size="8" fill="var(--ink-faint)">' +
          esc(rule.family + " · " + n + (n === 1 ? " alternativa" : " alternativas")) +
          "</text>" +
          compactState(startX, y, false, "S") +
          lines +
          compactState(acceptX, y, true, "A") +
          "</a>"
      );
    });

    out.push("</svg>");
    return {
      svg: out.join(""),
      width,
      height,
      rules: rules.length,
      alternatives: rules.reduce((total, rule) => total + rule.productions.length, 0)
    };
  }

  /* ---------------- Léxico ---------------- */
  function chainDiagram(word, title, note) {
    const chars = Array.from(word);
    const n = Math.max(1, chars.length);
    const spacing = 74;
    const xs = [58];
    for (let i = 0; i < n; i += 1) xs.push(xs[i] + spacing);
    const width = Math.max(430, xs[n] + 58);
    const height = 172;
    const y = 96;
    const marker = markerId("lex");
    const startId = "auto-start-head";
    let out = [];
    out.push(
      '<svg viewBox="0 0 ' +
        width +
        " " +
        height +
        '" width="100%" role="img" aria-label="' +
        esc("Autómata léxico de " + title) +
        '" style="min-width:' +
        Math.max(380, xs[n] + 40) +
        'px;max-width:' +
        Math.max(640, xs[n] + 40) +
        'px;height:auto;overflow:visible">'
    );
    out.push(arrowDefs(marker, "var(--ink-faint)"));
    out.push(arrowDefs(startId, "var(--ink-faint)"));
    out.push(startArrow(15, y, xs[0] - 25));
    for (let i = 0; i <= n; i += 1) out.push(stateCircle(xs[i], y, i === n, "Q" + i));
    for (let i = 0; i < n; i += 1) {
      const x1 = xs[i] + 24;
      const x2 = xs[i + 1] - 25;
      const label = chars[i] || "ε";
      out.push(
        '<g class="auto-edge"><path d="M' +
          x1 +
          " " +
          y +
          " L" +
          x2 +
          " " +
          y +
          '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
          marker +
          ')"></path>' +
          '<text x="' +
          (x1 + x2) / 2 +
          '" y="' +
          (y - 14) +
          '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="var(--ink-soft)">' +
          esc(label) +
          "</text></g>"
      );
    }
    out.push(
      '<text x="' +
        xs[0] +
        '" y="' +
        (y + 48) +
        '" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".07em" fill="var(--ink-faint)">INICIO</text>'
    );
    out.push(
      '<text x="' +
        xs[n] +
        '" y="' +
        (y + 48) +
        '" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".07em" fill="var(--ok)">ACEPTACIÓN</text>'
    );
    out.push(
      '<text x="' +
        width / 2 +
        '" y="' +
        (height - 14) +
        '" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="var(--ink-faint)">' +
        esc(note || "") +
        "</text>"
    );
    out.push("</svg>");
    return { svg: out.join(""), width, height, chars, note: note || "" };
  }

  function numericDiagram() {
    const width = 760;
    const height = 320;
    const marker = markerId("num");
    const startId = "auto-start-head";
    const nodes = [
      ["Q0", 58, 176, false],
      ["Q1", 200, 176, true],
      ["Q2", 350, 82, true],
      ["Q3", 492, 82, true],
      ["Q4", 350, 252, false],
      ["Q5", 492, 252, true]
    ];
    let out = [];
    out.push(
      '<svg viewBox="0 0 ' +
        width +
        " " +
        height +
        '" width="100%" role="img" aria-label="Autómata léxico de números" style="min-width:660px;max-width:860px;height:auto;overflow:visible">'
    );
    out.push(arrowDefs(marker, "var(--ink-faint)"));
    out.push(arrowDefs(startId, "var(--ink-faint)"));
    out.push(startArrow(14, 176, 33));
    for (const node of nodes) out.push(stateCircle(node[1], node[2], node[3], node[0]));

    const edges = [
      { d: "M 81 176 L 172 176", label: "dígito", x: 127, y: 160 },
      { d: "M 194 152 C 168 108 232 108 206 152", label: "dígito", x: 200, y: 102 },
      { d: "M 218 161 L 326 103", label: ".", x: 270, y: 126 },
      { d: "M 373 82 L 466 82", label: "dígito", x: 420, y: 68 },
      { d: "M 489 58 C 456 18 552 18 519 58", label: "dígito", x: 504, y: 16 },
      { d: "M 217 190 L 327 233", label: "e / E", x: 268, y: 223 },
      { d: "M 373 252 L 466 252", label: "+ / -", x: 420, y: 238 },
      { d: "M 383 235 C 430 188 560 188 602 236", label: "dígito", x: 492, y: 190 },
      { d: "M 516 252 L 600 252", label: "dígito", x: 559, y: 238 },
      { d: "M 488 276 C 452 306 536 306 500 278", label: "dígito", x: 494, y: 314 }
    ];
    for (const edge of edges) {
      out.push(
        '<g class="auto-edge"><path d="' +
          edge.d +
          '" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
          marker +
          ')"></path>' +
          '<text x="' +
          edge.x +
          '" y="' +
          edge.y +
          '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--ink-soft)">' +
          esc(edge.label) +
          "</text></g>"
      );
    }
    out.push(
      '<text x="380" y="28" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" letter-spacing=".07em" fill="var(--ink-faint)">ENTERO O DECIMAL · EXPONENTE OPCIONAL · SUFIJOS L / f / d</text>'
    );
    out.push(
      '<text x="58" y="218" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ink-faint)">INICIO</text>'
    );
    out.push(
      '<text x="200" y="218" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ok)">ACEPTA</text>'
    );
    out.push(
      '<text x="350" y="50" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ok)">ACEPTA 1.</text>'
    );
    out.push(
      '<text x="492" y="50" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ok)">ACEPTA</text>'
    );
    out.push(
      '<text x="492" y="288" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ok)">ACEPTA</text>'
    );
    out.push("</svg>");
    return {
      svg: out.join(""),
      width,
      height,
      note: "El lexer clasifica como LONG si lleva sufijo L; el resto, incluidos decimales y exponentes, como DOUBLE."
    };
  }

  function identifierDiagram() {
    const width = 470;
    const height = 190;
    const marker = markerId("id");
    const startId = "auto-start-head";
    let out = [];
    out.push(
      '<svg viewBox="0 0 470 190" width="100%" role="img" aria-label="Autómata léxico de identificador" style="min-width:400px;max-width:520px;height:auto;overflow:visible">'
    );
    out.push(arrowDefs(marker, "var(--ink-faint)"));
    out.push(arrowDefs(startId, "var(--ink-faint)"));
    out.push(startArrow(14, 108, 73));
    out.push(stateCircle(100, 108, false, "Q0"));
    out.push(stateCircle(270, 108, true, "Q1"));
    out.push(
      '<path d="M 124 108 L 240 108" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
        marker +
        ')"></path>'
    );
    out.push(
      '<text x="181" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--ink-soft)">[A-Za-z_$]</text>'
    );
    out.push(
      '<path d="M 262 84 C 230 34 310 34 280 84" fill="none" stroke="var(--ink-faint)" stroke-width="1.1" marker-end="url(#' +
        marker +
        ')"></path>'
    );
    out.push(
      '<text x="271" y="28" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--ink-soft)">[A-Za-z0-9_$]</text>'
    );
    out.push(
      '<text x="100" y="148" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ink-faint)">INICIO</text>'
    );
    out.push(
      '<text x="270" y="148" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="var(--ok)">ACEPTACIÓN</text>'
    );
    out.push(
      '<text x="235" y="180" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="var(--ink-faint)">Tras reconocerlo, el lexer comprueba si coincide con una palabra reservada.</text>'
    );
    out.push("</svg>");
    return {
      svg: out.join(""),
      width,
      height,
      note: "A diferencia del compilador original, el cuaderno acepta identificadores Java estándar."
    };
  }

  const KEYWORDS = ["long", "double", "if", "else", "while", "break", "continue", "read", "write"];

  function lexicalDiagram(kind) {
    if (kind === "NUMERO_LONG" || kind === "NUMERO_DOUBLE") {
      return { ...numericDiagram(), kind, category: "Número" };
    }
    if (kind === "IDENTIFICADOR") {
      return { ...identifierDiagram(), kind, category: "Identificador" };
    }
    const term = CFA.TERMINALS && CFA.TERMINALS[kind];
    const lexeme = term ? term.lexeme : kind;
    const isKeyword = KEYWORDS.includes(lexeme);
    const note = isKeyword
      ? "Cadena exacta de la palabra reservada; debe terminar antes de una letra, dígito, _ o $."
      : "Cadena exacta del terminal. El lexer prueba primero los operadores de dos caracteres.";
    const result = chainDiagram(lexeme, term ? term.title : kind, note);
    return {
      ...result,
      kind,
      category: isKeyword ? "Palabra reservada" : "Símbolo"
    };
  }

  CFA.Automata = {
    productionDiagram,
    ruleDiagram,
    completeDiagram,
    lexicalDiagram,
    symbolText,
    rhsOf,
    categories: ["Número", "Identificador", "Palabra reservada", "Símbolo"]
  };
})();
