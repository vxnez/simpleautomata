/* =========================================================
   Normalización, comprobaciones y validación por regla.
   ========================================================= */
(function () {
  "use strict";

  const CFA = (window.CFA = window.CFA || {});
  const STRICT = CFA.GRAMMARS.strict;
  const EXTENDED = CFA.GRAMMARS.extended;

  const OPENERS = {
    PARIZQ: "PARDER",
    LLAVEIZQ: "LLAVEDER"
  };

  const MATCHING_OPEN = {
    PARDER: "PARIZQ",
    LLAVEDER: "LLAVEIZQ"
  };

  function stripSemicolons(tokens) {
    return tokens.filter((token) => token.kind !== "PYCOMA").map((token) => ({ ...token }));
  }

  function findMatching(tokens, openIndex) {
    const open = tokens[openIndex];
    if (!open || !OPENERS[open.kind]) return -1;
    const expectedClose = OPENERS[open.kind];
    let depth = 0;
    for (let i = openIndex; i < tokens.length; i += 1) {
      if (tokens[i].kind === open.kind) depth += 1;
      else if (tokens[i].kind === expectedClose) {
        depth -= 1;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function findOpening(tokens, closeIndex) {
    const close = tokens[closeIndex];
    if (!close || !MATCHING_OPEN[close.kind]) return -1;
    const openKind = MATCHING_OPEN[close.kind];
    let depth = 0;
    for (let i = closeIndex; i >= 0; i -= 1) {
      if (tokens[i].kind === close.kind) depth += 1;
      else if (tokens[i].kind === openKind) {
        depth -= 1;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function precheck(rawTokens, source) {
    const errors = [];

    if (!String(source || "").trim()) {
      errors.push({
        message: "Escribe un fragmento de código antes de validar.",
        line: 1,
        col: 1,
        code: "vacio"
      });
      return errors;
    }

    const stack = [];
    rawTokens.forEach((token) => {
      if (OPENERS[token.kind]) {
        stack.push(token);
        return;
      }
      if (MATCHING_OPEN[token.kind]) {
        const top = stack[stack.length - 1];
        if (!top || top.kind !== MATCHING_OPEN[token.kind]) {
          errors.push({
            message: "El cierre “" + token.raw + "” no tiene una apertura correspondiente.",
            line: token.line,
            col: token.col,
            code: "delimitador"
          });
        } else {
          stack.pop();
        }
      }
    });
    stack.forEach((token) => {
      errors.push({
        message: "La apertura “" + token.raw + "” no se cierra.",
        line: token.line,
        col: token.col,
        code: "delimitador"
      });
    });

    for (let i = 0; i < rawTokens.length; i += 1) {
      const token = rawTokens[i];
      if (token.kind === "LLAVEIZQ" && rawTokens[i + 1] && rawTokens[i + 1].kind === "LLAVEDER") {
        errors.push({
          message: "El bloque vacío { } no representa una sentencia válida para esta gramática.",
          line: token.line,
          col: token.col,
          code: "bloque-vacio"
        });
      }
      if (token.kind === "PARDER" && rawTokens[i + 1] && rawTokens[i + 1].kind === "PYCOMA") {
        const opening = findOpening(rawTokens, i);
        const owner = opening > 0 ? rawTokens[opening - 1].kind : null;
        if (owner === "IF" || owner === "WHILE") {
          errors.push({
            message: "El cuerpo vacío terminado en “;” no es válido; escribe una sentencia o un bloque con contenido.",
            line: rawTokens[i + 1].line,
            col: rawTokens[i + 1].col,
            code: "cuerpo-vacio"
          });
        }
      }
      if (token.kind === "BREAK" || token.kind === "CONTINUE") {
        const next = rawTokens[i + 1];
        if (!next || next.kind !== "PYCOMA") {
          errors.push({
            message: "“" + token.raw + "” debe terminar con punto y coma.",
            line: token.line,
            col: token.col,
            code: "pycoma-control"
          });
        }
      }
    }

    return errors;
  }

  function normalizeExtended(rawTokens) {
    const tokens = stripSemicolons(rawTokens);
    const result = [];
    const notes = [];

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];

      if (token.kind === "SYSTEM_OUT" && tokens[i + 1] && tokens[i + 1].kind === "PARIZQ") {
        const close = findMatching(tokens, i + 1);
        if (close !== -1) {
          result.push({ ...token, kind: "WRITE", extension: true, display: token.display || "System.out" });
          for (let j = i + 2; j < close; j += 1) result.push({ ...tokens[j] });
          notes.push("System.out." + (token.method || "println") + "(…) se interpreta como WRITE.");
          i = close;
          continue;
        }
      }

      if (token.kind === "SCANNER_CALL") {
        result.push({
          ...token,
          kind: "NUMERO_DOUBLE",
          extension: true,
          display: token.display || token.raw
        });
        notes.push("La llamada Scanner.next…() se interpreta como un NUMERO.");
        continue;
      }

      if ((token.kind === "MASUNO" || token.kind === "MENOSUNO") && tokens[i + 1] && tokens[i + 1].kind === "IDENTIFICADOR") {
        const previous = result[result.length - 1];
        const atStatementStart = !previous || previous.kind === "LLAVEIZQ" || previous.kind === "LLAVEDER" || previous.kind === "PARDER";
        if (atStatementStart) {
          result.push({ ...tokens[i + 1], extension: true });
          result.push({ ...token, extension: true });
          notes.push("El incremento o decremento prefijo se interpreta como su forma postfija equivalente.");
          i += 1;
          continue;
        }
      }

      result.push({ ...token });
    }

    return { tokens: result, notes };
  }

  function firstToken(tokens) {
    return tokens.length ? tokens[0] : null;
  }

  function unwrapWhile(tokens) {
    if (!tokens.length || firstToken(tokens).kind !== "WHILE") return null;
    if (!tokens[1] || tokens[1].kind !== "PARIZQ") return null;
    const closeParen = findMatching(tokens, 1);
    if (closeParen === -1 || !tokens[closeParen + 1] || tokens[closeParen + 1].kind !== "LLAVEIZQ") return null;
    const closeBrace = findMatching(tokens, closeParen + 1);
    if (closeBrace !== tokens.length - 1) return null;
    return tokens.slice(closeParen + 2, closeBrace);
  }

  function findTopLevel(tokens, kind) {
    let depth = 0;
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i].kind === "LLAVEIZQ") depth += 1;
      else if (tokens[i].kind === "LLAVEDER") depth -= 1;
      else if (tokens[i].kind === kind && depth === 0) return i;
    }
    return -1;
  }

  /* Una llamada Scanner es la forma Java habitual de LEER. Se reconoce
     antes de la normalización general para que la regla solicitada sea LEER
     y no una asignación con un número ficticio. */
  function scannerReadMatch(tokens) {
    const plain = stripSemicolons(tokens);
    if (plain.length !== 3) return null;
    if (plain[0].kind !== "IDENTIFICADOR" || plain[1].kind !== "ASIGNADOR" || plain[2].kind !== "SCANNER_CALL") return null;
    return {
      ok: true,
      alternative: 1,
      production: CFA.RULE_MAP.LEER.productions[0],
      rhs: ["READ", "IDENTIFICADOR"],
      start: {
        label: "Lectura con Scanner",
        rhs: ["READ", "IDENTIFICADOR"],
        note: "La lectura desde Scanner se interpreta como LEER " + plain[0].raw + "."
      }
    };
  }

  function directMatch(ruleName, tokens, grammar, preferred) {
    return CFA.matchRuleProductions(ruleName, tokens, grammar, preferred);
  }

  /* Busca una producción dentro de un bloque mayor, por ejemplo un SIBUCLE
     entre otras sentencias del while. Prueba los prefijos más largos para
     conservar la cláusula else cuando forme parte de la producción. */
  function embeddedMatch(ruleName, tokens, grammar, preferred, startKind) {
    let best = null;
    let depth = 0;
    for (let start = 0; start < tokens.length; start += 1) {
      const token = tokens[start];
      if (token.kind === "LLAVEIZQ") {
        depth += 1;
        continue;
      }
      if (token.kind === "LLAVEDER") {
        depth -= 1;
        continue;
      }
      if (depth !== 0 || token.kind !== startKind) continue;

      for (let end = tokens.length; end > start; end -= 1) {
        const result = directMatch(ruleName, tokens.slice(start, end), grammar, preferred);
        if (!result.ok) continue;
        result.span = { start, end };
        if (preferred >= 1 && result.alternative === preferred) return result;
        if (!best || end - start > best.span.end - best.span.start) best = result;
        break;
      }
    }
    return best || { ok: false };
  }

  function contextMatch(ruleName, tokens, grammar, preferred) {
    if (ruleName === "SINO") {
      const fullIf = directMatch("SI", tokens, grammar);
      if (fullIf.ok) {
        const elseIndex = findTopLevel(tokens, "ELSE");
        if (elseIndex !== -1) {
          const clause = tokens.slice(elseIndex);
          const result = directMatch("SINO", clause, grammar);
          if (result.ok) {
            return {
              ...result,
              context: "if-completo",
              note: "Se validó la cláusula SINO dentro del if completo."
            };
          }
        }
      }
      return { ok: false };
    }

    if (!["SIBUCLE", "SINOBUCLE", "BLOQUEBUCLE"].includes(ruleName)) return { ok: false };

    const wrapper = directMatch("MIENTRAS", tokens, grammar);
    if (!wrapper.ok) return { ok: false };
    const inner = unwrapWhile(tokens);
    if (!inner || !inner.length) return { ok: false };

    if (ruleName === "BLOQUEBUCLE") {
      const result = directMatch("BLOQUEBUCLE", inner, grammar, preferred);
      if (result.ok) {
        return {
          ...result,
          context: "while",
          note: "Se validó el contenido del bloque del while."
        };
      }
      return { ok: false };
    }

    if (ruleName === "SIBUCLE") {
      const result = embeddedMatch("SIBUCLE", inner, grammar, preferred, "IF");
      if (result.ok) {
        return {
          ...result,
          context: "while",
          note: "Se validó el SIBUCLE dentro del while que lo envuelve."
        };
      }
      return { ok: false };
    }

    const result = embeddedMatch("SINOBUCLE", inner, grammar, preferred, "ELSE");
    if (result.ok) {
      return {
        ...result,
        context: "while",
        note: "Se validó el SINOBUCLE dentro del while que lo envuelve."
      };
    }
    return { ok: false };
  }

  function attemptRule(ruleName, tokens, grammar, allowContext, preferred) {
    const direct = directMatch(ruleName, tokens, grammar, preferred);
    if (direct.ok) return { ...direct, ok: true, mode: "direct", context: null, direct };

    if (allowContext) {
      const contextual = contextMatch(ruleName, tokens, grammar, preferred);
      if (contextual.ok) return { ...contextual, ok: true, mode: "context" };
    }
    return { ok: false, direct };
  }

  function attemptExtensions(ruleName, tokens, grammar, preferred) {
    const direct = attemptRule(ruleName, tokens, grammar, true, preferred);
    if (direct.ok) return direct;
    const extension = CFA.matchExtensionStarts(ruleName, tokens, grammar);
    if (extension.ok) {
      return {
        ok: true,
        mode: "extension-start",
        start: extension.start,
        note: extension.start.note
      };
    }
    return { ok: false, direct, extension };
  }

  const IDENTIFY_PRIORITY = [
    "CONTROL", "LEER", "ESCRIBIR", "DECLARACION", "ASIGNACION", "MIENTRAS",
    "SI", "SINO", "CONDICION", "TERMINO", "OPERADOR", "LISTADO",
    "COMPARADOR", "NUMERO", "OY", "OPERANDO", "TIPO",
    "SIBUCLE", "SINOBUCLE", "INSTRUCCION", "BLOQUEBUCLE"
  ];

  function identifyRules(rawTokens) {
    const tokens = stripSemicolons(rawTokens);
    if (!tokens.length) return [];
    const normalized = normalizeExtended(rawTokens).tokens;
    const matches = [];
    Object.keys(CFA.RULE_MAP).forEach((name) => {
      const strict = directMatch(name, tokens, STRICT);
      let match = strict;
      let extension = false;
      if (!match.ok) {
        const ext = directMatch(name, normalized, EXTENDED);
        if (ext.ok) {
          match = ext;
          extension = true;
        } else {
          const extensionStart = CFA.matchExtensionStarts(name, normalized, EXTENDED);
          if (extensionStart.ok) {
            match = extensionStart;
            extension = true;
          } else if (name === "SIBUCLE" || name === "SINOBUCLE") {
            const contextual = contextMatch(name, normalized, EXTENDED, 0);
            if (contextual.ok) {
              match = contextual;
              extension = true;
            }
          } else if (name === "LEER") {
            const reader = scannerReadMatch(tokens);
            if (reader) {
              match = reader;
              extension = true;
            }
          }
        }
      }
      if (match.ok) {
        let rank = IDENTIFY_PRIORITY.indexOf(name);
        if (rank === -1) rank = 99;
        matches.push({
          name,
          rank,
          extension,
          alternative: match.alternative || null,
          label: match.start ? match.start.label : null
        });
      }
    });
    matches.sort((a, b) => a.rank - b.rank);
    return matches;
  }

  function expectedText(expected) {
    const labels = CFA.expectedLabels(expected);
    if (!labels.length) return "";
    if (labels.length === 1) return "“" + labels[0] + "”";
    const last = labels[labels.length - 1];
    return "“" + labels.slice(0, -1).join("”, “") + "” o “" + last + "”";
  }

  function diagnose(ruleName, tokens, best, otherRules) {
    const rule = CFA.RULE_MAP[ruleName];
    const productionCount = rule ? rule.productions.length : 0;
    const bestData = best && best.ok === false ? best : null;
    const furthest = bestData ? bestData.furthest : 0;
    const found = tokens[furthest] || null;
    const expected = bestData ? expectedText(bestData.expected) : "";
    let message = "";

    if (furthest === 0) {
      message = "El fragmento no comienza como ninguna de las " + productionCount + " producciones de " + ruleName + ".";
    } else if (furthest >= tokens.length) {
      message = "El fragmento coincide con el inicio de la producción, pero sobran tokens o falta una continuación válida.";
    } else {
      message = "El reconocimiento avanzó hasta el token “" + found.raw + "” (línea " + found.line + ", columna " + found.col + ").";
    }

    if (expected) message += " Se esperaba " + expected + ".";
    if (found && furthest < tokens.length) {
      message += " Se encontró “" + found.raw + "”.";
    }

    if (otherRules && otherRules.length) {
      const names = otherRules.slice(0, 3).map((item) => item.name).join(", ");
      message += " El fragmento sí encaja con: " + names + ".";
    }

    return {
      message,
      expected: bestData ? bestData.expected : [],
      expectedText: expected,
      found: found ? { raw: found.raw, line: found.line, col: found.col, kind: found.kind } : null,
      production: bestData && bestData.production ? {
        alternative: bestData.alternative,
        rhs: bestData.rhs.join(" "),
        originalRhs: Array.isArray(bestData.production.rhs) ? bestData.production.rhs.join(" ") : bestData.production.rhs
      } : null
    };
  }

  function validateForRule(ruleName, source, targetAlternative) {
    const name = String(ruleName || "").toUpperCase();
    const preferred = Number(targetAlternative) || 0;
    const rule = CFA.RULE_MAP && CFA.RULE_MAP[name];
    if (!rule) {
      return {
        ok: false,
        status: "invalid",
        stage: "rule",
        rule: name,
        message: "La regla solicitada no existe en el catálogo.",
        errors: [],
        diagnostics: null
      };
    }

    const lexed = CFA.tokenize(source);
    const rawTokens = lexed.tokens;
    const errors = lexed.errors.slice();
    errors.push(...precheck(rawTokens, source));

    if (errors.length) {
      return {
        ok: false,
        status: "invalid",
        stage: lexed.errors.length ? "lexical" : "precheck",
        rule: name,
        message: errors[0].message,
        errors,
        diagnostics: null,
        tokens: rawTokens
      };
    }

    const strictTokens = stripSemicolons(rawTokens);
    const strict = attemptRule(name, strictTokens, STRICT, true, preferred);
    if (strict.ok) {
      return {
        ok: true,
        status: "strict",
        stage: "grammar",
        rule: name,
        message: "Cumple estrictamente una producción de " + name + ".",
        matched: {
          alternative: strict.alternative || null,
          rhs: strict.rhs ? strict.rhs.join(" ") : null,
          originalRhs: strict.production ? strict.production.rhs : null,
          label: strict.start ? strict.start.label : null,
          context: strict.context || null,
          note: strict.note || null
        },
        tokens: rawTokens,
        notes: []
      };
    }

    if (name === "LEER") {
      const reader = scannerReadMatch(strictTokens);
      if (reader) {
        return {
          ok: true,
          status: "extension",
          stage: "extension",
          rule: name,
          message: "Cumple como equivalencia Java de LEER.",
          matched: {
            alternative: 1,
            rhs: "READ IDENTIFICADOR",
            originalRhs: ["READ", "IDENTIFICADOR"],
            label: "Lectura con Scanner",
            context: "scanner",
            note: reader.start.note
          },
          notes: [reader.start.note],
          tokens: rawTokens
        };
      }
    }

    const extendedTokens = normalizeExtended(rawTokens);
    const extended = attemptExtensions(name, extendedTokens.tokens, EXTENDED, preferred);
    if (extended.ok) {
      const extensionNotes = extendedTokens.notes.slice();
      if (extended.note) extensionNotes.push(extended.note);
      return {
        ok: true,
        status: "extension",
        stage: "extension",
        rule: name,
        message: "Cumple como equivalencia Java de " + name + ".",
        matched: {
          alternative: extended.alternative || null,
          rhs: extended.rhs ? extended.rhs.join(" ") : null,
          originalRhs: extended.start ? extended.start.rhs.join(" ") : null,
          label: extended.start ? extended.start.label : null,
          context: extended.context || null,
          note: extended.note || null
        },
        notes: Array.from(new Set(extensionNotes)),
        tokens: rawTokens
      };
    }

    const strictBest = strict.direct && strict.direct.best ? strict.direct.best : null;
    const extBest = extended.direct && extended.direct.best ? extended.direct.best : null;
    const best = [strictBest, extBest].filter(Boolean).sort((a, b) => b.furthest - a.furthest)[0] || null;
    const otherRules = identifyRules(rawTokens).filter((item) => item.name !== name);
    const diagnostics = diagnose(name, strictTokens, best, otherRules);

    return {
      ok: false,
      status: "invalid",
      stage: "grammar",
      rule: name,
      message: diagnostics.message,
      diagnostics,
      suggestion: rule.errors && rule.errors.length ? rule.errors[0] : null,
      errors: [],
      tokens: rawTokens
    };
  }

  function analyzeSource(source) {
    const lexed = CFA.tokenize(source);
    const errors = lexed.errors.slice();
    errors.push(...precheck(lexed.tokens, source));
    return {
      ok: errors.length === 0,
      tokens: lexed.tokens,
      errors
    };
  }

  CFA.stripSemicolons = stripSemicolons;
  CFA.normalizeExtended = normalizeExtended;
  CFA.findMatching = findMatching;
  CFA.validateForRule = validateForRule;
  CFA.analyzeSource = analyzeSource;
  CFA.identifyRules = identifyRules;
  CFA.diagnose = diagnose;
})();
