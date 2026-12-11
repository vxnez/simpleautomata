/* =========================================================
   Catálogo unificado de la gramática del compilador.
   21 reglas · 65 producciones. Las producciones se conservan
   literalmente; las extensiones Java viven en parser.js.
   ========================================================= */
(function () {
  "use strict";

  const CFA = (window.CFA = window.CFA || {});

  const prod = (rhs, label, java, extra = {}) => ({
    rhs,
    label,
    java,
    ...extra
  });

  const RULES = [
    {
      name: "INSTRUCCION",
      title: "Instrucción",
      family: "Estructura",
      summary: "Agrupa las cuatro instrucciones simples del lenguaje.",
      scope:
        "Una sola instrucción: una declaración, una asignación, una lectura o una escritura. No incluye if ni while.",
      expected:
        "Una sola instrucción: DECLARACION, ASIGNACION, LEER o ESCRIBIR.",
      errors: [
        "Incluir varias instrucciones cuando la regla pide una sola.",
        "Usar if o while: esas formas pertenecen a ORACION, no a INSTRUCCION.",
        "Escribir una expresión suelta como x + 1; sin asignación."
      ],
      notes: [
        "Es la regla de entrada para las sentencias simples del compilador.",
        "ORACION amplía esta categoría con SI y MIENTRAS."
      ],
      productions: [
        prod(["DECLARACION"], "Una declaración", "long total = 10;", {
          detail: "La instrucción completa es una declaración de variable."
        }),
        prod(["ASIGNACION"], "Una asignación", "total += 5;", {
          detail: "La instrucción completa es una asignación o un incremento."
        }),
        prod(["LEER"], "Una lectura", "read total;", {
          detail: "La instrucción completa es una lectura desde entrada."
        }),
        prod(["ESCRIBIR"], "Una escritura", "write total + 1;", {
          detail: "La instrucción completa es una salida."
        })
      ]
    },
    {
      name: "DECLARACION",
      title: "Declaración",
      family: "Estructura",
      summary: "Declara una variable con tipo long o double, con o sin valor inicial.",
      scope:
        "Empieza obligatoriamente con un TIPO del lenguaje: long o double. Puede inicializar una variable o enumerar varias sin inicializador.",
      expected:
        "long|double seguido de un identificador inicializado, o de una lista de identificadores.",
      errors: [
        "Usar int, float, char o boolean: no son TIPOS de esta gramática.",
        "Omitir el identificador después del tipo.",
        "Mezclar listas e inicializadores, por ejemplo double a = 1, b;."
      ],
      notes: [
        "ASIGNADOR es el token =.",
        "El punto y coma final se acepta como separador opcional de la instrucción."
      ],
      productions: [
        prod(["TIPO", "IDENTIFICADOR", "ASIGNADOR", "TERMINO"], "Con valor inicial", "long total = 10;", {
          detail: "Una variable recibe un término en el momento de declararse."
        }),
        prod(["TIPO", "LISTADO"], "Lista sin inicializar", "double a, b, c;", {
          detail: "Varias variables del mismo tipo, separadas por comas."
        })
      ]
    },
    {
      name: "ASIGNACION",
      title: "Asignación",
      family: "Estructura",
      summary: "Asigna, incrementa, decrementa o aplica un operador compuesto.",
      scope:
        "Siete formas: = con término, ++, --, -=, +=, *= y /=. El lado izquierdo es siempre un identificador.",
      expected:
        "IDENTIFICADOR seguido de = TERMINO, ++, --, -=, +=, *= o /= TERMINO.",
      errors: [
        "Escribir el tipo long o double: eso convierte la forma en DECLARACION.",
        "Poner una expresión a la izquierda del igual.",
        "Usar /= sin término a la derecha."
      ],
      notes: [
        "Los incrementos ++ y -- no llevan término asociado.",
        "El prefijo ++x / --x se acepta como equivalencia Java y se marca como extensión."
      ],
      productions: [
        prod(["IDENTIFICADOR", "ASIGNADOR", "TERMINO"], "Asignación simple", "x = 10;"),
        prod(["IDENTIFICADOR", "MASUNO"], "Incremento sufijo", "x++;"),
        prod(["IDENTIFICADOR", "MENOSUNO"], "Decremento sufijo", "x--;"),
        prod(["IDENTIFICADOR", "MENOSNUMERO", "TERMINO"], "Resta compuesta", "x -= 2;"),
        prod(["IDENTIFICADOR", "MASNUMERO", "TERMINO"], "Suma compuesta", "x += 3;"),
        prod(["IDENTIFICADOR", "PORNUMERO", "TERMINO"], "Producto compuesto", "x *= 4;"),
        prod(["IDENTIFICADOR", "DIVIDIDONUMERO", "TERMINO"], "División compuesta", "x /= 2;")
      ]
    },
    {
      name: "SI",
      title: "Condicional",
      family: "Control",
      summary: "Estructura if con cuerpo simple o en bloque, y else opcional.",
      scope:
        "Cuatro alternativas: con o sin else; con una ORACION o con un bloque { SECUENCIA }. En esta regla no se admite break ni continue.",
      expected:
        "if (CONDICION) seguido de una ORACION o un bloque, con else opcional.",
      errors: [
        "Dejar el cuerpo vacío después del paréntesis: if (x > 0);",
        "Usar break o continue dentro de un if fuera de un bucle.",
        "Abrir un bloque sin cerrarlo o cerrarlo con un paréntesis."
      ],
      notes: [
        "else if es válido: SINO ::= ELSE ORACION y ORACION incluye SI.",
        "Dentro de un while, la variante con control se estudia como SIBUCLE."
      ],
      productions: [
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION"], "If de una sola oración", "if (a > 0)\n    a += 1;"),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "SECUENCIA", "LLAVEDER"], "If con bloque", "if (a > 0) {\n    a += 1;\n    b = 2;\n}"),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION", "SINO"], "If con else simple", "if (a > 0)\n    a += 1;\nelse\n    a = 0;"),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "SECUENCIA", "LLAVEDER", "SINO"], "If con bloque y else", "if (a > 0) {\n    a += 1;\n} else {\n    a = 0;\n}")
      ]
    },
    {
      name: "SINO",
      title: "Cláusula else",
      family: "Control",
      summary: "Rama alternativa de un condicional fuera del contexto de un bucle.",
      scope:
        "Dos formas: else seguido de una ORACION, o else seguido de un bloque { SECUENCIA }. No admite CONTROL: break y continue pertenecen a SINOBUCLE.",
      expected:
        "else ORACION o else { SECUENCIA }, o un if completo que termine en esa cláusula.",
      errors: [
        "Usar break o continue en el else fuera de un while.",
        "Escribir else sin un if anterior.",
        "Dejar el bloque del else vacío."
      ],
      notes: [
        "Se puede escribir la cláusula sola o el if completo: el entrenador acepta ambas.",
        "SINO y SINOBUCLE tienen producciones parecidas; el contexto de bucle es la diferencia."
      ],
      productions: [
        prod(["ELSE", "ORACION"], "Else con una oración", "if (a > 0)\n    a += 1;\nelse\n    a = 0;", {
          focus: "else\n    a = 0;"
        }),
        prod(["ELSE", "LLAVEIZQ", "SECUENCIA", "LLAVEDER"], "Else con bloque", "if (b > 0) {\n    b += 1;\n} else {\n    b = 0;\n    c = 1;\n}", {
          focus: "else {\n    b = 0;\n    c = 1;\n}"
        })
      ]
    },
    {
      name: "MIENTRAS",
      title: "Bucle while",
      family: "Bucles",
      summary: "Repite una oración, un control o un bloque de sentencias.",
      scope:
        "while (CONDICION) seguido de ORACION, CONTROL (break;/continue;) o un bloque { BLOQUEBUCLE }. El bloque debe contener al menos una sentencia.",
      expected:
        "while (CONDICION) con cuerpo simple, control o bloque no vacío.",
      errors: [
        "Dejar el cuerpo vacío: while (x < 10); o while (x < 10) {}.",
        "Usar un tipo de condición no previsto, como una variable booleana suelta.",
        "Olvidar el punto y coma en break o continue."
      ],
      notes: [
        "BLOQUEBUCLE es recursivo: describe una secuencia de elementos de bucle.",
        "El bloque puede contener asignaciones, if, while y controles."
      ],
      productions: [
        prod(["WHILE", "PARIZQ", "CONDICION", "PARDER", "ORACION"], "While con una oración", "while (x < 10)\n    x++;"),
        prod(["WHILE", "PARIZQ", "CONDICION", "PARDER", "CONTROL"], "While con control", "while (x < 10)\n    break;"),
        prod(["WHILE", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER"], "While con bloque", "while (x < 20) {\n    x += 2;\n    continue;\n}")
      ]
    },
    {
      name: "CONTROL",
      title: "Control de bucle",
      family: "Bucles",
      summary: "Interrumpe o continúa la iteración actual.",
      scope:
        "break; o continue; con punto y coma obligatorio. Solo tiene sentido sintáctico dentro de un bucle.",
      expected: "break; o continue;",
      errors: [
        "Omitir el punto y coma.",
        "Escribir break o continue con argumentos.",
        "Usarlo en una rama SINO fuera de un while."
      ],
      notes: [
        "El autómata de pila lo admite en BLOQUEBUCLE, SIBUCLE y SINOBUCLE.",
        "No se permite dentro de SINO simple."
      ],
      productions: [
        prod(["BREAK", "PYCOMA"], "Break", "break;"),
        prod(["CONTINUE", "PYCOMA"], "Continue", "continue;")
      ]
    },
    {
      name: "CONDICION",
      title: "Condición",
      family: "Expresiones",
      summary: "Compara términos y combina condiciones con && o ||.",
      scope:
        "Término comparador término; condición con operador lógico; o una condición entre paréntesis.",
      expected:
        "TERMINO COMPARADOR TERMINO, CONDICION OY CONDICION, o (CONDICION).",
      errors: [
        "Usar un único = en lugar de == para comparar.",
        "Dejar un comparador sin el segundo término.",
        "Usar ! como negación: no existe en esta gramática."
      ],
      notes: [
        "OY se deriva en AND (&&) u OR (||).",
        "La gramática permite mezclar && y ||; el entrenador acepta ambos."
      ],
      productions: [
        prod(["TERMINO", "COMPARADOR", "TERMINO"], "Comparación simple", "a < b"),
        prod(["CONDICION", "OY", "CONDICION"], "Condición compuesta", "a < b && c != d || x == y"),
        prod(["PARIZQ", "CONDICION", "PARDER"], "Condición agrupada", "(a >= b)")
      ]
    },
    {
      name: "NUMERO",
      title: "Número",
      family: "Léxico",
      summary: "Literal entero-long o decimal-double.",
      scope:
        "NUMERO_LONG para literales enteros; NUMERO_DOUBLE para literales con punto o exponente.",
      expected: "Un literal entero/long o un literal decimal/double.",
      errors: [
        "Escribir un identificador como si fuera un número.",
        "Usar comillas o texto: la gramática no incluye cadenas."
      ],
      notes: [
        "El lexer acepta sufijos L, d, f y exponentes como equivalencias Java.",
        "El compilador original clasifica el literal según su forma."
      ],
      productions: [
        prod(["NUMERO_DOUBLE"], "Literal double", "3.14"),
        prod(["NUMERO_LONG"], "Literal long", "42L")
      ]
    },
    {
      name: "BLOQUEBUCLE",
      title: "Secuencia de bucle",
      family: "Bucles",
      summary: "Describe el contenido de un bloque de while: una secuencia de elementos de bucle.",
      scope:
        "Una o más piezas: CONTROL, ORACION, SIBUCLE o MIENTRAS. La regla escrita en sintaxis.txt es recursiva a la derecha y no tiene caso base; el motor usa épsilon para reconocer la secuencia.",
      expected:
        "Una secuencia no vacía de controles, oraciones, condicionales de bucle o bucles.",
      errors: [
        "Un bloque vacío: { }.",
        "Una cláusula else suelta: ELSE no es un elemento inicial de BLOQUEBUCLE.",
        "Una lista de declaraciones sin separar correctamente las sentencias."
      ],
      notes: [
        "La recursión a la derecha se interpreta como una o más sentencias.",
        "El caso base épsilon es una decisión del motor, no una producción nueva del catálogo."
      ],
      productions: [
        prod(["CONTROL", "BLOQUEBUCLE"], "Control al inicio", "continue;\nx++;", {
          detail: "La primera pieza es un control; después continúa la secuencia."
        }),
        prod(["ORACION", "BLOQUEBUCLE"], "Oración al inicio", "x++;\nx = 3;", {
          detail: "La primera pieza es una instrucción, un if o un while."
        }),
        prod(["SIBUCLE", "BLOQUEBUCLE"], "Condicional de bucle al inicio", "if (x == 1) {\n    x++;\n    continue;\n}", {
          detail: "La primera pieza es un if que puede contener break o continue."
        }),
        prod(["MIENTRAS", "BLOQUEBUCLE"], "Bucle anidado al inicio", "while (y < 3) {\n    y++;\n}", {
          detail: "La primera pieza es otro while anidado."
        })
      ]
    },
    {
      name: "OY",
      title: "Operador lógico",
      family: "Expresiones",
      summary: "Conecta dos condiciones con AND u OR.",
      scope: "Dos alternativas exactas: && (AND) o || (OR).",
      expected: "&& o ||.",
      errors: [
        "Usar la palabra and u or.",
        "Escribir un único & o |.",
        "Colocar el operador al final sin una segunda condición."
      ],
      notes: [
        "El compilador tokeniza && y || como operadores lógicos.",
        "La precedencia no está fijada por la gramática; se acepta la mezcla."
      ],
      productions: [
        prod(["AND"], "AND lógico", "&&"),
        prod(["OR"], "OR lógico", "||")
      ]
    },
    {
      name: "TERMINO",
      title: "Término aritmético",
      family: "Expresiones",
      summary: "Un operando, una operación aritmética recursiva o un término agrupado.",
      scope:
        "OPERANDO; OPERANDO OPERADOR TERMINO; o (TERMINO). La gramática es recursiva a la derecha.",
      expected: "Un operando, una operación aritmética o un término entre paréntesis.",
      errors: [
        "Dejar un operador sin operando.",
        "Usar comparadores dentro de un término.",
        "Escribir (a + b) * c: la gramática estricta no deriva esa precedencia."
      ],
      notes: [
        "(a + b) * c se acepta como equivalencia Java con el motor extendido.",
        "Los signos unarios + y - también son equivalencia Java."
      ],
      productions: [
        prod(["OPERANDO"], "Un operando", "x"),
        prod(["OPERANDO", "OPERADOR", "TERMINO"], "Operación recursiva", "a + b * c"),
        prod(["PARIZQ", "TERMINO", "PARDER"], "Término agrupado", "(a + b)")
      ]
    },
    {
      name: "OPERADOR",
      title: "Operador aritmético",
      family: "Léxico",
      summary: "Suma, resta, producto o división.",
      scope: "Cuatro alternativas: MAS, MENOS, POR o DIVISION.",
      expected: "+ , - , * o /.",
      errors: [
        "Usar %: el módulo no existe en la gramática.",
        "Usar +=, -=, *= o /=: son asignaciones compuestas, no OPERADOR."
      ],
      notes: [
        "Los operadores compuestos se representan con terminales propios.",
        "El operador aparece en TERMINO y en CONDICION a través de sus términos."
      ],
      productions: [
        prod(["MAS"], "Suma", "+"),
        prod(["MENOS"], "Resta", "-"),
        prod(["POR"], "Producto", "*"),
        prod(["DIVISION"], "División", "/")
      ]
    },
    {
      name: "LISTADO",
      title: "Lista de identificadores",
      family: "Estructura",
      summary: "Uno o varios identificadores separados por comas.",
      scope: "IDENTIFICADOR, o IDENTIFICADOR COMA LISTADO (recursión a la derecha).",
      expected: "Uno o más identificadores separados por comas.",
      errors: [
        "Dejar una coma final.",
        "Incluir tipos o valores en la lista.",
        "Separar con punto y coma."
      ],
      notes: [
        "Se usa en la declaración sin inicializador: double a, b, c;",
        "No incluye inicializadores individuales."
      ],
      productions: [
        prod(["IDENTIFICADOR"], "Un identificador", "a"),
        prod(["IDENTIFICADOR", "COMA", "LISTADO"], "Identificador y continuación", "a, b, c")
      ]
    },
    {
      name: "COMPARADOR",
      title: "Comparador",
      family: "Léxico",
      summary: "Los seis operadores de comparación del lenguaje.",
      scope:
        "IGUAL, DISTINTO, MAYORIGUAL, MENORIGUAL, MAYOR o MENOR. No se incluye <> en la gramática escrita, pero el lexer del compilador lo acepta como DISTINTO.",
      expected: "== , != , >= , <= , > o <.",
      errors: [
        "Usar = en lugar de ==.",
        "Usar => o =<.",
        "Usar <> si se desea estricta fidelidad: el compilador lo acepta, pero no está en sintaxis.txt."
      ],
      notes: [
        "El entrenador acepta <> como equivalencia del lexer del compilador.",
        "Los comparadores solo aparecen dentro de CONDICION."
      ],
      productions: [
        prod(["IGUAL"], "Igual", "=="),
        prod(["DISTINTO"], "Distinto", "!="),
        prod(["MAYORIGUAL"], "Mayor o igual", ">="),
        prod(["MENORIGUAL"], "Menor o igual", "<="),
        prod(["MAYOR"], "Mayor", ">"),
        prod(["MENOR"], "Menor", "<")
      ]
    },
    {
      name: "LEER",
      title: "Lectura",
      family: "Entrada y salida",
      summary: "Lee un valor hacia un identificador.",
      scope:
        "Forma de la gramática: read IDENTIFICADOR;. Equivalencia Java: id = scanner.nextLong();, nextDouble() o nextInt().",
      expected: "read IDENTIFICADOR; o una llamada Scanner equivalente.",
      errors: [
        "Omitir el identificador de destino.",
        "Escribir read( ) sin variable.",
        "Usar una cadena o un literal como destino."
      ],
      notes: [
        "La forma directa refleja el terminal READ de la gramática.",
        "La forma Scanner se marca como equivalencia Java, no como gramática estricta."
      ],
      productions: [
        prod(["READ", "IDENTIFICADOR"], "Lectura directa", "read x;", {
          detail: "La gramática omite el paréntesis: read IDENTIFICADOR;.",
          javaEquivalent: "x = scanner.nextLong();"
        })
      ]
    },
    {
      name: "ESCRIBIR",
      title: "Escritura",
      family: "Entrada y salida",
      summary: "Escribe un término en la salida.",
      scope:
        "Forma de la gramática: write TERMINO;. Equivalencia Java: System.out.println(TERMINO); o System.out.print(TERMINO);.",
      expected: "write TERMINO; o una llamada System.out equivalente.",
      errors: [
        "Dejar write sin término.",
        "Escribir System.out.println sin paréntesis o sin punto y coma.",
        "Usar una cadena literal: la gramática no incluye cadenas."
      ],
      notes: [
        "La forma directa usa el terminal WRITE.",
        "La forma System.out se marca como equivalencia Java."
      ],
      productions: [
        prod(["WRITE", "TERMINO"], "Escritura directa", "write x + 1;", {
          detail: "La gramática escribe WRITE seguido de un término.",
          javaEquivalent: "System.out.println(x + 1);"
        })
      ]
    },
    {
      name: "OPERANDO",
      title: "Operando",
      family: "Expresiones",
      summary: "Un número o un identificador.",
      scope: "NUMERO o IDENTIFICADOR. No incluye llamadas a funciones ni cadenas.",
      expected: "Un literal numérico o un identificador.",
      errors: [
        "Usar una cadena de texto.",
        "Escribir una llamada como calcular(x) en lugar de un operando simple.",
        "Dejar el operando vacío."
      ],
      notes: [
        "Un identificador puede ser cualquier nombre Java válido; el compilador original exige un guion bajo inicial.",
        "Los números se dividen en NUMERO_LONG y NUMERO_DOUBLE."
      ],
      productions: [
        prod(["NUMERO"], "Un número", "10"),
        prod(["IDENTIFICADOR"], "Un identificador", "contador")
      ]
    },
    {
      name: "TIPO",
      title: "Tipo de dato",
      family: "Léxico",
      summary: "Los dos tipos del lenguaje: double y long.",
      scope: "Dos alternativas: DOUBLE o LONG. No existen int, float, char ni boolean.",
      expected: "long o double.",
      errors: [
        "Usar int, float, char o boolean.",
        "Escribir el tipo con mayúsculas.",
        "Confundir el tipo con el valor literal."
      ],
      notes: [
        "El tipo siempre inicia una DECLARACION.",
        "El lexer original reconoce las palabras long y double."
      ],
      productions: [
        prod(["DOUBLE"], "Double", "double"),
        prod(["LONG"], "Long", "long")
      ]
    },
    {
      name: "SIBUCLE",
      title: "If dentro de bucle",
      family: "Bucles",
      summary: "Condicional dentro de un while que puede contener break/continue o una rama else.",
      scope:
        "Se valida dentro de un while. Tiene seis alternativas: if con ORACION o CONTROL, con bloque, y las mismas tres con SINOBUCLE.",
      expected:
        "Un if dentro de un while, con cuerpo simple, control o bloque; puede llevar else de bucle.",
      errors: [
        "Escribir un if fuera de un while: esa es la regla SI.",
        "Usar break o continue en el cuerpo de un if de bucle sin contexto de while.",
        "Abrir un bloque vacío o dejar el else incompleto."
      ],
      notes: [
        "Las seis producciones de SIBUCLE son el corazón de este cuaderno.",
        "SIBUCLE es la versión de SI que reconoce CONTROL dentro del bucle.",
        "La gramática no distingue las producciones 1–3 de SI más que por el contexto."
      ],
      productions: [
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION"], "If de bucle con oración", "while (x < 10) {\n    if (x == 1)\n        x++;\n}", {
          focus: "if (x == 1)\n        x++;",
          detail: "Caso 1: cuerpo simple que no usa control."
        }),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "CONTROL"], "If de bucle con control", "while (x < 10) {\n    if (x == 2)\n        continue;\n}", {
          focus: "if (x == 2)\n        continue;",
          detail: "Caso 2: el cuerpo es break; o continue;."
        }),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER"], "If de bucle con bloque", "while (x < 10) {\n    if (x == 3) {\n        x += 2;\n        continue;\n    }\n}", {
          focus: "if (x == 3) {\n        x += 2;\n        continue;\n    }",
          detail: "Caso 3: bloque de bucle con una secuencia."
        }),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "ORACION", "SINOBUCLE"], "If de bucle con else simple", "while (x < 10) {\n    if (x == 4)\n        x++;\n    else\n        x += 2;\n}", {
          focus: "if (x == 4)\n        x++;\n    else\n        x += 2;",
          detail: "Caso 4: cuerpo simple y else de bucle."
        }),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "CONTROL", "SINOBUCLE"], "If de bucle con control y else", "while (x < 10) {\n    if (x == 5)\n        continue;\n    else\n        break;\n}", {
          focus: "if (x == 5)\n        continue;\n    else\n        break;",
          detail: "Caso 5: control en el cuerpo y control en el else."
        }),
        prod(["IF", "PARIZQ", "CONDICION", "PARDER", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER", "SINOBUCLE"], "If de bucle con bloque y else", "while (x < 10) {\n    if (x == 6) {\n        x++;\n        continue;\n    } else {\n        x = 0;\n        break;\n    }\n}", {
          focus: "if (x == 6) {\n        x++;\n        continue;\n    } else {\n        x = 0;\n        break;\n    }",
          detail: "Caso 6: bloque de bucle y else en bloque."
        })
      ]
    },
    {
      name: "SINOBUCLE",
      title: "Else dentro de bucle",
      family: "Bucles",
      summary: "Rama else de un if dentro de un while, con posibilidad de control.",
      scope:
        "Se valida dentro de un while. Tres alternativas: else ORACION, else CONTROL o else { BLOQUEBUCLE }.",
      expected:
        "Una cláusula else dentro de un if dentro de un while, con oración, control o bloque.",
      errors: [
        "Usar un else fuera de un while: esa es la regla SINO.",
        "Dejar else sin cuerpo.",
        "Usar break o continue en un else que no pertenece a un bucle."
      ],
      notes: [
        "SINOBUCLE solo aparece dentro de SIBUCLE.",
        "Se valida extrayendo la rama else del if dentro del while.",
        "La diferencia con SINO es el contexto de bucle y la admisión de CONTROL."
      ],
      productions: [
        prod(["ELSE", "ORACION"], "Else de bucle con oración", "while (x < 10) {\n    if (x == 1)\n        x++;\n    else\n        x += 2;\n}", {
          focus: "else\n        x += 2;",
          detail: "Caso 1: el else ejecuta una oración simple."
        }),
        prod(["ELSE", "CONTROL"], "Else de bucle con control", "while (x < 10) {\n    if (x == 2)\n        x++;\n    else\n        break;\n}", {
          focus: "else\n        break;",
          detail: "Caso 2: el else ejecuta break o continue."
        }),
        prod(["ELSE", "LLAVEIZQ", "BLOQUEBUCLE", "LLAVEDER"], "Else de bucle con bloque", "while (x < 10) {\n    if (x == 3) {\n        x++;\n        continue;\n    } else {\n        x = 0;\n        break;\n    }\n}", {
          focus: "else {\n        x = 0;\n        break;\n    }",
          detail: "Caso 3: el else contiene un bloque de bucle."
        })
      ]
    }
  ];

  /* ---------- Derivados del catálogo ---------- */

  const FAMILY_CLASS = {
    Estructura: "family-control",
    Control: "family-loops",
    Bucles: "family-loops",
    Expresiones: "family-expressions",
    Léxico: "family-lexical",
    "Entrada y salida": "family-io"
  };

  const QUIZ_CASES = [];

  RULES.forEach((rule, ruleIndex) => {
    rule.index = ruleIndex + 1;
    rule.familyClass = FAMILY_CLASS[rule.family] || "rule-accent";
    rule.productionCount = rule.productions.length;
    rule.syntax =
      rule.name +
      " ::= " +
      rule.productions.map((p) => p.rhs.join(" ")).join(" | ");
    rule.productions.forEach((p, productionIndex) => {
      p.id = rule.name + "-" + (productionIndex + 1);
      p.rule = rule.name;
      p.index = productionIndex + 1;
      p.count = rule.productions.length;
      p.syntax = p.rhs.join(" ");
      p.javaEquivalent = p.javaEquivalent || null;
      const item = {
        id: p.id,
        rule: rule.name,
        ruleTitle: rule.title,
        family: rule.family,
        familyClass: rule.familyClass,
        rhs: p.rhs.slice(),
        syntax: p.syntax,
        label: p.label,
        detail: p.detail || "",
        code: p.java,
        focus: p.focus || "",
        javaEquivalent: p.javaEquivalent,
        contextNote: p.contextNote || ""
      };
      QUIZ_CASES.push(item);
      p.quizCase = item;
    });
  });

  const RULE_MAP = Object.fromEntries(RULES.map((r) => [r.name, r]));
  const TERMINALS = {
    DISTINTO: { lexeme: "!=", title: "distinto", group: "Comparador" },
    ASIGNADOR: { lexeme: "=", title: "asignador", group: "Asignación" },
    IGUAL: { lexeme: "==", title: "igual", group: "Comparador" },
    MENOSNUMERO: { lexeme: "-=", title: "resta compuesta", group: "Asignación" },
    MENORIGUAL: { lexeme: "<=", title: "menor o igual", group: "Comparador" },
    MASNUMERO: { lexeme: "+=", title: "suma compuesta", group: "Asignación" },
    MAYORIGUAL: { lexeme: ">=", title: "mayor o igual", group: "Comparador" },
    MASUNO: { lexeme: "++", title: "incremento", group: "Asignación" },
    MENOSUNO: { lexeme: "--", title: "decremento", group: "Asignación" },
    DIVISION: { lexeme: "/", title: "división", group: "Operador" },
    DIVIDIDONUMERO: { lexeme: "/=", title: "división compuesta", group: "Asignación" },
    POR: { lexeme: "*", title: "producto", group: "Operador" },
    PORNUMERO: { lexeme: "*=", title: "producto compuesto", group: "Asignación" },
    MAS: { lexeme: "+", title: "más", group: "Operador" },
    MENOS: { lexeme: "-", title: "menos", group: "Operador" },
    MAYOR: { lexeme: ">", title: "mayor", group: "Comparador" },
    MENOR: { lexeme: "<", title: "menor", group: "Comparador" },
    IDENTIFICADOR: { lexeme: "nombre", title: "identificador", group: "Léxico" },
    LONG: { lexeme: "long", title: "palabra clave long", group: "Tipo" },
    DOUBLE: { lexeme: "double", title: "palabra clave double", group: "Tipo" },
    IF: { lexeme: "if", title: "palabra clave if", group: "Control" },
    ELSE: { lexeme: "else", title: "palabra clave else", group: "Control" },
    WHILE: { lexeme: "while", title: "palabra clave while", group: "Bucle" },
    BREAK: { lexeme: "break", title: "palabra clave break", group: "Bucle" },
    CONTINUE: { lexeme: "continue", title: "palabra clave continue", group: "Bucle" },
    READ: { lexeme: "read", title: "palabra clave read", group: "E/S" },
    WRITE: { lexeme: "write", title: "palabra clave write", group: "E/S" },
    PARIZQ: { lexeme: "(", title: "paréntesis izquierdo", group: "Delimitador" },
    PARDER: { lexeme: ")", title: "paréntesis derecho", group: "Delimitador" },
    LLAVEIZQ: { lexeme: "{", title: "llave izquierda", group: "Delimitador" },
    LLAVEDER: { lexeme: "}", title: "llave derecha", group: "Delimitador" },
    PYCOMA: { lexeme: ";", title: "punto y coma", group: "Delimitador" },
    COMA: { lexeme: ",", title: "coma", group: "Delimitador" },
    AND: { lexeme: "&&", title: "and lógico", group: "Lógico" },
    OR: { lexeme: "||", title: "or lógico", group: "Lógico" },
    NUMERO_LONG: { lexeme: "42L", title: "número long", group: "Léxico" },
    NUMERO_DOUBLE: { lexeme: "3.14", title: "número double", group: "Léxico" }
  };

  const FAMILIES = ["Todas", "Estructura", "Control", "Bucles", "Expresiones", "Léxico", "Entrada y salida"];

  const SUPPORT_RULES = [
    {
      name: "ORACION",
      derived: true,
      text: "ORACION ::= INSTRUCCION | SI | MIENTRAS",
      note:
        "No aparece definida en sintaxis.txt, pero SI, SINO, MIENTRAS y BLOQUEBUCLE la usan. Es la categoría que combina sentencias simples y estructuras de control."
    },
    {
      name: "SECUENCIA",
      derived: true,
      text: "SECUENCIA ::= ORACION SECUENCIA | ORACION",
      note:
        "Tampoco está definida explícitamente. Se interpreta como una o más oraciones dentro de un bloque. No se acepta un bloque vacío."
    }
  ];

  const AUDIT_ITEMS = [
    {
      title: "SECUENCIA y ORACION no están declaradas en sintaxis.txt",
      text:
        "Aparecen en los lados derechos de SI, SINO, MIENTRAS y BLOQUEBUCLE, pero no tienen producción propia. El motor las incorpora como reglas de apoyo: ORACION combina instrucción, if y while; SECUENCIA exige una o más oraciones."
    },
    {
      title: "BLOQUEBUCLE no tiene caso base escrito",
      text:
        "Las cuatro producciones son recursivas a la derecha y ninguna termina la secuencia. La interpretación implementada es “una o más sentencias”. El motor añade épsilon solo para reconocer la secuencia, sin alterar la regla mostrada en el catálogo."
    },
    {
      title: "SIBUCLE se solapa con SI y SINOBUCLE con SINO",
      text:
        "Las producciones sin control son idénticas a SI; la diferencia real es el contexto de un while y la posibilidad de break/continue. El validador exige contexto de bucle para SIBUCLE y SINOBUCLE, y lo explica en la retroalimentación."
    },
    {
      title: "Los identificadores del compilador no son idénticos a Java",
      text:
        "AnalizadorLexico.java exige un guion bajo inicial y luego letras (por ejemplo _a). El cuaderno acepta identificadores Java estándar para no rechazar variantes válidas, y documenta esta diferencia de alcance."
    },
    {
      title: "DISTINTO también acepta <> en el lexer",
      text:
        "Además de !=, el analizador léxico del compilador reconoce <>. El entrenador lo acepta como equivalencia del lexer, pero la gramática escrita conserva DISTINTO y sus alternativas originales."
    },
    {
      title: "else if sí es válido en la gramática",
      text:
        "SINO ::= ELSE ORACION y ORACION incluye SI, por lo que else if se deriva correctamente. El entrenador anterior lo rechazaba por un recorrido rígido; el nuevo motor lo acepta."
    },
    {
      title: "La validación es sintáctica, no semántica",
      text:
        "El cuaderno comprueba la forma de las producciones. No verifica que una variable haya sido declarada antes de usarse ni los tipos de las expresiones; eso corresponde al análisis semántico del compilador."
    }
  ];

  const IDENTIFY_CASES = [
    { rule: "DECLARACION", code: "long total = 10;", note: "La forma más específica es una declaración; también podría verse como INSTRUCCION." },
    { rule: "ASIGNACION", code: "total += 5;", note: "Operador compuesto sobre un identificador." },
    { rule: "SI", code: "if (a > 0) {\n    a += 1;\n}", note: "If fuera de un bucle, sin break ni continue." },
    { rule: "SINO", code: "if (a > 0)\n    a += 1;\nelse\n    a = 0;", focus: "else\n    a = 0;", note: "La rama else fuera de un bucle pertenece a SINO." },
    { rule: "MIENTRAS", code: "while (x < 10) {\n    x++;\n}", note: "Bucle con cuerpo en bloque." },
    { rule: "CONTROL", code: "continue;", note: "Control de una iteración." },
    { rule: "CONDICION", code: "a < b && c != d", note: "Comparaciones combinadas con un operador lógico." },
    { rule: "NUMERO", code: "3.14", note: "Literal decimal; la regla más específica es NUMERO." },
    { rule: "OY", code: "&&", note: "Operador lógico." },
    { rule: "TERMINO", code: "a + b * c", note: "Expresión aritmética recursiva." },
    { rule: "OPERADOR", code: "*", note: "Producto." },
    { rule: "LISTADO", code: "a, b, c", note: "Identificadores separados por comas." },
    { rule: "COMPARADOR", code: ">=", note: "Mayor o igual." },
    { rule: "LEER", code: "read x;", note: "Lectura en la forma de la gramática." },
    { rule: "ESCRIBIR", code: "write x + 1;", note: "Escritura de un término." },
    { rule: "TIPO", code: "long", note: "Tipo long." },
    {
      rule: "SIBUCLE",
      code: "while (x < 10) {\n    if (x == 1) {\n        x++;\n        continue;\n    }\n}",
      focus: "if (x == 1) {\n        x++;\n        continue;\n    }",
      note: "If con continue dentro de un while: SIBUCLE."
    },
    {
      rule: "SINOBUCLE",
      code: "while (x < 10) {\n    if (x == 2)\n        x++;\n    else\n        break;\n}",
      focus: "else\n        break;",
      note: "Else con break dentro de un while: SINOBUCLE."
    }
  ];

  CFA.prod = prod;
  CFA.RULES = RULES;
  CFA.FAMILY_CLASS = FAMILY_CLASS;
  CFA.RULE_MAP = RULE_MAP;
  CFA.TERMINALS = TERMINALS;
  CFA.FAMILIES = FAMILIES;
  CFA.SUPPORT_RULES = SUPPORT_RULES;
  CFA.AUDIT_ITEMS = AUDIT_ITEMS;
  CFA.QUIZ_CASES = QUIZ_CASES;
  CFA.IDENTIFY_CASES = IDENTIFY_CASES;
  CFA.SIBUCLE_CASES = (RULE_MAP.SIBUCLE ? RULE_MAP.SIBUCLE.productions.map((p) => p.quizCase) : []);
  CFA.PRODUCTION_COUNT = QUIZ_CASES.length;
  CFA.TERMINAL_COUNT = Object.keys(TERMINALS).length;

  CFA.ruleSummary = function (name) {
    const rule = RULE_MAP[name];
    return rule ? rule.expected : "Una producción válida de " + name + ".";
  };

  CFA.ruleClass = function (name) {
    const rule = RULE_MAP[name];
    return rule ? rule.familyClass : "rule-accent";
  };

  CFA.decorateRhs = function (rhs) {
    return rhs
      .map((symbol) =>
        Object.prototype.hasOwnProperty.call(TERMINALS, symbol)
          ? '<span class="nt">' + symbol + "</span>"
          : symbol
      )
      .join(" ");
  };
})();
