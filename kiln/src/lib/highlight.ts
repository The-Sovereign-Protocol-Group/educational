export type TokenType = "kw" | "str" | "num" | "com" | "fn" | "type" | "builtin" | "punct" | "prop" | "plain";
export interface Token {
  t: TokenType;
  text: string;
}

const JS_KEYWORDS = new Set(
  "async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch throw try typeof var void while with yield".split(" "),
);
const TS_KEYWORDS = new Set(
  "interface type enum implements namespace declare readonly public private protected abstract keyof as is satisfies infer unknown never any".split(" "),
);
const BUILTINS = new Set(
  "console Math Object Array Promise Map Set WeakMap WeakSet JSON Number String Boolean Date Error TypeError RangeError SyntaxError Symbol RegExp BigInt performance setTimeout clearTimeout setInterval clearInterval queueMicrotask Infinity NaN undefined null true false this globalThis Uint8Array Float64Array Int32Array".split(" "),
);
const TS_TYPES = new Set("string number boolean void object symbol bigint".split(" "));

const RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(0[xX][\da-fA-F_]+n?|\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?\b)|([A-Za-z_$#][\w$]*)|([{}()[\];,.<>+\-*/%=!&|?:^~@]+)|(\s+)|([\s\S])/g;

export function tokenize(code: string, typescript: boolean): Token[] {
  const out: Token[] = [];
  const re = new RegExp(RE.source, "g");
  let prev = "";
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    const [text, com, str, num, ident, punct, space] = m;
    if (com) out.push({ t: "com", text });
    else if (str) {
      out.push({ t: "str", text });
      prev = "str";
    } else if (num) {
      out.push({ t: "num", text });
      prev = "num";
    } else if (ident) {
      let j = re.lastIndex;
      while (code[j] === " ") j++;
      const callLike = code[j] === "(";
      let t: TokenType = "plain";
      if (prev === ".") t = callLike ? "fn" : "prop";
      else if (JS_KEYWORDS.has(ident) || (typescript && TS_KEYWORDS.has(ident))) t = "kw";
      else if (BUILTINS.has(ident)) t = "builtin";
      else if (typescript && TS_TYPES.has(ident)) t = "type";
      else if (callLike) t = "fn";
      else if (/^[A-Z][A-Za-z0-9]*$/.test(ident) && ident.length > 1) t = "type";
      out.push({ t, text });
      prev = ident;
    } else if (punct) {
      out.push({ t: "punct", text });
      prev = /(?:[^.]|^)\.$/.test(text) ? "." : text;
    } else if (space) {
      out.push({ t: "plain", text });
    } else {
      out.push({ t: "plain", text });
    }
  }
  return out;
}
