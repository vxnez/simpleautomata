/* =========================================================
   Analizador léxico del cuaderno.
   Traduce Java/gramática a terminales, conservando línea y columna.
   ========================================================= */
(function () {
  "use strict";

  const CFA = (window.CFA = window.CFA || {});

  const KEYWORDS = {
    long: "LONG",
    double: "DOUBLE",
    if: "IF",
    else: "ELSE",
    while: "WHILE",
    break: "BREAK",
    continue: "CONTINUE",
    read: "READ",
    write: "WRITE"
  };

  const UNSUPPORTED_WORDS = {
    int: "La gramática solo admite long y double; int no es un TIPO válido.",
    float: "La gramática solo admite long y double; float no es un TIPO válido.",
    char: "La gramática no incluye char.",
    boolean: "La gramática no incluye boolean.",
    byte: "La gramática no incluye byte.",
    short: "La gramática no incluye short.",
    void: "La gramática no incluye funciones ni void.",
    for: "La gramática no incluye for; para repetir usa while.",
    do: "La gramática no incluye do-while; usa while.",
    switch: "La gramática no incluye switch.",
    case: "La gramática no incluye switch/case.",
    default: "La gramática no incluye switch/default.",
    return: "La gramática no incluye return.",
    new: "La gramática no incluye objetos ni new.",
    class: "La gramática describe fragmentos, no clases completas.",
    public: "La gramática describe fragmentos, no declaraciones de clase.",
    private: "La gramática describe fragmentos, no declaraciones de clase.",
    protected: "La gramática describe fragmentos, no declaraciones de clase.",
    static: "La gramática describe fragmentos, no métodos estáticos.",
    final: "La gramática no incluye final.",
    true: "La gramática no incluye literales booleanos.",
    false: "La gramática no incluye literales booleanos.",
    null: "La gramática no incluye null.",
    this: "La gramática no incluye this.",
    super: "La gramática no incluye super.",
    import: "La gramática describe fragmentos, no archivos completos.",
    package: "La gramática describe fragmentos, no archivos completos.",
    try: "La gramática no incluye manejo de excepciones.",
    catch: "La gramática no incluye manejo de excepciones.",
    finally: "La gramática no incluye manejo de excepciones.",
    throw: "La gramática no incluye excepciones.",
    throws: "La gramática no incluye excepciones.",
    synchronized: "La gramática no incluye synchronized.",
    instanceof: "La gramática no incluye instanceof.",
    enum: "La gramática no incluye enum.",
    interface: "La gramática no incluye interface.",
    abstract: "La gramática no incluye abstract.",
    assert: "La gramática no incluye assert."
  };

  const MULTI_CHAR_OPS = [
    ["++", "MASUNO"],
    ["--", "MENOSUNO"],
    ["+=", "MASNUMERO"],
    ["-=", "MENOSNUMERO"],
    ["*=", "PORNUMERO"],
    ["/=", "DIVIDIDONUMERO"],
    ["==", "IGUAL"],
    ["!=", "DISTINTO"],
    ["<>", "DISTINTO"],
    ["<=", "MENORIGUAL"],
    [">=", "MAYORIGUAL"],
    ["&&", "AND"],
    ["||", "OR"]
  ];

  const SINGLE_CHAR = {
    "=": "ASIGNADOR",
    "<": "MENOR",
    ">": "MAYOR",
    "+": "MAS",
    "-": "MENOS",
    "*": "POR",
    "/": "DIVISION",
    "(": "PARIZQ",
    ")": "PARDER",
    "{": "LLAVEIZQ",
    "}": "LLAVEDER",
    ";": "PYCOMA",
    ",": "COMA"
  };

  const SYSTEM_OUT_RE = /^System\s*\.\s*out\s*\.\s*(println|print)\b/;
  const SCANNER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*\s*\.\s*next(?:Long|Double|Int)\s*\(\s*\)/;
  const NUMBER_RE = /^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[fFdDlL]?/;
  const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*/;

  function tokenize(source) {
    const text = String(source == null ? "" : source).replace(/\r\n?/g, "\n");
    const tokens = [];
    const errors = [];
    let i = 0;
    let line = 1;
    let col = 1;

    function advance(part) {
      for (let k = 0; k < part.length; k += 1) {
        if (part[k] === "\n") {
          line += 1;
          col = 1;
        } else {
          col += 1;
        }
      }
      i += part.length;
    }

    function add(kind, raw, startLine, startCol, extra) {
      const item = {
        kind,
        raw,
        line: startLine,
        col: startCol,
        index: tokens.length,
        start: i - raw.length,
        end: i,
        ...extra
      };
      tokens.push(item);
      return item;
    }

    function fail(message, startLine, startCol, raw) {
      errors.push({
        message,
        line: startLine,
        col: startCol,
        raw: raw || ""
      });
    }

    while (i < text.length) {
      const startLine = line;
      const startCol = col;
      const rest = text.slice(i);
      const ch = text[i];

      if (/\s/.test(ch)) {
        const match = rest.match(/^\s+/);
        advance(match ? match[0] : ch);
        continue;
      }

      if (rest.startsWith("//")) {
        const end = text.indexOf("\n", i);
        const part = end === -1 ? text.slice(i) : text.slice(i, end);
        advance(part);
        continue;
      }

      if (rest.startsWith("/*")) {
        const end = text.indexOf("*/", i + 2);
        if (end === -1) {
          fail("El comentario de bloque no se cierra con */.", startLine, startCol, "/*");
          advance(text.slice(i));
          continue;
        }
        advance(text.slice(i, end + 2));
        continue;
      }

      if (ch === '"' || ch === "'") {
        const quote = ch;
        let j = i + 1;
        while (j < text.length && text[j] !== quote && text[j] !== "\n") {
          if (text[j] === "\\") j += 1;
          j += 1;
        }
        if (j < text.length && text[j] === quote) j += 1;
        const raw = text.slice(i, j);
        fail("La gramática del compilador no admite cadenas ni caracteres literales.", startLine, startCol, raw);
        advance(raw);
        add("ERROR", raw, startLine, startCol, { error: true });
        continue;
      }

      const systemOut = rest.match(SYSTEM_OUT_RE);
      if (systemOut) {
        const raw = systemOut[0];
        advance(raw);
        add("SYSTEM_OUT", raw, startLine, startCol, {
          extension: true,
          display: "System.out." + systemOut[1],
          method: systemOut[1]
        });
        continue;
      }

      const scanner = rest.match(SCANNER_RE);
      if (scanner) {
        const raw = scanner[0];
        advance(raw);
        add("SCANNER_CALL", raw, startLine, startCol, {
          extension: true,
          display: raw.replace(/\s+/g, ""),
          method: (raw.match(/next(?:Long|Double|Int)/) || ["nextLong"])[0]
        });
        continue;
      }

      const number = rest.match(NUMBER_RE);
      if (number && /^[.\d]/.test(number[0])) {
        const raw = number[0];
        advance(raw);
        const suffix = raw.slice(-1).toLowerCase();
        const isLong = suffix === "l";
        add(isLong ? "NUMERO_LONG" : "NUMERO_DOUBLE", raw, startLine, startCol, {
          literal: true,
          hasDecimal: raw.includes(".") || /[eE]/.test(raw),
          hasSuffix: /[fFdDlL]$/.test(raw)
        });
        continue;
      }

      const ident = rest.match(IDENT_RE);
      if (ident) {
        const raw = ident[0];
        advance(raw);
        if (KEYWORDS[raw]) {
          add(KEYWORDS[raw], raw, startLine, startCol, { keyword: true });
          continue;
        }
        if (UNSUPPORTED_WORDS[raw]) {
          fail(UNSUPPORTED_WORDS[raw], startLine, startCol, raw);
          add("UNSUPPORTED", raw, startLine, startCol, {
            error: true,
            hint: UNSUPPORTED_WORDS[raw]
          });
          continue;
        }
        add("IDENTIFICADOR", raw, startLine, startCol);
        continue;
      }

      let matched = false;
      for (const entry of MULTI_CHAR_OPS) {
        if (rest.startsWith(entry[0])) {
          const raw = entry[0];
          advance(raw);
          add(entry[1], raw, startLine, startCol, {
            extension: entry[0] === "<>"
          });
          matched = true;
          break;
        }
      }
      if (matched) continue;

      if (SINGLE_CHAR[ch]) {
        advance(ch);
        add(SINGLE_CHAR[ch], ch, startLine, startCol);
        continue;
      }

      if (ch === "!") {
        fail("La negación ! no existe en esta gramática; usa una comparación válida.", startLine, startCol, "!");
      } else if (ch === "%") {
        fail("El operador % no existe en esta gramática.", startLine, startCol, "%");
      } else if (ch === ".") {
        fail("El punto solo se usa dentro de una llamada Scanner reconocida (nextLong, nextDouble, nextInt).", startLine, startCol, ".");
      } else if (ch === "[") {
        fail("La gramática no incluye arreglos ni corchetes.", startLine, startCol, "[");
      } else if (ch === "]") {
        fail("La gramática no incluye arreglos ni corchetes.", startLine, startCol, "]");
      } else {
        fail("Carácter no reconocido: “" + ch + "”.", startLine, startCol, ch);
      }
      advance(ch);
      add("ERROR", ch, startLine, startCol, { error: true });
    }

    return {
      ok: errors.length === 0,
      tokens,
      errors,
      source: text
    };
  }

  function tokenLabel(kind) {
    if (CFA.TERMINALS && CFA.TERMINALS[kind]) return CFA.TERMINALS[kind].lexeme;
    if (kind === "SYSTEM_OUT") return "System.out";
    if (kind === "SCANNER_CALL") return "scanner.next…()";
    if (kind === "UNSUPPORTED" || kind === "ERROR") return "error";
    return kind || "ε";
  }

  function displayToken(token) {
    return token.raw || token.display || token.kind;
  }

  function isNonterminal(symbol) {
    return /^[A-Z_]+$/.test(symbol) && !(CFA.TERMINALS && CFA.TERMINALS[symbol]);
  }

  CFA.tokenize = tokenize;
  CFA.tokenLabel = tokenLabel;
  CFA.displayToken = displayToken;
  CFA.isNonterminal = isNonterminal;
  CFA.KEYWORDS = KEYWORDS;
  CFA.UNSUPPORTED_WORDS = UNSUPPORTED_WORDS;
})();
