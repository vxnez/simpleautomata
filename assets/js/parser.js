/* =========================================================
   Gramática, reconocedor Earley y comparador de producciones.
   ========================================================= */
(function () {
  "use strict";

  const CFA = (window.CFA = window.CFA || {});

  /* La gramática interna conserva los símbolos del compilador.
     El punto y coma se trata como separador opcional, por eso
     CONTROL se escribe aquí sin PYCOMA. BLOQUEBUCLE recibe ε
     para que el cierre transitivo pueda terminar. */
  const BASE_RULES = {
    INSTRUCCION: [
      ["DECLARACION"], ["ASIGNACION"], ["LEER"], ["ESCRIBIR"]
    ],
    DECLARACION: [
      ["TIPO", "IDENTIFICADOR", "ASIGNADOR", "TERMINO"],
      ["TIPO", "LISTADO"]
    ],
    ASIGNACION: [
      ["IDENTIFICADOR", "ASIGNADOR", "TERMINO"],
      ["IDENTIFICADOR", "MASUNO"],
      ["IDENTIFICADOR", "MENOSUNO"],
      ["IDENTIFICADOR", "MENOSNUMERO", "TERMINO"],
      ["IDENTIFICADOR", "MASNUMERO", "TERMINO"],
      ["IDENTIFICADOR", "PORNUMERO", "TERMINO"],
      ["IDENTIFICADOR", "DIVIDIDONUMERO", "TERMINO"]
    ],
    SI: [
      ["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "SECUENCIA", "LLAVEDER"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION", "SINO"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "SECUENCIA", "LLAVEDER", "SINO"]
    ],
    SINO: [
      ["ELSE", "ORACION"],
      ["ELSE", "LLAVEIZQ", "SECUENCIA", "LLAVEDER"]
    ],
    MIENTRAS: [
      ["WHILE", "PARIZQ", "CONDICION", "PARDER", "ORACION"],
      ["WHILE", "PARIZQ", "CONDICION", "PARDER", "CONTROL"],
      ["WHILE", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER"]
    ],
    CONTROL: [
      ["BREAK"], ["CONTINUE"]
    ],
    CONDICION: [
      ["TERMINO", "COMPARADOR", "TERMINO"],
      ["CONDICION", "OY", "CONDICION"],
      ["PARIZQ", "CONDICION", "PARDER"]
    ],
    NUMERO: [
      ["NUMERO_DOUBLE"], ["NUMERO_LONG"]
    ],
    BLOQUEBUCLE: [
      ["CONTROL", "BLOQUEBUCLE"],
      ["ORACION", "BLOQUEBUCLE"],
      ["SIBUCLE", "BLOQUEBUCLE"],
      ["MIENTRAS", "BLOQUEBUCLE"],
      []
    ],
    OY: [
      ["AND"], ["OR"]
    ],
    TERMINO: [
      ["OPERANDO"],
      ["OPERANDO", "OPERADOR", "TERMINO"],
      ["PARIZQ", "TERMINO", "PARDER"]
    ],
    OPERADOR: [
      ["MAS"], ["MENOS"], ["POR"], ["DIVISION"]
    ],
    LISTADO: [
      ["IDENTIFICADOR"],
      ["IDENTIFICADOR", "COMA", "LISTADO"]
    ],
    COMPARADOR: [
      ["IGUAL"], ["DISTINTO"], ["MAYORIGUAL"], ["MENORIGUAL"], ["MAYOR"], ["MENOR"]
    ],
    LEER: [
      ["READ", "IDENTIFICADOR"]
    ],
    ESCRIBIR: [
      ["WRITE", "TERMINO"]
    ],
    OPERANDO: [
      ["NUMERO"], ["IDENTIFICADOR"]
    ],
    TIPO: [
      ["DOUBLE"], ["LONG"]
    ],
    SIBUCLE: [
      ["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "CONTROL"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION", "SINOBUCLE"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "CONTROL", "SINOBUCLE"],
      ["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER", "SINOBUCLE"]
    ],
    SINOBUCLE: [
      ["ELSE", "ORACION"],
      ["ELSE", "CONTROL"],
      ["ELSE", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER"]
    ],
    ORACION: [
      ["INSTRUCCION"], ["SI"], ["MIENTRAS"]
    ],
    SECUENCIA: [
      ["ORACION"], ["ORACION", "SECUENCIA"]
    ]
  };

  const EXTENSION_RULES = {
    DECLARACION: [
      ["TIPO", "DECLARADOR", "LISTA_DECL"]
    ],
    DECLARADOR: [
      ["IDENTIFICADOR"],
      ["IDENTIFICADOR", "ASIGNADOR", "TERMINO"]
    ],
    LISTA_DECL: [
      ["COMA", "DECLARADOR"],
      ["COMA", "DECLARADOR", "LISTA_DECL"]
    ],
    TERMINO: [
      ["PARIZQ", "TERMINO", "PARDER", "OPERADOR", "TERMINO"],
      ["MAS", "TERMINO"],
      ["MENOS", "TERMINO"]
    ],
    MIENTRAS: [
      ["WHILE", "PARIZQ", "CONDICION", "PARDER", "SIBUCLE"]
    ],
    SINOBUCLE: [
      ["ELSE", "SIBUCLE"]
    ]
  };

  function buildGrammar(extended) {
    const byLhs = new Map();
    const productions = [];
    let id = 0;

    function add(lhs, rhs, meta) {
      const production = {
        id: "p" + id,
        lhs,
        rhs: rhs.slice(),
        meta: meta || null
      };
      id += 1;
      productions.push(production);
      if (!byLhs.has(lhs)) byLhs.set(lhs, []);
      byLhs.get(lhs).push(production);
    }

    Object.keys(BASE_RULES).forEach((lhs) => {
      BASE_RULES[lhs].forEach((rhs) => add(lhs, rhs, { extension: false }));
    });

    if (extended) {
      Object.keys(EXTENSION_RULES).forEach((lhs) => {
        EXTENSION_RULES[lhs].forEach((rhs) => add(lhs, rhs, { extension: true }));
      });
    }

    return {
      productions,
      byLhs,
      extended,
      isTerminal(symbol) {
        return !!(CFA.TERMINALS && CFA.TERMINALS[symbol]);
      }
    };
  }

  const GRAMMARS = {
    strict: buildGrammar(false),
    extended: buildGrammar(true)
  };

  const EXTENSION_STARTS = [
    {
      rule: "DECLARACION",
      rhs: ["TIPO", "DECLARADOR", "LISTA_DECL"],
      label: "Declaración múltiple con inicializadores",
      note: "Java permite declarar varios nombres separados por coma, con o sin inicializador, en una sola declaración."
    },
    {
      rule: "TERMINO",
      rhs: ["PARIZQ", "TERMINO", "PARDER", "OPERADOR", "TERMINO"],
      label: "Operación con paréntesis a la izquierda",
      note: "La gramática base solo admite paréntesis como término completo; esta forma recoge (a + b) * c."
    },
    {
      rule: "TERMINO",
      rhs: ["MAS", "TERMINO"],
      label: "Signo unario positivo",
      note: "Un signo + delante de un término es una variante Java equivalente."
    },
    {
      rule: "TERMINO",
      rhs: ["MENOS", "TERMINO"],
      label: "Signo unario negativo",
      note: "Un signo - delante de un término es una variante Java equivalente."
    },
    {
      rule: "SINOBUCLE",
      rhs: ["ELSE", "SIBUCLE"],
      label: "Else if dentro de un bucle",
      note: "Un else-if encadenado dentro del bucle puede contener break o continue; se acepta como forma Java equivalente."
    },
    {
      rule: "MIENTRAS",
      rhs: ["WHILE", "PARIZQ", "CONDICION", "PARDER", "SIBUCLE"],
      label: "While con if de control sin llaves",
      note: "Java permite un if con break o continue como cuerpo único del while; se acepta como forma equivalente."
    }
  ];

  /* ------------------------- Earley ------------------------- */

  function parseStart(grammar, tokens, startRhs) {
    const n = tokens.length;
    const chart = Array.from({ length: n + 1 }, () => new Map());
    const startProduction = {
      id: "__start",
      lhs: "__START",
      rhs: startRhs.slice(),
      meta: null
    };
    let furthest = 0;
    let accepted = false;

    function lookup(lhs) {
      if (lhs === "__START") return [startProduction];
      return grammar.byLhs.get(lhs) || [];
    }

    function keyOf(item) {
      return item.lhs + "\u0000" + item.rhs.join(" ") + "\u0000" + item.dot + "\u0000" + item.start;
    }

    function addState(index, item) {
      const key = keyOf(item);
      const bucket = chart[index];
      if (bucket.has(key)) return;
      bucket.set(key, item);
      if (index > furthest) furthest = index;
    }

    function statesAt(index) {
      return Array.from(chart[index].values());
    }

    addState(0, { lhs: "__START", rhs: startRhs.slice(), dot: 0, start: 0, production: startProduction });

    for (let i = 0; i <= n; i += 1) {
      let processed = 0;
      // Los estados se pueden añadir al mismo conjunto i por una completación.
      // Se vuelve a tomar la lista hasta que no queden estados nuevos.
      while (processed < chart[i].size) {
        const bucket = statesAt(i);
        for (; processed < bucket.length; processed += 1) {
          const item = bucket[processed];
          const next = item.rhs[item.dot];

          if (next === undefined) {
            if (item.lhs === "__START" && item.start === 0 && i === n) accepted = true;
            const waiters = statesAt(item.start);
            for (const waiter of waiters) {
              if (waiter.rhs[waiter.dot] === item.lhs) {
                addState(i, {
                  lhs: waiter.lhs,
                  rhs: waiter.rhs,
                  dot: waiter.dot + 1,
                  start: waiter.start,
                  production: waiter.production
                });
              }
            }
            continue;
          }

          if (grammar.isTerminal(next)) {
            if (i < n && tokens[i].kind === next) {
              addState(i + 1, {
                lhs: item.lhs,
                rhs: item.rhs,
                dot: item.dot + 1,
                start: item.start,
                production: item.production
              });
            }
            continue;
          }

          for (const production of lookup(next)) {
            addState(i, {
              lhs: production.lhs,
              rhs: production.rhs,
              dot: 0,
              start: i,
              production
            });
          }
        }
      }
    }

    const expected = new Set();
    const states = statesAt(Math.min(furthest, n));
    states.forEach((item) => {
      const next = item.rhs[item.dot];
      if (next !== undefined && grammar.isTerminal(next)) expected.add(next);
    });

    return {
      ok: accepted,
      furthest,
      expected: Array.from(expected),
      tokenCount: n
    };
  }

  function rhsArray(rhs) {
    if (Array.isArray(rhs)) return rhs.slice();
    return String(rhs || "").split(/\s+/).filter(Boolean);
  }

  function productionRhs(production) {
    return rhsArray(production.rhs).filter((symbol) => symbol !== "PYCOMA");
  }

  function matchRuleProductions(ruleName, tokens, grammar, preferredAlternative) {
    const rule = CFA.RULE_MAP && CFA.RULE_MAP[ruleName];
    if (!rule) return { ok: false, error: "Regla desconocida: " + ruleName, best: null };
    if (!tokens.length) return { ok: false, error: "No hay tokens para analizar.", best: null };

    const preferred = Number(preferredAlternative) || 0;
    const order = [];
    if (preferred >= 1 && preferred <= rule.productions.length) order.push(preferred - 1);
    for (let index = 0; index < rule.productions.length; index += 1) {
      if (index !== preferred - 1) order.push(index);
    }

    let best = null;
    for (const index of order) {
      const production = rule.productions[index];
      const rhs = productionRhs(production);
      const result = parseStart(grammar, tokens, rhs);
      const candidate = {
        alternative: index + 1,
        production,
        rhs,
        ...result
      };
      if (result.ok) return candidate;
      if (!best || candidate.furthest > best.furthest) best = candidate;
    }
    return { ok: false, best };
  }

  function matchExtensionStarts(ruleName, tokens, grammar) {
    const starts = EXTENSION_STARTS.filter((item) => item.rule === ruleName);
    let best = null;
    for (const start of starts) {
      const result = parseStart(grammar, tokens, start.rhs);
      if (result.ok) return { ok: true, start, ...result };
      if (!best || result.furthest > best.furthest) best = { start, ...result };
    }
    return { ok: false, best };
  }

  function expectedLabels(kinds) {
    return Array.from(new Set((kinds || []).map((kind) => CFA.tokenLabel(kind))));
  }

  /* ------------------- Comparador de respuestas ------------------- */

  const SYMBOL_ALIASES = {
    ID: "IDENTIFICADOR",
    IDENT: "IDENTIFICADOR",
    IDENTIFICADOR: "IDENTIFICADOR",
    NUM: "NUMERO",
    NUMERO: "NUMERO",
    NUMERO_LONG: "NUMERO_LONG",
    NUMERO_DOUBLE: "NUMERO_DOUBLE",
    LONG: "LONG",
    DOUBLE: "DOUBLE",
    IF: "IF",
    ELSE: "ELSE",
    WHILE: "WHILE",
    BREAK: "BREAK",
    CONTINUE: "CONTINUE",
    READ: "READ",
    WRITE: "WRITE",
    PARIZQ: "PARIZQ",
    PARDER: "PARDER",
    LLAVEIZQ: "LLAVEIZQ",
    LLAVEDER: "LLAVEDER",
    PYCOMA: "PYCOMA",
    COMA: "COMA",
    AND: "AND",
    OR: "OR",
    MAS: "MAS",
    MENOS: "MENOS",
    POR: "POR",
    DIVISION: "DIVISION",
    IGUAL: "IGUAL",
    DISTINTO: "DISTINTO",
    MAYOR: "MAYOR",
    MENOR: "MENOR",
    MAYORIGUAL: "MAYORIGUAL",
    MENORIGUAL: "MENORIGUAL",
    MASUNO: "MASUNO",
    MENOSUNO: "MENOSUNO",
    MASNUMERO: "MASNUMERO",
    MENOSNUMERO: "MENOSNUMERO",
    PORNUMERO: "PORNUMERO",
    DIVIDIDONUMERO: "DIVIDIDONUMERO",
    "(": "PARIZQ",
    ")": "PARDER",
    "{": "LLAVEIZQ",
    "}": "LLAVEDER",
    ";": "PYCOMA",
    ",": "COMA",
    "=": "ASIGNADOR",
    "==": "IGUAL",
    "!=": "DISTINTO",
    "<>": "DISTINTO",
    "++": "MASUNO",
    "--": "MENOSUNO",
    "+=": "MASNUMERO",
    "-=": "MENOSNUMERO",
    "*=": "PORNUMERO",
    "/=": "DIVIDIDONUMERO",
    "+": "MAS",
    "-": "MENOS",
    "*": "POR",
    "/": "DIVISION",
    "<": "MENOR",
    ">": "MAYOR",
    "<=": "MENORIGUAL",
    ">=": "MAYORIGUAL",
    "&&": "AND",
    "||": "OR"
  };

  const KEYWORD_ALIASES = {
    if: "IF",
    else: "ELSE",
    while: "WHILE",
    break: "BREAK",
    continue: "CONTINUE",
    read: "READ",
    write: "WRITE",
    long: "LONG",
    double: "DOUBLE",
    and: "AND",
    or: "OR",
    "&&": "AND",
    "||": "OR"
  };

  function knowSymbol(symbol) {
    return !!(BASE_RULES[symbol] || (CFA.TERMINALS && CFA.TERMINALS[symbol]));
  }

  function tokenizeGrammarLine(line) {
    const result = [];
    const regex = /\s*(\|\||::=|->|:=|\+\+|--|==|!=|<>|<=|>=|&&|[(){};,+\-*/=<>|]|[A-Za-z_][A-Za-z0-9_]*)\s*/g;
    let match;
    let last = 0;
    while ((match = regex.exec(line)) !== null) {
      if (match.index !== last) {
        const gap = line.slice(last, match.index);
        if (gap.trim()) result.push({ text: gap.trim(), raw: gap });
      }
      result.push({ text: match[1], raw: match[1] });
      last = regex.lastIndex;
    }
    if (last < line.length && line.slice(last).trim()) {
      result.push({ text: line.slice(last).trim(), raw: line.slice(last).trim() });
    }
    return result;
  }

  function parseGrammarAnswer(text, targetRule) {
    const raw = String(text == null ? "" : text).trim();
    const expectedRule = targetRule ? String(targetRule).toUpperCase() : null;
    const result = {
      ok: false,
      ruleName: expectedRule,
      userAlts: [],
      expectedAlts: [],
      missing: [],
      extra: [],
      errors: []
    };

    if (!raw) {
      result.errors.push("Escribe al menos una producción.");
      return result;
    }
    if (!expectedRule || !CFA.RULE_MAP || !CFA.RULE_MAP[expectedRule]) {
      result.errors.push("No se indicó una regla válida para comparar.");
      return result;
    }

    const lines = raw.replace(/\r\n?/g, "\n").split("\n");
    let declaredRule = null;
    const pieceTokens = [];

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:::=|->|:=|::|→|⟶|⇒|=>)\s*(.*)$/);
      if (match) {
        const name = match[1].toUpperCase();
        if (declaredRule && declaredRule !== name) {
          result.errors.push("La respuesta declara más de una regla (" + declaredRule + " y " + name + ").");
          return;
        }
        declaredRule = name;
        pieceTokens.push(tokenizeGrammarLine(match[2]));
        return;
      }
      pieceTokens.push(tokenizeGrammarLine(trimmed));
    });

    if (declaredRule && declaredRule !== expectedRule) {
      result.errors.push("La regla declarada es " + declaredRule + ", pero se pidió " + expectedRule + ".");
    }
    result.ruleName = declaredRule || expectedRule;

    /* Cada línea es una alternativa, salvo que ya venga unida con “|”.
       Así se acepta tanto “A | B” como una alternativa por línea. */
    const grammarTokens = [];
    pieceTokens.forEach((group) => {
      if (!group.length) return;
      const previous = grammarTokens[grammarTokens.length - 1];
      if (previous && previous.text !== "|" && group[0].text !== "|") {
        grammarTokens.push({ text: "|", raw: "|" });
      }
      group.forEach((token) => grammarTokens.push(token));
    });

    const alternatives = [[]];
    grammarTokens.forEach((token) => {
      if (token.text === "|") {
        alternatives.push([]);
        return;
      }
      if (token.text === "ε" || /^epsilon$/i.test(token.text)) {
        return;
      }
      let symbol = null;
      const upper = token.text.toUpperCase();
      if (SYMBOL_ALIASES[token.text]) symbol = SYMBOL_ALIASES[token.text];
      else if (SYMBOL_ALIASES[upper]) symbol = SYMBOL_ALIASES[upper];
      else if (KEYWORD_ALIASES[token.text.toLowerCase()]) symbol = KEYWORD_ALIASES[token.text.toLowerCase()];
      else if (knowSymbol(upper)) symbol = upper;

      if (!symbol) {
        result.errors.push("Símbolo no reconocido en la respuesta: “" + token.text + "”.");
        return;
      }
      alternatives[alternatives.length - 1].push(symbol);
    });

    alternatives.forEach((alt) => {
      const clean = alt.filter((symbol) => symbol !== "PYCOMA");
      if (!clean.length) return;
      result.userAlts.push({
        rhs: clean.join(" "),
        symbols: clean
      });
    });

    const rule = CFA.RULE_MAP[expectedRule];
    result.expectedAlts = rule.productions.map((production, index) => ({
      index: index + 1,
      rhs: productionRhs(production).join(" "),
      originalRhs: Array.isArray(production.rhs) ? production.rhs.join(" ") : production.rhs
    }));

    const userKeys = new Set(result.userAlts.map((alt) => alt.rhs));
    const expectedKeys = new Set(result.expectedAlts.map((alt) => alt.rhs));

    result.missing = result.expectedAlts.filter((alt) => !userKeys.has(alt.rhs));
    result.extra = result.userAlts.filter((alt) => !expectedKeys.has(alt.rhs));
    result.ok = result.errors.length === 0 && result.missing.length === 0 && result.extra.length === 0 && result.userAlts.length > 0;
    return result;
  }

  function formatProduction(ruleName, rhs) {
    return (ruleName || "REGLA") + " ::= " + (rhs || "ε") + " ;";
  }

  CFA.GRAMMARS = GRAMMARS;
  CFA.GRAMMAR_RULES = BASE_RULES;
  CFA.EXTENSION_STARTS = EXTENSION_STARTS;
  CFA.parseStart = parseStart;
  CFA.matchRuleProductions = matchRuleProductions;
  CFA.matchExtensionStarts = matchExtensionStarts;
  CFA.expectedLabels = expectedLabels;
  CFA.productionRhs = productionRhs;
  CFA.parseGrammarAnswer = parseGrammarAnswer;
  CFA.formatProduction = formatProduction;
})();
