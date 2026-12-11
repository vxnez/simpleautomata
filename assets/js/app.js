/* =========================================================
   Cuaderno de sintaxis · capa de vistas e interacción.
   Router por hash, temas, entrenadores, autómatas y catálogo.
   ========================================================= */
(function () {
  "use strict";

  const CFA = window.CFA;
  const app = document.getElementById("contenido");
  const themeButton = document.getElementById("theme-toggle");
  const RULES = CFA.RULES;
  const RULE_MAP = CFA.RULE_MAP;
  const TERMINALS = CFA.TERMINALS;
  const STORE_KEY = "cfa-theme";

  const ICONS = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"></path></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"></path></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 6.8"></path></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5M12 8h.01"></path></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"></path><circle cx="12" cy="12" r="2.6"></circle></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 11a8 8 0 1 0-1.6 5.6M20 4v7h-7"></path></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"></path></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"></path></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"></path><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"></path></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="5" cy="6" r="2"></circle><circle cx="19" cy="18" r="2"></circle><path d="M7 6h5a3 3 0 0 1 3 3v5a3 3 0 0 0 3 3"></path></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 5 5"></path></svg>'
  };

  const state = {
    route: "inicio",
    java: {
      rule: "INSTRUCCION",
      deck: "rule",
      order: "seq",
      caseIndex: 0,
      source: "",
      feedback: null,
      revealed: false,
      attempts: 0,
      correct: 0
    },
    syntax: {
      mode: "write",
      deck: "curated",
      ruleIndex: 0,
      caseIndex: 0,
      order: "seq",
      answer: "",
      feedback: null,
      hint: false,
      revealed: false,
      picked: null,
      attempts: 0,
      correct: 0
    },
    automata: {
      rule: "SIBUCLE",
      prodIndex: 0,
      tab: "production",
      overviewScope: "rule",
      terminal: "IDENTIFICADOR"
    },
    catalog: {
      query: "",
      family: "Todas",
      focus: null,
      expandAll: false
    }
  };

  let ALL_JAVA_CASES = null;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function icon(name) {
    return ICONS[name] || "";
  }

  function clamp(number, min, max) {
    return Math.max(min, Math.min(max, number));
  }

  function pct(value, total) {
    return total ? Math.round((value / total) * 100) : 0;
  }

  function noun(count, singular, plural) {
    return count === 1 ? singular : plural;
  }

  function syntaxBlockCount(value) {
    return String(value || "")
      .replace(/\r\n?/g, "\n")
      .split(/[|\n]/)
      .filter((line) => line.trim()).length;
  }

  function highlightCode(code, focus) {
    const source = String(code || "");
    if (!focus) return esc(source);
    const index = source.indexOf(focus);
    if (index === -1) return esc(source);
    return (
      esc(source.slice(0, index)) +
      '<mark class="code-focus">' +
      esc(focus) +
      "</mark>" +
      esc(source.slice(index + focus.length))
    );
  }

  function codeBlock(code, focus, options) {
    const opts = options || {};
    return (
      '<div class="code-card' +
      (opts.compact ? " code-card--compact" : "") +
      '">' +
      (opts.head ? '<div class="code-card__head"><span>' + esc(opts.head) + "</span><span>" + esc(opts.meta || "java") + "</span></div>" : "") +
      "<pre><code>" +
      highlightCode(code, focus) +
      "</code></pre></div>"
    );
  }

  function badge(text, kind) {
    return '<span class="badge badge--' + (kind || "sage") + '">' + esc(text) + "</span>";
  }

  function rhsInline(production) {
    const rhs = Array.isArray(production.rhs) ? production.rhs : String(production.rhs || "").split(/\s+/);
    return rhs
      .filter(Boolean)
      .map((symbol) =>
        TERMINALS[symbol]
          ? "<span>" + esc(TERMINALS[symbol].lexeme) + "</span>"
          : '<span class="nt">' + esc(symbol) + "</span>"
      )
      .join(" ");
  }

  function rhsPlain(production) {
    const rhs = Array.isArray(production.rhs) ? production.rhs : String(production.rhs || "").split(/\s+/);
    return rhs.filter(Boolean).join(" ");
  }

  function ruleById(name) {
    return RULE_MAP[String(name || "").toUpperCase()] || RULES[0];
  }

  function getAllJavaCases() {
    if (ALL_JAVA_CASES) return ALL_JAVA_CASES;
    ALL_JAVA_CASES = [];
    RULES.forEach((rule) => {
      rule.productions.forEach((production) => {
        ALL_JAVA_CASES.push({
          ...production.quizCase,
          rule: rule.name,
          ruleTitle: rule.title,
          family: rule.family,
          familyClass: rule.familyClass,
          productionIndex: production.index,
          targetRhs: production.rhs,
          targetLabel: production.label,
          targetDetail: production.detail,
          java: production.java,
          focus: production.focus || ""
        });
      });
    });
    return ALL_JAVA_CASES;
  }

  function javaDeck() {
    const all = getAllJavaCases();
    return state.java.deck === "all" ? all : all.filter((item) => item.rule === state.java.rule);
  }

  function currentJavaCase() {
    const deck = javaDeck();
    state.java.caseIndex = clamp(state.java.caseIndex, 0, Math.max(0, deck.length - 1));
    return deck[state.java.caseIndex] || allJavaCasesFallback();
  }

  function allJavaCasesFallback() {
    return {
      rule: state.java.rule,
      ruleTitle: ruleById(state.java.rule).title,
      label: "Producción",
      targetRhs: ["INSTRUCCION"],
      targetLabel: "Producción",
      java: "",
      focus: "",
      productionIndex: 1
    };
  }

  function javaProgress() {
    const deck = javaDeck();
    return {
      current: deck.length ? state.java.caseIndex + 1 : 0,
      total: deck.length
    };
  }

  function pageHead(kicker, title, lede, aside) {
    return (
      '<header class="page-head">' +
      '<div class="page-head__copy">' +
      '<a class="back-link" href="#/inicio">' +
      icon("back") +
      " Volver al índice</a>" +
      '<p class="eyebrow mt-2">' +
      esc(kicker) +
      "</p><h1>" +
      title +
      "</h1><p>" +
      lede +
      "</p></div>" +
      (aside ? '<div class="page-head__aside">' + aside + "</div>" : "") +
      "</header>"
    );
  }

  function render() {
    const route = routeInfo();
    const routeChanged = state.route !== route.name;
    state.route = route.name;
    enterRoute(route);

    let html = "";
    if (route.name === "inicio") html = viewDashboard();
    else if (route.name === "java") html = viewJava();
    else if (route.name === "sintaxis") html = viewSyntax();
    else if (route.name === "automata") html = viewAutomata();
    else if (route.name === "catalogo") html = viewCatalog();
    else html = viewNotFound();

    app.innerHTML = html;
    updateNav(route.name);
    if (route.name === "catalogo") applyCatalogFilter();
    if (routeChanged) {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }

  function routeInfo() {
    const raw = (location.hash || "#/inicio").replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    const valid = ["inicio", "java", "sintaxis", "automata", "catalogo"];
    const name = valid.includes(parts[0] || "") ? parts[0] || "inicio" : "inicio";
    return { name, param: parts[1] ? decodeURIComponent(parts[1]) : "" };
  }

  function enterRoute(route) {
    if (!route.param) return;
    const name = route.param.toUpperCase();
    if (!RULE_MAP[name]) return;
    if (route.name === "java") {
      if (state.java.rule !== name) {
        state.java.rule = name;
        state.java.deck = "rule";
        state.java.caseIndex = 0;
        state.java.source = "";
        state.java.feedback = null;
        state.java.revealed = false;
        state.java.attempts = 0;
        state.java.correct = 0;
      }
    } else if (route.name === "automata") {
      if (state.automata.rule !== name) {
        state.automata.rule = name;
        state.automata.prodIndex = 0;
      }
    } else if (route.name === "sintaxis") {
      const index = RULES.findIndex((rule) => rule.name === name);
      if (index !== -1) {
        state.syntax.ruleIndex = index;
        state.syntax.answer = "";
        state.syntax.feedback = null;
      }
    } else if (route.name === "catalogo") {
      if (state.catalog.focus !== name) {
        state.catalog.focus = name;
        state.catalog.query = "";
        state.catalog.family = "Todas";
      }
    }
  }

  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function updateNav(name) {
    document.querySelectorAll("[data-nav]").forEach((link) => {
      if (link.getAttribute("data-nav") === name) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  /* =========================================================
     Dashboard
     ========================================================= */
  function viewDashboard() {
    const moduleRows = [
      {
        no: "01",
        href: "#/java",
        title: "Sintaxis → Código Java",
        text: "Traduce una producción de la gramática a Java. El validador reconoce la producción exacta, las equivalencias y los errores de contexto.",
        meta: ["21 reglas", "65 casos", "validación flexible"]
      },
      {
        no: "02",
        href: "#/sintaxis",
        title: "Código → Sintaxis",
        text: "Lee un fragmento Java, identifica la regla que lo reconoce o escribe todas sus alternativas. El comparador tolera alias, literales y orden distinto.",
        meta: ["escritura de producciones", "identificación", "diff por alternativa"]
      },
      {
        no: "03",
        href: "#/automata",
        title: "Visualizador de autómatas",
        text: "Explora cada regla, recorre sus alternativas Q0… y reúne todas las producciones en un esquema completo. Incluye el autómata léxico de los 37 terminales.",
        meta: ["21 reglas", "65 alternativas", "3 vistas"]
      },
      {
        no: "04",
        href: "#/catalogo",
        title: "Catálogo y guía de estudio",
        text: "Las 21 reglas, sus 65 alternativas y los 6 casos de SIBUCLE reunidos en fichas con ejemplos, notas y errores comunes.",
        meta: ["índice alfabético", "filtros", "auditoría"]
      }
    ];

    const moduleHtml = moduleRows
      .map(
        (module) =>
          '<li class="module-list__item"><a class="module-card" href="' +
          module.href +
          '"><span class="module-card__num">' +
          module.no +
          '</span><div class="module-card__body"><h3>' +
          esc(module.title) +
          "</h3><p>" +
          esc(module.text) +
          '</p></div><div class="module-card__meta">' +
          module.meta.map((item) => "<span>" + esc(item) + "</span>").join("") +
          '</div><span class="module-card__arrow">' +
          icon("arrow") +
          "</span></a></li>"
      )
      .join("");

    const ruleIndex = RULES.map(
      (rule, index) =>
        '<li><a href="#/catalogo/' +
        rule.name +
        '"><span class="index-list__no">' +
        String(index + 1).padStart(2, "0") +
        '</span><span class="index-list__name">' +
        esc(rule.name) +
        '</span><span class="index-list__count">' +
        rule.productions.length +
        " alt.</span></a></li>"
    ).join("");

    const terminals = Object.keys(TERMINALS)
      .map((name) => '<span class="terminal-chip" title="' + esc(name) + '">' + esc(TERMINALS[name].lexeme) + "</span>")
      .join("");

    return (
      '<section class="view">' +
      '<div class="hero">' +
      '<div><p class="hero__kicker">Autómatas, Lenguajes y Autómatas II · Material de estudio</p>' +
      "<h1>La gramática,<br><em>hecha cuaderno.</em></h1>" +
      '<p class="hero__lede">Tres entrenadores y un catálogo para leer la sintaxis del compilador desde los dos sentidos: de la producción al código Java y del código a la producción. Con el autómata de cada alternativa a la vista.</p>' +
      '<p class="hero__note">Los archivos Java originales no se modifican. El cuaderno conserva la gramática de <code class="code-inline">sintaxis.txt</code> y añade solo las reglas de apoyo que el propio archivo usa sin declarar.</p></div>' +
      '<aside class="hero__folio" aria-label="Ficha de la gramática">' +
      '<div class="hero__folio-head"><span>FICHA · GRAMÁTICA</span><span>edición de estudio</span></div>' +
      '<div class="folio-stats">' +
      '<div class="folio-stat"><b>21</b><span>reglas</span></div>' +
      '<div class="folio-stat"><b>65</b><span>producciones</span></div>' +
      '<div class="folio-stat"><b>37</b><span>terminales</span></div>' +
      '<div class="folio-stat"><b>06</b><span>casos SIBUCLE</span></div>' +
      "</div>" +
      '<div class="hero__folio-foot"><span><i class="status-dot"></i>archivos intactos</span><span>No. 01</span></div>' +
      "</aside></div>" +
      '<section class="dashboard-section" aria-labelledby="modulos"><div class="dashboard-section__head"><h2 id="modulos">Módulos</h2><p>Elige un recorrido. Todo el progreso vive en esta sesión.</p></div><ol class="module-list">' +
      moduleHtml +
      "</ol></section>" +
      '<div class="dashboard-grid"><section aria-labelledby="indice-reglas"><div class="dashboard-section__head"><h2 id="indice-reglas">Las 21 reglas</h2><p>Índice del cuaderno</p></div><ol class="index-list">' +
      ruleIndex +
      "</ol></section>" +
      '<aside><div class="legend-box"><h3>Terminales</h3><p>Los 37 símbolos que reconoce el lexer.</p><div class="terminal-cloud">' +
      terminals +
      '</div><p class="legend-box__note">Las palabras reservadas se muestran por su lexema. Los no terminales aparecen en las producciones con tinta de acento.</p></div>' +
      '<div class="audit-note"><strong>Nota de auditoría.</strong> La gramática original usa <code class="code-inline">ORACION</code>, <code class="code-inline">SECUENCIA</code> y <code class="code-inline">BLOQUEBUCLE</code> sin un caso base explícito. El motor documenta la interpretación y no altera las 65 producciones del catálogo.</div></aside></div>' +
      "</section>"
    );
  }

  /* =========================================================
     Módulo 1 · Sintaxis → Java
     ========================================================= */
  function viewJava() {
    const target = currentJavaCase();
    const deck = javaDeck();
    const rule = ruleById(target.rule);
    const progress = javaProgress();
    const source = state.java.source;
    const examples = rule.productions;
    const lesson = rule.summary;

    const productions = rule.productions
      .map(
        (production) =>
          '<div class="rule-mini__production"><strong>' +
          esc(rule.name) +
          " ::=</strong> " +
          rhsInline(production) +
          "</div>"
      )
      .join("");

    const exampleOptions =
      '<option value="">Elegir un ejemplo…</option>' +
      examples
        .map(
          (production) =>
            '<option value="' +
            esc(production.id) +
            '">' +
            esc(production.label + " · " + production.java.replace(/\s+/g, " ").slice(0, 42)) +
            "</option>"
        )
        .join("");

    return (
      '<section class="view">' +
      pageHead(
        "Módulo 01 · entrenador directo",
        "De la <em>sintaxis</em> al código.",
        "Escribe una forma Java que realice la producción solicitada. No hay una única respuesta: el validador acepta la regla, sus equivalencias Java y marca con precisión la producción reconocida.",
        badge("21 reglas · 65 casos", "sage")
      ) +
      '<div class="trainer"><aside class="trainer__aside">' +
      '<div class="panel progress-block"><div class="progress-block__top"><span class="progress-block__label">Recorrido</span><span class="progress-block__value">' +
      progress.current +
      " / " +
      progress.total +
      '</span></div><div class="progress" role="progressbar" aria-valuenow="' +
      pct(progress.current, progress.total) +
      '" aria-valuemin="0" aria-valuemax="100"><span style="width:' +
      pct(progress.current, progress.total) +
      '%"></span></div><div class="progress-block__foot"><span><b>' +
      state.java.correct +
      "</b> " + noun(state.java.correct, "acierto", "aciertos") + "</span><span><b>" +
      state.java.attempts +
      "</b> " + noun(state.java.attempts, "intento", "intentos") + "</span></div></div>" +
      '<div class="panel rule-mini"><div class="rule-mini__top"><h2>' +
      esc(rule.name) +
      "</h2>" +
      badge(rule.family, CFA.ruleClass(rule.family)) +
      '</div><p>' +
      esc(lesson) +
      '</p><div class="rule-mini__count">Producción solicitada · ' +
      esc(target.targetLabel) +
      '</div><div class="rule-mini__productions">' +
      productions +
      "</div></div>" +
      '<div class="panel aside-controls"><div class="field"><label for="java-rule">Regla</label><select class="select" id="java-rule" data-field="java-rule">' +
      RULES.map(
        (item) => '<option value="' + item.name + '"' + (item.name === state.java.rule ? " selected" : "") + ">" + item.name + " · " + esc(item.title) + "</option>"
      ).join("") +
      '</select></div><div class="field"><label for="java-deck">Baraja</label><select class="select" id="java-deck" data-field="java-deck"><option value="rule"' +
      (state.java.deck === "rule" ? " selected" : "") +
      ">Solo esta regla</option><option value=\"all\"" +
      (state.java.deck === "all" ? " selected" : "") +
      ">Todos los casos (65)</option></select></div><div class=\"field\"><label for=\"java-order\">Orden</label><select class=\"select\" id=\"java-order\" data-field=\"java-order\"><option value=\"seq\"" +
      (state.java.order === "seq" ? " selected" : "") +
      ">Secuencial</option><option value=\"random\"" +
      (state.java.order === "random" ? " selected" : "") +
      ">Aleatorio</option></select></div></div>" +
      "</aside><div class=\"trainer__main\">" +
      '<div class="panel panel--flat"><div class="panel__head"><div><h2>Producción solicitada</h2><p>' +
      esc(target.rule + " ::= " + target.targetRhs.join(" ")) +
      '</p></div>' +
      badge("objetivo: " + target.targetLabel, "ochre") +
      '</div><div class="panel__body"><p class="small muted">' +
      esc(lesson) +
      "</p></div></div>" +
      '<div class="panel editor-panel"><div class="editor-head"><div class="editor-head__title">' +
      icon("code") +
      "<span>java · " +
      esc(rule.name) +
      '</span></div><div class="editor-head__tools"><button class="btn btn--ghost btn--small" type="button" data-action="clear-java">Limpiar</button><button class="btn btn--ghost btn--small" type="button" data-action="reveal-java">' +
      (state.java.revealed ? "Ocultar solución" : "Ver solución") +
      "</button></div></div>" +
      '<div class="editor-wrap"><div class="line-numbers" id="java-lines" aria-hidden="true">' +
      lineNumbers(source, 8) +
      '</div><textarea class="code-editor" id="java-source" data-role="java-source" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Código Java para la producción solicitada" placeholder="Escribe aquí la forma Java…">' +
      esc(source) +
      '</textarea></div><div class="editor-foot"><span class="editor-foot__hint">Ctrl / Cmd + Enter para validar</span><div class="editor-actions"><button class="btn btn--quiet" type="button" data-action="next-java">Siguiente</button><button class="btn btn--primary" type="button" data-action="validate-java">' +
      icon("check") +
      " Validar</button></div></div>" +
      '<div class="example-bar"><span class="example-bar__label">Ejemplos</span><select class="select" data-field="java-example" aria-label="Cargar un ejemplo de la regla"><option value="">Elegir un ejemplo…</option>' +
      exampleOptions.replace('<option value="">Elegir un ejemplo…</option>', "") +
      "</select><span class=\"tiny muted\">Cargar un ejemplo reemplaza el editor.</span></div></div>" +
      (state.java.revealed ? '<div class="reveal-box"><div class="reveal-box__head"><h3>Forma de referencia</h3><span class="tiny muted">' + esc(target.rule + " · " + target.targetLabel) + '</span></div><pre class="reveal-pre">' + highlightCode(target.java, target.focus) + "</pre><p class=\"tiny muted\">No es la única solución válida; sirve para comparar la forma solicitada.</p></div>" : "") +
      (state.java.feedback ? javaFeedbackHtml(state.java.feedback) : '<div class="feedback"><span class="feedback__icon">' + icon("info") + '</span><div class="feedback__body"><h3>Listo para validar</h3><p>La validación distingue entre la gramática estricta y las equivalencias Java. Si la forma pertenece a otra producción, también lo dirá.</p></div></div>') +
      "</div></div></section>"
    );
  }

  function lineNumbers(source, minimum) {
    const count = Math.max(minimum || 1, String(source || "").split("\n").length);
    return Array.from({ length: count }, (_, index) => index + 1).join("<br>");
  }

  function javaFeedbackHtml(feedback) {
    const result = feedback.result;
    const kind = feedback.correct ? "is-valid" : result.ok ? "is-note" : "is-invalid";
    const title = feedback.correct
      ? "La forma cumple la producción solicitada."
      : result.ok
        ? "La forma es válida, pero pertenece a otra producción."
        : "La forma no cumple la gramática de la regla.";
    const details = [];
    if (result.matched) {
      if (result.matched.rhs) details.push(["Producción", result.matched.rhs]);
      if (result.matched.context) details.push(["Contexto", result.matched.context]);
      if (result.matched.note) details.push(["Nota", result.matched.note]);
    }
    if (result.diagnostics && result.diagnostics.production) {
      details.push(["Producción más cercana", result.diagnostics.production.rhs]);
      if (result.diagnostics.found) {
        details.push(["Token", "“" + result.diagnostics.found.raw + "” · línea " + result.diagnostics.found.line + ", columna " + result.diagnostics.found.col]);
      }
    }
    if (result.status === "extension" && result.notes && result.notes.length) {
      details.push(["Equivalencia", result.notes.join(" ")]);
    }
    const tips = result.suggestion ? '<p class="feedback__tip">' + esc(result.suggestion) + "</p>" : "";
    return (
      '<div class="feedback ' +
      kind +
      '"><span class="feedback__icon">' +
      icon(feedback.correct || result.ok ? "check" : "cross") +
      '</span><div class="feedback__body"><h3>' +
      esc(title) +
      "</h3><p>" +
      esc(result.message || "") +
      "</p>" +
      (details.length
        ? '<dl class="feedback__details">' +
          details.map((item) => "<div><dt>" + esc(item[0]) + "</dt><dd>" + esc(item[1]) + "</dd></div>").join("") +
          "</dl>"
        : "") +
      tips +
      "</div></div>"
    );
  }

  function validateJava() {
    const textarea = document.getElementById("java-source");
    if (!textarea) return;
    const source = textarea.value;
    const target = currentJavaCase();
    state.java.source = source;
    state.java.attempts += 1;
    const result = CFA.validateForRule(target.rule, source, target.productionIndex);
    const matchedIndex = result.matched && Number(result.matched.alternative);
    const exact = result.ok && (!matchedIndex || matchedIndex === target.productionIndex);
    const correct = Boolean(result.ok && exact);
    if (correct) state.java.correct += 1;
    state.java.feedback = { result, correct, target };
    render();
  }

  function nextJava() {
    const deck = javaDeck();
    if (!deck.length) return;
    if (state.java.order === "random" && deck.length > 1) {
      let next = state.java.caseIndex;
      while (next === state.java.caseIndex) next = Math.floor(Math.random() * deck.length);
      state.java.caseIndex = next;
    } else {
      state.java.caseIndex = (state.java.caseIndex + 1) % deck.length;
    }
    state.java.source = "";
    state.java.feedback = null;
    state.java.revealed = false;
    render();
  }

  function loadJavaExample(exampleId) {
    if (!exampleId) return;
    const target = currentJavaCase();
    const rule = ruleById(target.rule);
    const production = rule.productions.find((item) => item.id === exampleId);
    if (!production) return;
    state.java.source = production.java;
    state.java.feedback = null;
    state.java.revealed = false;
    render();
  }

  function practiceFromCatalog(ruleName, productionId) {
    const rule = ruleById(ruleName);
    const index = rule.productions.findIndex((production) => production.id === productionId);
    state.java.rule = rule.name;
    state.java.deck = "rule";
    state.java.caseIndex = index === -1 ? 0 : index;
    state.java.source = "";
    state.java.feedback = null;
    state.java.revealed = false;
    state.java.attempts = 0;
    state.java.correct = 0;
    navigate("#/java");
  }

  /* =========================================================
     Módulo 2 · Código → sintaxis
     ========================================================= */
  function identifyDeck() {
    if (state.syntax.deck === "all") return getAllJavaCases();
    return CFA.IDENTIFY_CASES;
  }

  function currentIdentifyCase() {
    const deck = identifyDeck();
    state.syntax.caseIndex = clamp(state.syntax.caseIndex, 0, Math.max(0, deck.length - 1));
    return deck[state.syntax.caseIndex] || CFA.IDENTIFY_CASES[0];
  }

  function currentWriteRule() {
    return RULES[clamp(state.syntax.ruleIndex, 0, RULES.length - 1)];
  }

  function viewSyntax() {
    const isWrite = state.syntax.mode === "write";
    const rule = isWrite ? currentWriteRule() : null;
    const identifyCase = isWrite ? null : currentIdentifyCase();
    const deck = isWrite ? RULES : identifyDeck();
    const progress = isWrite
      ? { current: state.syntax.ruleIndex + 1, total: RULES.length }
      : { current: state.syntax.caseIndex + 1, total: deck.length };

    const asideDetails = isWrite
      ? '<div class="panel rule-mini"><div class="rule-mini__top"><h2>' +
        esc(rule.name) +
        "</h2>" +
        badge(rule.family, CFA.ruleClass(rule.family)) +
        '</div><p>' +
        esc(rule.summary) +
        '</p><div class="rule-mini__count">' +
        rule.productions.length +
        " alternativas por escribir</div><div class=\"rule-mini__productions\">" +
        rule.productions
          .map(
            (production) =>
              '<div class="rule-mini__production"><strong>' +
              esc(rule.name) +
              " ::=</strong> " +
              rhsInline(production) +
              "</div>"
          )
          .join("") +
        "</div></div>"
      : '<div class="panel rule-mini"><div class="rule-mini__top"><h2>Caso ' +
        String(progress.current).padStart(2, "0") +
        "</h2>" +
        badge("identificar", "slate") +
        '</div><p>' +
        esc(identifyCase.note || identifyCase.detail || "Lee el fragmento y elige la regla que lo reconoce.") +
        '</p><div class="rule-mini__count">La forma más específica suele ser la respuesta esperada.</div></div>';

    const controls = isWrite
      ? '<div class="panel aside-controls"><div class="field"><label for="syntax-rule">Regla</label><select class="select" id="syntax-rule" data-field="syntax-rule">' +
        RULES.map(
          (item, index) =>
            '<option value="' + item.name + '"' + (index === state.syntax.ruleIndex ? " selected" : "") + ">" + item.name + " · " + esc(item.title) + "</option>"
        ).join("") +
        '</select></div><div class="field"><label for="syntax-order">Orden</label><select class="select" id="syntax-order" data-field="syntax-order"><option value="seq"' +
        (state.syntax.order === "seq" ? " selected" : "") +
        ">Secuencial</option><option value=\"random\"" +
        (state.syntax.order === "random" ? " selected" : "") +
        ">Aleatorio</option></select></div></div>"
      : '<div class="panel aside-controls"><div class="field"><label for="syntax-deck">Baraja</label><select class="select" id="syntax-deck" data-field="syntax-deck"><option value="curated"' +
        (state.syntax.deck === "curated" ? " selected" : "") +
        ">Casos curados (18)</option><option value=\"all\"" +
        (state.syntax.deck === "all" ? " selected" : "") +
        ">Todos los casos (65)</option></select></div><div class=\"field\"><label for=\"syntax-order\">Orden</label><select class=\"select\" id=\"syntax-order\" data-field=\"syntax-order\"><option value=\"seq\"" +
        (state.syntax.order === "seq" ? " selected" : "") +
        ">Secuencial</option><option value=\"random\"" +
        (state.syntax.order === "random" ? " selected" : "") +
        ">Aleatorio</option></select></div></div>";

    return (
      '<section class="view">' +
      pageHead(
        "Módulo 02 · entrenador inverso",
        "Del <em>código</em> a la sintaxis.",
        "Dos formas de leer el mismo compilador: escribe todas las producciones de una regla o identifica qué regla reconoce un fragmento Java. El comparador no exige un orden ni una notación únicos.",
        badge("comparación por alternativas", "slate")
      ) +
      '<div class="trainer"><aside class="trainer__aside">' +
      '<div class="panel progress-block"><div class="progress-block__top"><span class="progress-block__label">Recorrido</span><span class="progress-block__value">' +
      progress.current +
      " / " +
      progress.total +
      '</span></div><div class="progress" role="progressbar" aria-valuenow="' +
      pct(progress.current, progress.total) +
      '" aria-valuemin="0" aria-valuemax="100"><span style="width:' +
      pct(progress.current, progress.total) +
      '%"></span></div><div class="progress-block__foot"><span><b>' +
      state.syntax.correct +
      "</b> " + noun(state.syntax.correct, "acierto", "aciertos") + "</span><span><b>" +
      state.syntax.attempts +
      "</b> " + noun(state.syntax.attempts, "intento", "intentos") + "</span></div></div>" +
      asideDetails +
      controls +
      "</aside><div class=\"trainer__main\">" +
      '<div class="mode-note"><strong>Modo.</strong> ' +
      (isWrite
        ? "Escribe las alternativas de la regla. Se aceptan <code class=\"code-inline\">RULE ::= …</code>, <code class=\"code-inline\">-></code>, alias de terminales y el separador <code class=\"code-inline\">|</code>."
        : "Lee el código y elige la regla que lo reconoce. Algunos fragmentos encajan en más de una regla; el cuaderno te dirá cuáles.") +
      '</div><div class="segmented" role="group" aria-label="Modo del entrenador"><button type="button" data-action="syntax-mode" data-mode="write" aria-pressed="' +
      String(isWrite) +
      '">Escribir producción</button><button type="button" data-action="syntax-mode" data-mode="identify" aria-pressed="' +
      String(!isWrite) +
      '">Identificar regla</button></div>' +
      (isWrite ? syntaxWritePanel(rule) : syntaxIdentifyPanel(identifyCase)) +
      "</div></div></section>"
    );
  }

  function syntaxWritePanel(rule) {
    const feedback = state.syntax.feedback && state.syntax.feedback.mode === "write" ? state.syntax.feedback : null;
    return (
      '<div class="panel syntax-panel"><div class="syntax-panel__head"><div><h2>' +
      esc(rule.name) +
      "</h2><p>" +
      esc(rule.title) +
      " · " +
      rule.productions.length +
      ' alternativas</p></div><button class="btn btn--quiet btn--small" type="button" data-action="syntax-reveal">' +
      (state.syntax.revealed ? "Ocultar regla" : "Ver regla") +
      '</button></div><div class="quiz-prompt">' +
      icon("book") +
      "<span>Escribe el lado derecho de todas las producciones de <code class=\"code-inline\">" +
      esc(rule.name) +
      "</code>. Puedes usar una línea por alternativa o separar con <code class=\"code-inline\">|</code>.</span></div>" +
      '<div class="syntax-panel__body"><textarea class="syntax-answer" id="syntax-answer" data-role="syntax-answer" spellcheck="false" aria-label="Producciones de ' +
      esc(rule.name) +
      '" placeholder="' +
      esc(rule.name + " ::= …") +
      '">' +
      esc(state.syntax.answer) +
      '</textarea><div class="syntax-helper"><span>' +
      esc(rule.expected) +
      '</span><span id="syntax-blocks">' +
      syntaxBlockCount(state.syntax.answer) +
      " " +
      noun(syntaxBlockCount(state.syntax.answer), "bloque escrito", "bloques escritos") +
      "</span></div>" +
      (state.syntax.hint ? '<div class="mode-note"><strong>Pista.</strong> La regla tiene ' + rule.productions.length + " alternativas. La primera comienza por " + esc(rule.productions[0].rhs[0]) + ".</div>" : "") +
      (state.syntax.revealed ? '<pre class="reveal-pre">' + esc(rule.syntax) + "</pre>" : "") +
      '<div class="syntax-actions"><button class="btn btn--quiet" type="button" data-action="syntax-hint">Pista</button><button class="btn btn--quiet" type="button" data-action="syntax-next">Siguiente</button><button class="btn btn--primary" type="button" data-action="syntax-submit">' +
      icon("check") +
      " Comparar</button></div>" +
      (feedback ? syntaxFeedbackHtml(feedback) : "") +
      "</div></div>"
    );
  }

  function syntaxIdentifyPanel(identifyCase) {
    const feedback = state.syntax.feedback && state.syntax.feedback.mode === "identify" ? state.syntax.feedback : null;
    const disabled = Boolean(feedback);
    return (
      '<div class="panel syntax-panel"><div class="syntax-panel__head"><div><h2>Lee el fragmento</h2><p>¿Qué regla lo reconoce?</p></div>' +
      badge("identificación", "ochre") +
      '</div><div class="quiz-prompt">' +
      icon("info") +
      "<span>Selecciona una regla. La respuesta se compara con el reconocimiento real del motor, no solo con una etiqueta.</span></div>" +
      '<div class="syntax-panel__body">' +
      codeBlock(identifyCase.code, "", { head: "fragmento java", compact: false }) +
      (identifyCase.note ? '<p class="small muted">' + esc(identifyCase.note) + "</p>" : "") +
      '<div class="rule-choice-grid">' +
      RULES.map(
        (rule) =>
          '<button class="rule-choice' +
          (feedback && feedback.picked === rule.name ? (feedback.correct ? " is-correct" : " is-wrong") : "") +
          '" type="button" data-action="syntax-pick" data-rule="' +
          rule.name +
          '"' +
          (disabled ? " disabled" : "") +
          ">" +
          esc(rule.name) +
          "</button>"
      ).join("") +
      "</div><div class=\"syntax-actions\"><button class=\"btn btn--quiet\" type=\"button\" data-action=\"syntax-next\">Siguiente caso</button></div>" +
      (feedback ? syntaxFeedbackHtml(feedback) : "") +
      "</div></div>"
    );
  }

  function syntaxFeedbackHtml(feedback) {
    const result = feedback.result || {};
    const valid = feedback.correct;
    const kind = valid ? "is-valid" : "is-invalid";
    let body = "";
    if (feedback.mode === "write") {
      const missing = result.missing || [];
      const extra = result.extra || [];
      body =
        "<p>" +
        esc(result.ok ? "La respuesta contiene todas las alternativas de la regla." : "La respuesta todavía no coincide con el conjunto de alternativas.") +
        "</p>" +
        '<div class="answer-diff">' +
        (missing.length
          ? missing.map((item) => '<div class="diff-miss"><code>' + esc(item.rhs) + "</code> · falta</div>").join("")
          : '<div class="diff-ok">Todas las alternativas esperadas están presentes.</div>') +
        (extra.length ? extra.map((item) => '<div class="diff-extra"><code>' + esc(item.rhs || item) + "</code> · sobra o no se reconoce</div>").join("") : "") +
        "</div>";
    } else {
      body =
        "<p>La regla esperada era <code class=\"code-inline\">" +
        esc(feedback.expected) +
        "</code>. " +
        (valid
          ? "Tu elección también es válida según el reconocimiento del motor."
          : "El motor reconoce esta forma con otras reglas.") +
        "</p>" +
        (feedback.matches && feedback.matches.length
          ? '<div class="match-list">' + feedback.matches.map((name) => "<code>" + esc(name) + "</code>").join("") + "</div>"
          : '<p class="tiny muted">El fragmento no coincide con una producción completa.</p>');
    }
    return (
      '<div class="feedback ' +
      kind +
      '"><span class="feedback__icon">' +
      icon(valid ? "check" : "cross") +
      '</span><div class="feedback__body"><h3>' +
      (valid ? "Respuesta correcta." : "Revisa la comparación.") +
      "</h3>" +
      body +
      "</div></div>"
    );
  }

  function submitSyntax() {
    if (state.syntax.mode !== "write") return;
    const rule = currentWriteRule();
    const textarea = document.getElementById("syntax-answer");
    if (textarea) state.syntax.answer = textarea.value;
    const result = CFA.parseGrammarAnswer(state.syntax.answer, rule.name);
    state.syntax.attempts += 1;
    if (result.ok) state.syntax.correct += 1;
    state.syntax.feedback = { mode: "write", result, correct: Boolean(result.ok) };
    render();
  }

  function pickSyntaxRule(ruleName) {
    if (state.syntax.feedback) return;
    const identifyCase = currentIdentifyCase();
    const analysis = CFA.analyzeSource(identifyCase.code);
    const matches = analysis.ok ? CFA.identifyRules(analysis.tokens).map((item) => item.name) : [];
    const correct = ruleName === identifyCase.rule || matches.includes(ruleName);
    state.syntax.attempts += 1;
    if (correct) state.syntax.correct += 1;
    state.syntax.picked = ruleName;
    state.syntax.feedback = {
      mode: "identify",
      picked: ruleName,
      expected: identifyCase.rule,
      matches,
      correct
    };
    render();
  }

  function nextSyntax() {
    if (state.syntax.mode === "write") {
      if (state.syntax.order === "random" && RULES.length > 1) {
        let next = state.syntax.ruleIndex;
        while (next === state.syntax.ruleIndex) next = Math.floor(Math.random() * RULES.length);
        state.syntax.ruleIndex = next;
      } else {
        state.syntax.ruleIndex = (state.syntax.ruleIndex + 1) % RULES.length;
      }
      state.syntax.answer = "";
      state.syntax.revealed = false;
      state.syntax.hint = false;
    } else {
      const deck = identifyDeck();
      if (state.syntax.order === "random" && deck.length > 1) {
        let next = state.syntax.caseIndex;
        while (next === state.syntax.caseIndex) next = Math.floor(Math.random() * deck.length);
        state.syntax.caseIndex = next;
      } else {
        state.syntax.caseIndex = (state.syntax.caseIndex + 1) % deck.length;
      }
      state.syntax.picked = null;
    }
    state.syntax.feedback = null;
    render();
  }

  /* =========================================================
     Módulo 3 · Autómatas
     ========================================================= */
  function currentAutomataRule() {
    return ruleById(state.automata.rule);
  }

  function currentAutomataProduction() {
    const rule = currentAutomataRule();
    state.automata.prodIndex = clamp(state.automata.prodIndex, 0, Math.max(0, rule.productions.length - 1));
    return rule.productions[state.automata.prodIndex] || rule.productions[0];
  }

  function terminalOptions(selected) {
    const groups = {};
    Object.keys(TERMINALS).forEach((name) => {
      const group = TERMINALS[name].group || "Otros";
      if (!groups[group]) groups[group] = [];
      groups[group].push(name);
    });
    return Object.keys(groups)
      .map(
        (group) =>
          '<optgroup label="' +
          esc(group) +
          '">' +
          groups[group]
            .map(
              (name) =>
                '<option value="' +
                name +
                '"' +
                (name === selected ? " selected" : "") +
                ">" +
                esc(TERMINALS[name].lexeme + " · " + TERMINALS[name].title) +
                "</option>"
            )
            .join("") +
          "</optgroup>"
      )
      .join("");
  }

  function viewAutomata() {
    const rule = currentAutomataRule();
    const production = currentAutomataProduction();
    const productionIndex = state.automata.prodIndex;
    const diagram = CFA.Automata.productionDiagram(rule.name, production);
    const lexical = CFA.Automata.lexicalDiagram(state.automata.terminal);
    const tokens = CFA.tokenize(production.java);
    const tokenStrip = tokens.tokens
      .map(
        (token) =>
          '<span class="token' +
          (CFA.isNonterminal(token.kind) ? " token--nonterminal" : "") +
          '"><b>' +
          esc(CFA.displayToken(token)) +
          "</b><span>" +
          esc(CFA.tokenLabel(token.kind)) +
          "</span></span>"
      )
      .join("");
    const recursive = diagram.recursive;

    return (
      '<section class="view">' +
      pageHead(
        "Módulo 03 · estudio del reconocimiento",
        "El <em>autómata</em> de cada regla.",
        "Explora la regla completa, cada alternativa por separado o el esquema que reúne todas sus producciones. El panel léxico muestra el reconocimiento de los terminales que alimentan la cadena.",
        badge("21 reglas · 65 alternativas", "sage")
      ) +
      '<div class="automata-layout"><aside class="automata-aside">' +
      '<div class="panel aside-controls"><div class="field"><label for="auto-rule">Regla</label><select class="select" id="auto-rule" data-field="auto-rule">' +
      RULES.map(
        (item) => '<option value="' + item.name + '"' + (item.name === rule.name ? " selected" : "") + ">" + item.name + " · " + esc(item.title) + "</option>"
      ).join("") +
      "</select></div></div>" +
      '<div class="panel panel--flat"><div class="panel__head"><div><h2>Alternativas</h2><p>' +
      rule.productions.length +
      ' producciones de ' +
      esc(rule.name) +
      '</p></div></div><div class="panel__body">' +
      '<div class="production-picker">' +
      rule.productions
        .map(
          (item, index) =>
            '<button class="production-option" type="button" data-action="automata-production" data-index="' +
            index +
            '" aria-pressed="' +
            String(index === productionIndex) +
            '"><span class="production-option__label">' +
            esc(item.label) +
            '</span><span class="production-option__rhs">' +
            esc(rhsPlain(item)) +
            "</span></button>"
        )
        .join("") +
      '</div></div></div><div class="panel rule-mini"><div class="rule-mini__top"><h2>' +
      esc(rule.name) +
      "</h2>" +
      badge(rule.family, CFA.ruleClass(rule.family)) +
      '</div><p>' +
      esc(rule.summary) +
      '</p><p class="rule-mini__count">' +
      esc(rule.scope) +
      "</p></div></aside>" +
      '<div class="automata-main"><div class="panel" style="--rule-accent:var(--sage);--rule-soft:var(--sage-soft)"><div class="tabs" role="tablist">' +
      [
        ["rule", "Regla"],
        ["production", "Alternativa"],
        ["overview", "Esquema"],
        ["lexical", "Léxico"]
      ]
        .map(
          (tab) =>
            '<button class="tab" type="button" role="tab" aria-selected="' +
            String(state.automata.tab === tab[0]) +
            '" data-action="automata-tab" data-tab="' +
            tab[0] +
            '">' +
            tab[1] +
            "</button>"
        )
        .join("") +
      "</div>" +
      automataPanelContent(rule, production, diagram, tokenStrip, tokens, recursive, lexical) +
      "</div></div></div></section>"
    );
  }

  function automataPanelContent(rule, production, diagram, tokenStrip, tokens, recursive, lexical) {
    if (state.automata.tab === "rule") return automataRulePanel(rule, production);
    if (state.automata.tab === "overview") return automataOverviewPanel(rule);
    if (state.automata.tab === "lexical") return automataLexicalPanel(lexical);
    return automataProductionPanel(rule, production, diagram, tokenStrip, tokens, recursive);
  }

  function automataRulePanel(rule) {
    return (
      '<div class="tab-panel" role="tabpanel"><div class="tab-panel__intro"><div><h3>Lectura de ' +
      esc(rule.name) +
      "</h3><p>" +
      esc(rule.title) +
      " · " +
      rule.productions.length +
      (rule.productions.length === 1 ? " alternativa" : " alternativas") +
      '</p></div><button class="btn btn--quiet btn--small" type="button" data-action="automata-tab" data-tab="overview">' +
      icon("route") +
      " Ver esquema completo</button></div>" +
      '<div class="rule-scope"><strong>Alcance.</strong> ' +
      esc(rule.scope) +
      "</div>" +
      '<div class="rule-scope"><strong>Qué debe cumplir.</strong> ' +
      esc(rule.expected) +
      "</div>" +
      '<div class="rule-scope"><strong>Por qué importa.</strong> ' +
      esc(rule.summary) +
      "</div>" +
      '<h4 class="overview-title">Las ' +
      rule.productions.length +
      " alternativas</h4>" +
      '<ol class="overview-alts">' +
      rule.productions
        .map(
          (production, index) =>
            '<li><button class="overview-alt" type="button" data-action="automata-production" data-index="' +
            index +
            '"><span class="overview-alt__no">' +
            String(index + 1).padStart(2, "0") +
            '</span><span class="overview-alt__body"><span class="overview-alt__title">' +
            esc(production.label) +
            '</span><code>' +
            esc(rule.name + " ::= " + rhsPlain(production)) +
            "</code></span>" +
            icon("arrow") +
            "</button></li>"
        )
        .join("") +
      "</ol>" +
      (rule.errors && rule.errors.length
        ? '<div class="rule-scope rule-scope--warn mt-3"><strong>Errores frecuentes.</strong><ul class="mini-list">' +
          rule.errors.map((item) => "<li>" + esc(item) + "</li>").join("") +
          "</ul></div>"
        : "") +
      '<div class="automata-legend"><span><i class="legend-swatch"></i>estado</span><span><i class="legend-swatch legend-swatch--accept"></i>aceptación</span><span><i class="legend-line"></i>transición</span></div>' +
      "</div>"
    );
  }

  function automataOverviewPanel(rule) {
    const all = state.automata.overviewScope === "all";
    const overview = all ? CFA.Automata.completeDiagram(rule.name) : CFA.Automata.ruleDiagram(rule.name);
    const key = all
      ? '<p class="tiny muted mt-2">Cada ramillete reúne las alternativas de una regla. Pulsa una fila para abrir su esquema detallado.</p>'
      : '<ol class="overview-key">' +
        overview.lanes
          .map(
            (lane) =>
              '<li><button type="button" data-action="automata-production" data-index="' +
              lane.index +
              '"><span>ALT ' +
              String(lane.index + 1).padStart(2, "0") +
              "</span><b>" +
              esc(lane.label) +
              "</b><code>" +
              esc(lane.rhs.join(" ")) +
              "</code></button></li>"
          )
          .join("") +
        "</ol>";

    return (
      '<div class="tab-panel" role="tabpanel"><div class="tab-panel__intro"><div><h3>Esquema completo · ' +
      esc(rule.name) +
      "</h3><p>" +
      (all
        ? "Las 21 reglas y sus 65 alternativas en un solo mapa."
        : "Todas las alternativas de la regla reunidas en un único autómata.") +
      '</p></div><div class="segmented overview-scope" role="group" aria-label="Alcance del esquema"><button type="button" data-action="automata-scope" data-scope="rule" aria-pressed="' +
      String(!all) +
      '">Esta regla</button><button type="button" data-action="automata-scope" data-scope="all" aria-pressed="' +
      String(all) +
      '">Las 21 reglas</button></div></div>' +
      '<div class="automata-canvas automata-canvas--overview">' +
      overview.svg +
      "</div>" +
      '<p class="automata-scroll-hint">Desliza horizontalmente si el diagrama supera el ancho.</p>' +
      '<div class="automata-legend"><span><i class="legend-swatch"></i>estado</span><span><i class="legend-swatch legend-swatch--accept"></i>aceptación</span><span><i class="legend-line"></i>transición</span>' +
      (all ? "" : '<span class="legend-recursive">↺ alternativa recursiva</span>') +
      "</div>" +
      '<div class="rule-scope mt-3"><strong>Lectura.</strong> ' +
      (all
        ? "El mapa concentra las 21 reglas. Cada fila muestra cuántas alternativas nacen del inicio compartido y llegan a la aceptación. Abre una regla para ver sus estados Q0, Q1… y el detalle de cada producción."
        : "La regla se representa como un único autómata no determinista: Q0 comparte el inicio y cada lane conduce a su propio estado de aceptación. Los estados se numeran en el orden del catálogo; la marca ↺ señala las alternativas recursivas.") +
      "</div>" +
      key +
      "</div>"
    );
  }

  function automataProductionPanel(rule, production, diagram, tokenStrip, tokens, recursive) {
    return (
      '<div class="tab-panel" role="tabpanel"><div class="tab-panel__intro"><div><h3>' +
      esc(production.label) +
      "</h3><p>" +
      esc(rule.name + " ::= " + rhsPlain(production)) +
      '</p></div><button class="btn btn--quiet btn--small" type="button" data-action="automata-practice" data-rule="' +
      rule.name +
      '" data-index="' +
      state.automata.prodIndex +
      '">' +
      icon("code") +
      " Practicar esta forma</button></div>" +
      '<div class="automata-canvas">' +
      diagram.svg +
      '</div><p class="automata-scroll-hint">Desliza horizontalmente si el diagrama supera el ancho.</p>' +
      '<div class="automata-legend"><span><i class="legend-swatch"></i>estado</span><span><i class="legend-swatch legend-swatch--accept"></i>aceptación</span><span><i class="legend-line"></i>transición</span>' +
      (recursive ? '<span><i class="legend-line legend-line--dash"></i>recursión de la regla</span>' : "") +
      "</div>" +
      '<div class="rule-scope mt-3"><strong>Lectura.</strong> La producción se reconoce consumiendo ' +
      diagram.rhs.length +
      " símbolos. Q0 es el inicio; Q" +
      diagram.rhs.length +
      " es el estado de aceptación. " +
      (recursive
        ? "La regla se referencia a sí misma: el arco discontinuo señala la recursión."
        : "No hay recursión directa en esta alternativa.") +
      "</div>" +
      '<table class="symbol-table"><caption>Símbolos de la producción</caption><thead><tr><th>Símbolo</th><th>Tipo</th><th>Lectura</th></tr></thead><tbody>' +
      production.rhs
        .map((symbol) => {
          const terminal = TERMINALS[symbol];
          return (
            "<tr><td>" +
            esc(symbol) +
            '</td><td class="kind">' +
            (terminal ? "terminal" : "no terminal") +
            "</td><td>" +
            esc(terminal ? terminal.lexeme + " · " + terminal.title : "expansión de " + symbol) +
            "</td></tr>"
          );
        })
        .join("") +
      '</tbody></table><div class="code-card code-card--compact mt-3"><div class="code-card__head"><span>ejemplo java</span><span>' +
      esc(production.label) +
      '</span></div><pre><code>' +
      highlightCode(production.java, production.focus) +
      '</code></pre></div><div class="mt-2"><div class="tiny muted mb-2">Tira de tokens del ejemplo</div><div class="token-strip">' +
      tokenStrip +
      (tokens.errors.length ? '<span class="token"><b>!</b><span>revisar léxico</span></span>' : "") +
      '</div></div><p class="tiny muted mt-2">' +
      esc(production.detail) +
      "</p></div>"
    );
  }

  function automataLexicalPanel(lexical) {
    return (
      '<div class="tab-panel" role="tabpanel"><div class="tab-panel__intro"><div><h3>Léxico · ' +
      esc(lexical.category) +
      "</h3><p>El autómata que entrega el token a la cadena sintáctica.</p></div></div>" +
      '<div class="field mb-2"><label for="auto-terminal">Terminal</label><select class="select" id="auto-terminal" data-field="auto-terminal">' +
      terminalOptions(state.automata.terminal) +
      '</select></div><div class="automata-canvas">' +
      lexical.svg +
      '</div><p class="automata-scroll-hint">Desliza horizontalmente si el autómata supera el ancho.</p>' +
      '<div class="automata-legend"><span><i class="legend-swatch"></i>estado</span><span><i class="legend-swatch legend-swatch--accept"></i>aceptación</span><span><i class="legend-line"></i>transición</span></div>' +
      '<div class="rule-scope mt-3"><strong>Lectura léxica.</strong> ' +
      esc(lexical.note || "El lexer consume la cadena y acepta cuando llega al estado final sin un carácter incompatible.") +
      "</div>" +
      '<p class="tiny muted mt-3">El lexer del cuaderno acepta identificadores Java estándar y <code class="code-inline">&lt;&gt;</code> como variante de <code class="code-inline">!=</code>; el compilador original exige un guion bajo inicial en los identificadores.</p></div>'
    );
  }

  /* =========================================================
     Módulo 4 · Catálogo
     ========================================================= */
  function viewCatalog() {
    const familyButtons =
      '<div class="catalog-filters" role="group" aria-label="Filtrar por familia">' +
      CFA.FAMILIES.map(
        (family) =>
          '<button type="button" data-action="catalog-family" data-family="' +
          esc(family) +
          '" aria-pressed="' +
          String(state.catalog.family === family) +
          '">' +
          esc(family) +
          "</button>"
      ).join("") +
      "</div>";

    const index = RULES.map(
      (rule, indexNumber) =>
        '<li data-catalog-index="' +
        rule.name +
        '"><a href="#/catalogo/' +
        rule.name +
        '" data-n="' +
        String(indexNumber + 1).padStart(2, "0") +
        '">' +
        esc(rule.name) +
        " <span class=\"index-list__count\">" +
        rule.productions.length +
        "</span></a></li>"
    ).join("");

    const cards = RULES.map((rule, indexNumber) => catalogCard(rule, indexNumber)).join("");

    return (
      '<section class="view">' +
      pageHead(
        "Módulo 04 · referencia y estudio",
        "El <em>catálogo</em> de las 21 reglas.",
        "Cada ficha reúne todas las alternativas de una regla, su forma Java de referencia y las observaciones de la auditoría. Los seis casos de SIBUCLE y los tres de SINOBUCLE están señalados de forma explícita.",
        badge("21 reglas · 65 alternativas", "ochre")
      ) +
      '<div class="catalog-tools"><div class="catalog-search">' +
      icon("search") +
      '<input class="input" id="catalog-search" data-role="catalog-search" type="search" placeholder="Buscar regla, producción o ejemplo Java…" value="' +
      esc(state.catalog.query) +
      '" aria-label="Buscar en el catálogo"></div>' +
      familyButtons +
      '<span class="catalog-count" id="catalog-count">21 reglas</span>' +
      '<button class="btn btn--quiet btn--small" type="button" data-action="catalog-expand">' +
      (state.catalog.expandAll ? "Contraer todo" : "Expandir todo") +
      "</button></div>" +
      '<div class="catalog-layout"><aside class="catalog-index"><h2>Índice</h2><ol id="catalog-index">' +
      index +
      '</ol></aside><div class="catalog-main" id="catalog-list">' +
      cards +
      supportAndAudit() +
      "</div></div></section>"
    );
  }

  function catalogCard(rule, indexNumber) {
    const familyClass = CFA.ruleClass(rule.family);
    const isTarget = state.catalog.focus === rule.name;
    const open = state.catalog.expandAll || isTarget;
    const searchable = [
      rule.name,
      rule.title,
      rule.family,
      rule.summary,
      rule.scope,
      rule.expected,
      rule.productions.map((production) => [rhsPlain(production), production.java, production.label, production.detail].join(" ")).join(" ")
    ]
      .join(" ")
      .toLowerCase();

    const productions = rule.productions
      .map(
        (production) =>
          '<div class="production-block"><div class="production-block__head"><div class="production-block__title"><h4>' +
          esc(production.label) +
          '</h4><span>alternativa ' +
          production.index +
          " de " +
          rule.productions.length +
          '</span></div><span class="occurrence">' +
          esc(rule.name + "-" + production.index) +
          '</span></div><div class="production-block__rhs">' +
          esc(rule.name) +
          " ::= " +
          rhsInline(production) +
          '</div><p class="production-block__detail">' +
          esc(production.detail) +
          '</p><div class="production-block__example">' +
          codeBlock(production.java, production.focus, { compact: true, head: production.label }) +
          '</div><div class="production-block__links"><button class="btn btn--quiet btn--small" type="button" data-action="catalog-practice" data-rule="' +
          rule.name +
          '" data-id="' +
          production.id +
          '">' +
          icon("code") +
          ' Practicar</button><button class="btn btn--quiet btn--small" type="button" data-action="catalog-automata" data-rule="' +
          rule.name +
          '" data-index="' +
          (production.index - 1) +
          '">' +
          icon("route") +
          " Ver autómata</button></div></div>"
      )
      .join("");

    const cases = rule.productions
      .map(
        (production) =>
          '<button class="case-chip" type="button" data-action="catalog-practice" data-rule="' +
          rule.name +
          '" data-id="' +
          production.id +
          '" title="' +
          esc(production.detail) +
          '"><b>✓</b><span>' +
          esc(production.java.replace(/\s+/g, " ")) +
          "</span></button>"
      )
      .join("");

    return (
      '<details class="rule-card ' +
      familyClass +
      '" id="rule-' +
      rule.name +
      '" data-rule="' +
      rule.name +
      '" data-family="' +
      esc(rule.family) +
      '" data-search="' +
      esc(searchable) +
      '"' +
      (open ? " open" : "") +
      '><summary class="rule-card__summary"><span class="rule-card__no">' +
      String(indexNumber + 1).padStart(2, "0") +
      '</span><div class="rule-card__title"><h3><code>' +
      esc(rule.name) +
      "</code> " +
      esc(rule.title) +
      "</h3><p>" +
      esc(rule.summary) +
      '</p></div><div class="rule-card__meta">' +
      badge(rule.family, familyClass) +
      badge(rule.productions.length + " alt.", "sage") +
      (rule.name === "SIBUCLE" ? badge("6 casos", "clay") : "") +
      '<svg class="rule-card__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></div></summary>' +
      '<div class="rule-card__body"><div class="rule-scope"><p><strong>Alcance.</strong> ' +
      esc(rule.scope) +
      '</p><p><strong>Respuesta esperada.</strong> ' +
      esc(rule.expected) +
      "</p></div>" +
      '<div class="stack-3">' +
      productions +
      "</div>" +
      '<div class="rule-columns"><div class="rule-note"><h4>Notas de estudio</h4><ul>' +
      rule.notes.map((note) => "<li>" + esc(note) + "</li>").join("") +
      '</ul></div><div class="rule-note"><h4>Errores comunes</h4><ul>' +
      rule.errors.map((error) => "<li>" + esc(error) + "</li>").join("") +
      "</ul></div></div>" +
      '<div><div class="flex-between mb-2"><div class="rule-note"><h4 class="mt-0">Casos de prueba · Java</h4></div><span class="tiny muted">' +
      rule.productions.length +
      ' formas para esta regla</span></div><div class="case-grid">' +
      cases +
      '</div></div></div></details>'
    );
  }

  function supportAndAudit() {
    const support = CFA.SUPPORT_RULES.map(
      (rule) =>
        '<div class="support-card"><h3>' +
        esc(rule.name) +
        '</h3><div class="production-block__rhs">' +
        esc(rule.text) +
        "</div><p>" +
        esc(rule.note) +
        "</p></div>"
    ).join("");

    const audit = CFA.AUDIT_ITEMS.map(
      (item, index) =>
        '<div class="audit-item"><span class="audit-item__no">' +
        String(index + 1).padStart(2, "0") +
        "</span><div><h3>" +
        esc(item.title) +
        "</h3><p>" +
        esc(item.text) +
        "</p></div></div>"
    ).join("");

    return (
      '<section class="support-rules" id="catalog-support"><div class="support-card" style="grid-column:1/-1"><h3>Reglas de apoyo del motor</h3><p>Se añaden para poder reconocer las formas que la gramática original usa sin declarar. No sustituyen ninguna de las 21 reglas ni sus 65 producciones.</p><div class="support-rules mt-2">' +
      support +
      "</div></div></section>" +
      '<section class="audit-section" id="catalog-audit"><h2>Auditoría de la gramática</h2><p>Hallazgos detectados al contrastar <code class="code-inline">sintaxis.txt</code> con los analizadores Java. Se documentan para estudiar la gramática; no se modifican las reglas originales.</p><div class="audit-list">' +
      audit +
      "</div></section>"
    );
  }

  function normalizeSearch(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function applyCatalogFilter() {
    const list = document.getElementById("catalog-list");
    if (!list) return;
    const query = normalizeSearch(state.catalog.query);
    let visible = 0;
    document.querySelectorAll(".rule-card").forEach((card) => {
      const matches =
        (state.catalog.family === "Todas" || card.getAttribute("data-family") === state.catalog.family) &&
        (!query || normalizeSearch(card.getAttribute("data-search")).includes(query));
      card.hidden = !matches;
      if (matches) {
        visible += 1;
        if (query) card.open = true;
      }
      const indexItem = document.querySelector('[data-catalog-index="' + card.getAttribute("data-rule") + '"]');
      if (indexItem) indexItem.classList.toggle("is-hidden", !matches);
    });
    const count = document.getElementById("catalog-count");
    if (count) count.textContent = visible + (visible === 1 ? " regla" : " reglas");
    const support = document.getElementById("catalog-support");
    const audit = document.getElementById("catalog-audit");
    const hideExtras = Boolean(query) || state.catalog.family !== "Todas";
    if (support) support.hidden = hideExtras;
    if (audit) audit.hidden = hideExtras;
  }

  function viewNotFound() {
    return '<section class="view"><div class="panel empty-state"><p class="eyebrow">404</p><h1>Esta página no existe.</h1><p>Vuelve al índice del cuaderno.</p><a class="btn btn--primary mt-3" href="#/inicio">Volver al inicio</a></div></section>';
  }

  /* =========================================================
     Tema y eventos
     ========================================================= */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeButton) {
      const dark = theme === "dark";
      themeButton.setAttribute("aria-pressed", String(dark));
      themeButton.setAttribute("aria-label", dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
    }
  }

  function initTheme() {
    let theme = null;
    try {
      theme = localStorage.getItem(STORE_KEY);
    } catch (error) {
      theme = null;
    }
    if (theme !== "light" && theme !== "dark") {
      theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    applyTheme(theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(STORE_KEY, next);
    } catch (error) {
      /* almacenamiento no disponible */
    }
  }

  document.addEventListener("click", (event) => {
    const themeToggle = event.target.closest("#theme-toggle");
    if (themeToggle) {
      toggleTheme();
      return;
    }

    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.getAttribute("data-action");

    if (action === "validate-java") validateJava();
    else if (action === "next-java") nextJava();
    else if (action === "clear-java") {
      state.java.source = "";
      state.java.feedback = null;
      state.java.revealed = false;
      render();
    } else if (action === "reveal-java") {
      state.java.revealed = !state.java.revealed;
      render();
    } else if (action === "load-example") {
      loadJavaExample(actionEl.getAttribute("data-id"));
    } else if (action === "syntax-mode") {
      state.syntax.mode = actionEl.getAttribute("data-mode");
      state.syntax.feedback = null;
      state.syntax.answer = "";
      state.syntax.picked = null;
      state.syntax.revealed = false;
      state.syntax.hint = false;
      render();
    } else if (action === "syntax-submit") {
      submitSyntax();
    } else if (action === "syntax-next") {
      nextSyntax();
    } else if (action === "syntax-hint") {
      state.syntax.hint = true;
      render();
    } else if (action === "syntax-reveal") {
      state.syntax.revealed = !state.syntax.revealed;
      render();
    } else if (action === "syntax-pick") {
      pickSyntaxRule(actionEl.getAttribute("data-rule"));
    } else if (action === "automata-production") {
      state.automata.prodIndex = Number(actionEl.getAttribute("data-index")) || 0;
      state.automata.tab = "production";
      render();
    } else if (action === "automata-tab") {
      state.automata.tab = actionEl.getAttribute("data-tab");
      render();
    } else if (action === "automata-scope") {
      state.automata.overviewScope = actionEl.getAttribute("data-scope") === "all" ? "all" : "rule";
      render();
    } else if (action === "automata-practice") {
      const ruleName = actionEl.getAttribute("data-rule");
      const index = Number(actionEl.getAttribute("data-index")) || 0;
      state.java.rule = ruleName;
      state.java.deck = "rule";
      state.java.caseIndex = index;
      state.java.source = "";
      state.java.feedback = null;
      state.java.revealed = false;
      navigate("#/java");
    } else if (action === "catalog-practice") {
      practiceFromCatalog(actionEl.getAttribute("data-rule"), actionEl.getAttribute("data-id"));
    } else if (action === "catalog-automata") {
      state.automata.rule = actionEl.getAttribute("data-rule");
      state.automata.prodIndex = Number(actionEl.getAttribute("data-index")) || 0;
      state.automata.tab = "production";
      navigate("#/automata");
    } else if (action === "catalog-family") {
      state.catalog.family = actionEl.getAttribute("data-family");
      document.querySelectorAll('[data-action="catalog-family"]').forEach((button) => {
        button.setAttribute("aria-pressed", String(button.getAttribute("data-family") === state.catalog.family));
      });
      applyCatalogFilter();
    } else if (action === "catalog-expand") {
      state.catalog.expandAll = !state.catalog.expandAll;
      render();
    }
  });

  document.addEventListener("change", (event) => {
    const field = event.target.getAttribute("data-field");
    if (!field) return;
    if (field === "java-rule") {
      state.java.rule = event.target.value;
      state.java.deck = "rule";
      state.java.caseIndex = 0;
      state.java.source = "";
      state.java.feedback = null;
      state.java.revealed = false;
      state.java.attempts = 0;
      state.java.correct = 0;
      render();
    } else if (field === "java-deck") {
      state.java.deck = event.target.value;
      state.java.caseIndex = 0;
      state.java.source = "";
      state.java.feedback = null;
      state.java.revealed = false;
      state.java.attempts = 0;
      state.java.correct = 0;
      render();
    } else if (field === "java-order") {
      state.java.order = event.target.value;
      render();
    } else if (field === "java-example") {
      loadJavaExample(event.target.value);
    } else if (field === "syntax-rule") {
      const index = RULES.findIndex((rule) => rule.name === event.target.value);
      state.syntax.ruleIndex = index === -1 ? 0 : index;
      state.syntax.answer = "";
      state.syntax.feedback = null;
      state.syntax.revealed = false;
      state.syntax.hint = false;
      render();
    } else if (field === "syntax-deck") {
      state.syntax.deck = event.target.value;
      state.syntax.caseIndex = 0;
      state.syntax.picked = null;
      state.syntax.feedback = null;
      render();
    } else if (field === "syntax-order") {
      state.syntax.order = event.target.value;
      render();
    } else if (field === "auto-rule") {
      state.automata.rule = event.target.value;
      state.automata.prodIndex = 0;
      render();
    } else if (field === "auto-terminal") {
      state.automata.terminal = event.target.value;
      render();
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "java-source") {
      state.java.source = event.target.value;
      const lines = document.getElementById("java-lines");
      if (lines) lines.innerHTML = lineNumbers(event.target.value, 8);
    } else if (event.target.id === "syntax-answer") {
      state.syntax.answer = event.target.value;
      const counter = document.getElementById("syntax-blocks");
      if (counter) {
        const count = syntaxBlockCount(event.target.value);
        counter.textContent = count + " " + noun(count, "bloque escrito", "bloques escritos");
      }
    } else if (event.target.id === "catalog-search") {
      state.catalog.query = event.target.value;
      applyCatalogFilter();
    }
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      if (event.target.id === "java-source") {
        event.preventDefault();
        validateJava();
      } else if (event.target.id === "syntax-answer") {
        event.preventDefault();
        if (state.syntax.mode === "write") submitSyntax();
      }
    }
  });

  window.addEventListener("hashchange", render);

  const skipLink = document.querySelector(".skip-link");
  if (skipLink) {
    skipLink.addEventListener("click", (event) => {
      event.preventDefault();
      app.focus({ preventScroll: true });
      app.scrollIntoView({ block: "start" });
    });
  }

  initTheme();
  render();
})();
