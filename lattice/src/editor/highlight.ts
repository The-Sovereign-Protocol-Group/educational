import type { Lang } from "@/types";

export interface Token {
  text: string;
  cls: string;
}

const KW: Record<Lang, string> = {
  js: "break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return super switch this throw try typeof var void while with yield async await static get set null undefined true false from",
  ts: "break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return super switch this throw try typeof var void while with yield async await static get set null undefined true false from interface type enum implements namespace declare abstract readonly public private protected as keyof infer is satisfies",
  py: "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield None True False match case",
  rs: "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while",
};

const BUILTIN: Record<Lang, string> = {
  js: "console Math JSON Object Array Map Set Promise Number String Boolean Date Error RegExp Symbol parseInt parseFloat Infinity NaN performance setTimeout structuredClone",
  ts: "console Math JSON Object Array Map Set Promise Number String Boolean Date Error RegExp Symbol parseInt parseFloat Infinity NaN performance setTimeout structuredClone number string boolean any unknown never object symbol bigint Record Partial Readonly Pick Omit",
  py: "print len range int str float bool list dict set tuple enumerate zip sum min max abs sorted map filter isinstance type open sys self cls super float",
  rs: "i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str Some None Ok Err",
};

const sets: Partial<Record<string, Set<string>>> = {};
const getSet = (kind: "kw" | "bi", lang: Lang) => (sets[kind + lang] ??= new Set((kind === "kw" ? KW : BUILTIN)[lang].split(" ")));

type Rule = [string, RegExp];
const rulesCache: Partial<Record<Lang, Rule[]>> = {};

function rules(lang: Lang): Rule[] {
  if (rulesCache[lang]) return rulesCache[lang]!;
  const num: Rule = ["tok-num", /(?:0x[\da-fA-F_]+|0b[01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)(?:[iu](?:8|16|32|64|128|size)|f(?:32|64)|n)?/y];
  const ident: Rule = ["id", /[A-Za-z_$][\w$]*/y];
  let r: Rule[];
  if (lang === "py") {
    r = [
      ["tok-com", /#[^\n]*/y],
      ["tok-str", /(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)/y],
      ["tok-dec", /@[A-Za-z_][\w.]*/y],
      num,
      ident,
    ];
  } else if (lang === "rs") {
    r = [
      ["tok-com", /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
      ["tok-str", /"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\\n])'/y],
      ["tok-lt", /'[a-zA-Z_]\w*/y],
      ["tok-dec", /#!?\[[^\]\n]*\]/y],
      num,
      ident,
    ];
  } else {
    r = [
      ["tok-com", /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
      ["tok-str", /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?/y],
      num,
      ident,
    ];
  }
  return (rulesCache[lang] = r);
}

export function tokenize(code: string, lang: Lang): Token[] {
  const out: Token[] = [];
  const push = (text: string, cls: string) => {
    const last = out[out.length - 1];
    if (last && last.cls === cls) last.text += text;
    else out.push({ text, cls });
  };
  const rs = rules(lang);
  const kw = getSet("kw", lang);
  const bi = getSet("bi", lang);
  let i = 0;
  while (i < code.length) {
    let matched = false;
    for (const [cls, re] of rs) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (!m || m[0].length === 0) continue;
      const text = m[0];
      let c = cls;
      if (cls === "id") {
        let j = i + text.length;
        while (code[j] === " ") j++;
        const next = code[j];
        if (kw.has(text)) c = "tok-kw";
        else if (lang === "rs" && code[i + text.length] === "!" && "([{".includes(code[i + text.length + 1] ?? "")) {
          push(text + "!", "tok-mac");
          i += text.length + 1;
          matched = true;
          break;
        } else if (bi.has(text)) c = next === "(" ? "tok-fn" : "tok-bi";
        else if (next === "(") c = "tok-fn";
        else if (/^[A-Z][a-z0-9]/.test(text) || (lang === "rs" && /^[A-Z]/.test(text) && text.length > 1 && /[a-z]/.test(text))) c = "tok-ty";
        else c = "";
      }
      push(text, c);
      i += text.length;
      matched = true;
      break;
    }
    if (!matched) {
      push(code[i], "");
      i++;
    }
  }
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function highlightHtml(code: string, lang: Lang): string {
  return tokenize(code, lang)
    .map((t) => (t.cls ? `<span class="${t.cls}">${esc(t.text)}</span>` : esc(t.text)))
    .join("");
}

export const escapeHtml = esc;

export const TOKEN_COLORS = {
  kw: "#c4a7ff",
  str: "#8be9b0",
  num: "#ffb86b",
  com: "#667489",
  fn: "#7cc4ff",
  ty: "#ffd479",
  bi: "#ff9ec1",
  mac: "#7cc4ff",
  dec: "#ffd479",
  lt: "#ffb86b",
};

export const TOKEN_CSS = Object.entries(TOKEN_COLORS)
  .map(([k, v]) => `.tok-${k}{color:${v}}`)
  .join("") + ".tok-com{font-style:italic}";
