"""Text cleaning, watermark removal, ligature repair, and OCR normalization helpers."""

import re

# Map Private Use Area / symbol bullets and ligature glyphs to standard Unicode
CHAR_TRANSLATIONS = str.maketrans({
    "\ufb00": "ff",
    "\ufb01": "fi",
    "\ufb02": "fl",
    "\ufb03": "ffi",
    "\ufb04": "ffl",
    "\ufb05": "ft",
    "\ufb06": "st",
    "\u01b1": "fi",
    "\u01b2": "fl",
    "\u01af": "ffl",
    "\uf0b7": "•",
    "\uf0a7": "•",
    "\uf0d7": "•",
    "\uf0da": "•",
    "\uf076": "•",
    "\uf0fc": "✓",
    "\uf0e0": "→",
    "\u2711": "•",
    "\u2756": "•",
    "\u2981": "•",
    "\u25cf": "•",
    "\u25cb": "◦",
    "\u25a0": "•",
    "\u2010": "-",
    "\u2011": "-",
    "\u2212": "-",
    "\u2043": "-",
    "\u00a0": " ",
    # Cyrillic homoglyphs from Vision OCR on uppercase letters
    "\u0410": "A",
    "\u0412": "B",
    "\u0415": "E",
    "\u041a": "K",
    "\u041c": "M",
    "\u041d": "H",
    "\u041e": "O",
    "\u0420": "P",
    "\u0421": "C",
    "\u0422": "T",
    "\u0425": "X",
})

# Space-split ligature phrases where PDFKit dropped ff/fi/fl/ffi/ffl into a space
LIGATURE_PHRASE_REPLACEMENTS = [
    (re.compile(r"\b([Dd])i\s+er(ence|ences|ent|ently|entiate|entiated|entiating|entiation|s)\b"), r"\1iffer\2"),
    (re.compile(r"\b([Dd])i\s+cult(y|ies)?\b"), r"\1ifficult\2"),
    (re.compile(r"\b([Ee])\s+cient(ly)?\b"), r"\1fficient\2"),
    (re.compile(r"\b([Ee])\s+cienc(y|ies)\b"), r"\1fficienc\2"),
    (re.compile(r"\b([Ii])ne\s+cient(ly)?\b"), r"\1nefficient\2"),
    (re.compile(r"\b([Ee])\s+ect(s|ive|ively|iveness)?\b"), r"\1ffect\2"),
    (re.compile(r"\b([Aa])\s+ect(s|ed|ing)?\b"), r"\1ffect\2"),
    (re.compile(r"\b([Ss])peci\s+c(ally)?\b"), r"\1pecific\2"),
    (re.compile(r"\b([Ss])peci\s+(ed|es|ying|cation|cations)\b"), r"\1pecifi\2"),
    (re.compile(r"\b([Ss])igni\s+cant(ly)?\b"), r"\1ignificant\2"),
    (re.compile(r"\b([Cc])on\s+gur(e|ed|es|ing|ation|ations)\b"), r"\1onfigur\2"),
    (re.compile(r"\b([Cc])on\s+rm(s|ed|ing|ation)?\b"), r"\1onfirm\2"),
    (re.compile(r"\b([Cc])on\s+ict(s|ed|ing)?\b"), r"\1onflict\2"),
    (re.compile(r"\b([Cc])on\s+den(ce|t|tial)\b"), r"\1onfiden\2"),
    (re.compile(r"\b([Ii])n\s+nite(ly)?\b"), r"\1nfinite\2"),
    (re.compile(r"\b([Dd])e\s+n(e|ed|es|ing|ition|itions|ite|itely)\b"), r"\1efin\2"),
    (re.compile(r"\b([Rr])e\s+n(e|ed|es|ing|ement)\b"), r"\1efin\2"),
    (re.compile(r"\b([Pp])er\s+orm(s|ed|ing|ance)?\b"), r"\1erform\2"),
    (re.compile(r"\b([Tt])rans\s+orm(s|ed|ing|ation|ations)?\b"), r"\1ransform\2"),
    (re.compile(r"\b([Pp])ro\s+l(e|es|ing)\b"), r"\1rofil\2"),
    (re.compile(r"\b([Ff])l?\s*ow(s|ed|ing)?\b(?=chart)", re.I), r"flow\2"),
    (re.compile(r"\b([Ww])ork\s+ow(s)?\b"), r"\1orkflow\2"),
    (re.compile(r"\b([Dd])ata\s+ow\b"), r"\1ataflow"),
    (re.compile(r"\b([Oo])ver\s+ow(s|ed|ing)?\b"), r"\1verflow\2"),
    (re.compile(r"\b([Ff])l?oating\b"), None),  # skip
    (re.compile(r"\b([Oo])\s+at(ing)?\b"), r"\1ffloat\2"),
    (re.compile(r"\b([Ff])\s+atten(s|ed|ing)?\b"), r"\1latten\2"),
    (re.compile(r"\b([Rr])e\s+ect(s|ed|ing|ion)?\b"), r"\1eflect\2"),
    (re.compile(r"\b([Ff])lexib(le|ility)\b"), None),
    (re.compile(r"\b([Ff])\s+exib(le|ility)\b"), r"\1lexib\2"),
    (re.compile(r"\b([Bb])ene\s+t(s|ed|ing|cial)?\b"), r"\1enefit\2"),
    (re.compile(r"\b([Ii])denti\s+(ed|es|y|ying|cation)\b"), r"\1dentifi\2"),
    (re.compile(r"\b([Mm])odi\s+(ed|es|y|ying|cation|cations)\b"), r"\1odifi\2"),
    (re.compile(r"\b([Nn])oti\s+(ed|es|y|ying|cation|cations)\b"), r"\1otifi\2"),
    (re.compile(r"\b([Cc])lassi\s+(ed|es|y|ying|cation|cations)\b"), r"\1lassifi\2"),
    (re.compile(r"\b([Vv])eri\s+(ed|es|y|ying|cation)\b"), r"\1erifi\2"),
    (re.compile(r"\b([Ss])impli\s+(ed|es|y|ying|cation)\b"), r"\1implifi\2"),
    (re.compile(r"\b([Uu])ni\s+(ed|es|y|ying|cation)\b"), r"\1nifi\2"),
    (re.compile(r"\b([Qq])uali\s+(ed|es|y|ying|cation)\b"), r"\1ualifi\2"),
    (re.compile(r"\b([Ss])atis\s+(ed|es|y|ying)\b"), r"\1atisfi\2"),
    (re.compile(r"\b([Ff])il?\s+lter(s|ed|ing)?\b"), r"\1ilter\2"),
    (re.compile(r"\b([Ff])\s+lter(s|ed|ing)?\b"), r"\1ilter\2"),
    (re.compile(r"\b([Oo])\s+line\b"), r"\1ffline"),
    (re.compile(r"\b([Oo])\s+set(s|ting)?\b"), r"\1ffset\2"),
    (re.compile(r"\b([Bb])u\s+er(s|ed|ing)?\b"), r"\1uffer\2"),
    (re.compile(r"\b([Ss])u\s+x(es)?\b"), r"\1uffix\2"),
    (re.compile(r"\b([Tt])ra\s+c\b"), r"\1raffic"),
    (re.compile(r"\b([Mm])ulti\s+(evel|ne)\b"), None),
    # Standalone lost leading fi-/fl- tokens preceded by space/start
    (re.compile(r"(?<=\s)\brst\b"), "first"),
    (re.compile(r"^rst\b"), "first"),
    (re.compile(r"(?<=\s)\bRst\b"), "First"),
    (re.compile(r"\b(the|to|a|an|my|your|this|that|each|any|CSV|JSON|Parquet|source|input|output|log|Remove|open|read|write|load)\s+le(s)?\b"), r"\1 file\2"),
    (re.compile(r"\b(to|can|will|must|should|would|help|easily|recursively|quickly)\s+nd(s|ing)?\b"), r"\1 find\2"),
    (re.compile(r"\b(to|can|will|must|how\s+to)\s+lter(s|ed|ing)?\b"), r"\1 filter\2"),
    (re.compile(r"\b(to|can|will|need\s+to|try\s+to)\s+x(es|ed|ing)?\b"), r"\1 fix\2"),
    # Dropped 'ti'/'ff'/'ft' glyphs observed in tabular & DataCamp cheatsheets
    (re.compile(r"\bAltera\s?ons\b"), "Alterations"),
    (re.compile(r"\bInterac\s?vely\b"), "Interactively"),
    (re.compile(r"\binterac\s?ve\b"), "interactive"),
    (re.compile(r"\bInterac\s?ve\b"), "Interactive"),
    (re.compile(r"\bexis\s?ng\b"), "existing"),
    (re.compile(r"\bOpera\s?ons\b"), "Operations"),
    (re.compile(r"\bopera\s?ons\b"), "operations"),
    (re.compile(r"\bopera\s?ng\b"), "operating"),
    (re.compile(r"\bFunc\s?ons\b"), "Functions"),
    (re.compile(r"\bfunc\s?on(s|al|ality)?\b"), r"function\1"),
    (re.compile(r"\bCondi\s?on(s|al)?\b"), r"Condition\1"),
    (re.compile(r"\bcondi\s?on(s|al|ally)?\b"), r"condition\1"),
    (re.compile(r"\bPar\s?tion(s|ed|ing)?\b"), r"Partition\1"),
    (re.compile(r"\bpar\s?tion(s|ed|ing)?\b"), r"partition\1"),
    (re.compile(r"\b([Cc])omputa\s?on(s|al)?\b"), r"\1omputation\2"),
    (re.compile(r"\b([Cc])ommunica\s?on(s)?\b"), r"\1ommunication\2"),
    (re.compile(r"\b([Ii])nforma\s?on\b"), r"\1nformation"),
    (re.compile(r"\b([Dd])i(?:ff)?er(ent|ence|ences|ently)\b"), None),
    (re.compile(r"\b([Dd])ier(ent|ence|ences|ently)\b"), r"\1iffer\2"),
    (re.compile(r"\boen\b"), "often"),
    (re.compile(r"\bOen\b"), "Often"),
    (re.compile(r"\b([Cc])rea\s?ng\b"), r"\1reating"),
    (re.compile(r"\b([Ss])e\s?ng(s)?\b"), r"\1etting\2"),
    (re.compile(r"\b([Gg])e\s?ng\b"), r"\1etting"),
    (re.compile(r"\b([Ww])ri\s?ng\b"), r"\1riting"),
    (re.compile(r"\b([Ss])ele\s?ng\b"), r"\1electing"),
    (re.compile(r"\b([Pp])rin\s?ng\b"), r"\1rinting"),
    (re.compile(r"\b([Ff])orma\s?ng\b"), r"\1ormatting"),
    (re.compile(r"\b([Ii])tera\s?(ng|tion|tions)\b"), r"\1terati\2"),
    (re.compile(r"\b([Ii])ni\s?al(ize|ized|izing|ly)?\b"), r"\1nitial\2"),
    (re.compile(r"\b([Dd])is\s?nct\b"), r"\1istinct"),
    (re.compile(r"\b([Ss])ta\s?s\s?c(s|al)?\b"), r"\1tatistic\2"),
    (re.compile(r"\b([Ss])pecic(s|ally|ation|ations)?\b"), r"\1pecific\2"),
    (re.compile(r"\b([Ii])nnite(ly)?\b"), r"\1nfinite\2"),
    (re.compile(r"\b([Ii])ndenite(ly)?\b"), r"\1ndefinite\2"),
    (re.compile(r"\b([Ff])ilename\b"), None),
    (re.compile(r"\b([Ll])ename(s)?\b"), r"filename\2"),
    (re.compile(r"\blter(s|ed|ing)?\b"), r"filter\1"),
    (re.compile(r"\bLter(s|ed|ing)?\b"), r"Filter\1"),
    (re.compile(r"\.atten\(\)"), ".flatten()"),
    (re.compile(r"\b([Ss])hul(e|ed|es|ing)\b"), r"\1huffl\2"),
    (re.compile(r"\bnancial(ly)?\b"), r"financial\1"),
    (re.compile(r"\b([Ff])l?atten\b"), None),
    (re.compile(r"\batten\b"), "flatten"),
    (re.compile(r"\b([Aa]nd|[Tt]o|[Cc]an|[Ww]ill|[Ss]hould)\s+nd\b"), r"\1 find"),
    (re.compile(r"\bnd\s+(?:all|the|a|an|if|out|unique|common|maximum|minimum|elements|sum|rows|duplicates)\b"), lambda m: "find " + m.group(0).split(None, 1)[1]),
]

WATERMARK_SUBSTRING_RE = re.compile(
    r"(?:"
    r"All rights reserved\.?\s*Personal use only\.?\s*Redistribution or resale is prohibited\s*©?\s*Shubham Wadekar\.?"
    r"|This material is for personal use only\.?\s*No part may be copied,?\s*shared,?\s*resold,?\s*or published[^.\n]*\.?"
    r"|without written permission\.?\s*Unauthorized distribution is strictly prohibited(?:\s+and\s+may\s+result\s+in\s+action\.?)?"
    r"|Unauthorized distribution is strictly prohibited(?:\s+and\s+may\s+result\s+in\s+action\.?)?"
    r"|written permission\.?\s*Unauthorized distribution is strictly prohibited[^.\n]*\.?"
    r"|(?:Wa\s+)?permission\.(?:\s*\[\s*\])?(?:\s*No\s+job\s+outcome\s+is\s+promised\.?)?"
    r"|(?:Wa\s+)?\[\s*\]\s*(?:No\s+job\s+outcome\s+is\s+promised\.?)?"
    r"|For permissions or licensing,\s*contact:\s*(?:\[\s*\]\s*)?"
    r"|Disclaimer:\s*This content is for educational purposes\.?(?:\s*Accuracy is attempted but not guaranteed\.?)?"
    r"|Accuracy is attempted but not guaranteed\.?"
    r"|No guarantee of accuracy or\s+outcome is promised\.?"
    r"|No job outcome is promised\.?"
    r"|\bNo job\b(?=\s*$)"
    r"|Copyright\s*©?\s*Shubham\s+Wadekar\.?(?:\s*All rights reserved\.?)?"
    r"|©\s*Shubham(?:\s+Wadekar)?"
    r"|Shubham\s+Wadekar"
    r"|\b[WN][aä]de(?:k(?:a?r?)?|r)\b"
    r"|shubham\.p\.wadekar@gmail\.com"
    r"|https?://(?:www\.)?linkedin\.com/in/shubham-wadekar\S*"
    r"|\bLinkedIn\s*-\s*https?://(?:www\.)?linkedin\.com/in/shubham\S*"
    r"|\bYou may not reproduce,?\s*distribute,?\s*or monetize this content without prior permission\.?"
    r"|The author is not responsible for any errors or outcomes resulting from its use\.?"
    r"|(?:No\s+)?outcome is promised\.?"
    r")",
    re.IGNORECASE,
)

STANDALONE_BOILERPLATE_RE = re.compile(
    r"^(?:"
    r"[WN][aä]de(?:k(?:a?r?)?|r)\.?"
    r"|BY\s*-\s*"
    r"|Copyright\s*©.*$"
    r"|All rights reserved\.?$"
    r"|Personal use only\.?$"
    r"|Redistribution or resale is prohibited\.?$"
    r"|without prior written consent\.?$"
    r"|written permission\.?$"
    r"|Without written permission\.?$"
    r"|While every effort is made to ensure correctness,?.*$"
    r"|This material is provided as[- ]is.*$"
    r"|No guarantee of accuracy or.*$"
    r"|No job\.?$"
    r"|For permissions or licensing.*$"
    r"|Disclaimer:.*$"
    r"|Table of Contents"
    r"|No\.\s*Questions\s*$"
    r"|No\.No\.\s*QuestionsQuestions"
    r")$",
    re.IGNORECASE,
)


def normalize_chars(text: str) -> str:
    """Translate PUA bullets, ligature glyphs, and non-breaking spaces."""
    if not text:
        return ""
    text = text.translate(CHAR_TRANSLATIONS)
    # Collapse repeated internal spaces ONLY when not inside leading indentation
    return text


def repair_ligatures(text: str) -> str:
    """Repair PDFKit dropped ligatures cleanly without mangling code identifiers."""
    if not text:
        return ""
    for pat, repl in LIGATURE_PHRASE_REPLACEMENTS:
        if repl is None:
            continue
        text = pat.sub(repl, text)
    return text


def strip_watermarks_inline(line: str) -> str:
    """Remove copyright/watermark substrings inline while preserving surrounding content."""
    if not line:
        return ""
    cleaned = WATERMARK_SUBSTRING_RE.sub(" ", line)
    cleaned = re.sub(r"^\s*(?:Wadekar|Wa)\b[:\s-]*", "", cleaned)
    # Preserve leading indentation if caller passes indented string
    m = re.match(r"^(\s*)(.*)$", cleaned, re.S)
    indent, body = m.group(1), m.group(2)
    body = re.sub(r"[ \t]{2,}", " ", body).strip()
    if not body or STANDALONE_BOILERPLATE_RE.match(body):
        return ""
    return f"{indent}{body}" if indent and not body.startswith(indent) else body


def collapse_faux_bold(text: str) -> str:
    """Collapse PDF faux-bold double-printed headings and inline phrase repeats cleanly."""
    t = text.strip()
    t = re.sub(r"\bWINDOW\s+WINDOW\s+FUNCTIONS\b", "SQL WINDOW FUNCTIONS", t)
    # Strip Google-Docs stacked list-number artifact ("1. 2. 3. 4. Describe..." -> "1. Describe...")
    t = re.sub(r"^(?:\d{1,3}\.\s+){3,}(?=[A-Z])", "", t)
    # Collapse repeated inline label tokens: "Output: Output: foo" / "TRUNCATE TRUNCATE:" / "Syntax: Syntax:"
    t = re.sub(r"\b([A-Za-z0-9_/.-]{3,30}:?)\s+\1\b", r"\1", t)
    # Collapse repeated faux-bold inline phrase ("A Database Management System (DBMS) Database Management System (DBMS)")
    t = re.sub(r"\b([A-Z][A-Za-z0-9()/&\- ]{5,65}?)\s+\1\b", r"\1", t)
    # Full line exact double print up to 220 chars: "Foo Bar? Foo Bar?"
    m = re.match(r"^(\d+\.\s+)?(.{4,220}?)\s+\2(?:\s+(.*))?$", t)
    if m and not re.match(r"^[0-9\s]+$", m.group(2)):
        prefix = m.group(1) or ""
        phrase = re.sub(r"^\d+\.\s+", "", m.group(2))
        rest = (" " + m.group(3)) if m.group(3) else ""
        t = f"{prefix}{phrase}{rest}".strip()
    # Truncated faux-bold repeat (e.g. "What is Difference between X? What is Difference betw")
    if len(t) >= 28:
        anchor = t[:16]
        idx = t.find(anchor, 12)
        if idx > 12:
            first_half = t[:idx].strip()
            second_half = t[idx:].strip()
            if first_half.lower().startswith(second_half.lower()[:16]):
                t = first_half
    return t


def is_noise_glyph_line(text: str, y: float, ph: float) -> bool:
    """Detect rotated watermark / vector icon garbage characters at off-canvas or margin coordinates."""
    t = text.strip()
    if not t:
        return True
    # Off-canvas negative or clipped margin glyphs (e.g. [0.0, -0.6] 'a U & U U C m')
    if y < 12 or y > ph - 6:
        # Allow valid bottom lines only if inside footer? Wait: real footer page nums are y=20..45
        if len(t) < 40:
            return True
    # CJK / corrupted wingdings icon fragments (from DATA CLEANING shapes or PDF icon fonts)
    if re.search(r"[\u4e00-\u9fff\u3040-\u30ff]", t):
        return True
    # Rotated watermark glyph soup like "a U & U U C m" or "• !– • e L e a “ e / a D →"
    if re.match(r"^(?:[•◦!\-–→←/\\\[\](){}\"'“”‘’,.;:&]\s*|[a-zA-Z]\s+){4,}[a-zA-Z•]?$", t):
        return True
    # Lone PDF page fraction footers: "81/118", "Page 12 of 40", standalone small page numbers
    if re.match(r"^\d{1,3}\s*/\s*\d{1,3}$", t):
        return True
    if re.match(r"^Page\s+\d+(?:\s+of\s+\d+)?$", t, re.I):
        return True
    return False


def clean_line_text(text: str) -> str:
    """Full inline text normalization pipeline on a single line fragment."""
    s = normalize_chars(text)
    s = strip_watermarks_inline(s)
    if not s:
        return ""
    s = repair_ligatures(s)
    s = collapse_faux_bold(s)
    # Pre-normalize unmistakable OCR Python identifier glitches so code detection recognizes them directly
    if re.search(r"(?:^|\b)(?:def\s+1cm\(|1st\s*=|1st\.(?:pop|sort|append)\(|bubble_sort\(1st\)|len\(1st\)|Ist\s*=)", s):
        s = re.sub(r"\b1st\b", "lst", s)
        s = re.sub(r"\bIst\b", "lst", s)
        s = re.sub(r"\b1cm\b", "lcm", s)
    return s.strip()


def normalize_ocr_code_text(code: str, lang: str) -> str:
    """Apply minimal, safe OCR & typography fixes inside code blocks so snippets remain runnable."""
    if not code:
        return ""
    out = code.translate(CHAR_TRANSLATIONS)
    # Normalize curly typographic quotes in code snippets so copy-pasted queries/code work cleanly
    out = out.replace("‘", "'").replace("’", "'").replace("“", '"').replace("”", '"')
    out = out.replace("›=", ">=").replace("‹=", "<=").replace("›", ">").replace("‹", "<")
    out = re.sub(r"^\s*for\s+-\s+in\b", lambda m: m.group(0).replace("-", "_"), out, flags=re.M)
    if lang in ("Python", "PySpark"):
        # Vision OCR sometimes reads chained leading '.option(...)' as bullet '• option(...)'
        out = re.sub(
            r"^\s*[•◦]\s*(option|options|load|save|format|select|filter|where|groupBy|agg|show|withColumn|orderBy|sort|limit|join|drop|alias|cast|over|master|appName|getOrCreate)\b",
            r".\1",
            out,
            flags=re.M,
        )
        # Vision OCR sometimes renders dict braces as parens: columns=('a': 'b') -> columns={'a': 'b'}
        out = re.sub(
            r"columns\s*=\s*\(([^()]*['\"][^'\"]+['\"]\s*:[^()]*)\)",
            r"columns={\1}",
            out,
        )
        # Fix spaced attribute dot "df. rename(" / "np. random.shuffle(" -> "np.random.shuffle("
        out = re.sub(r"\b(df\d*|np|pd|spark|F|plt|arr\w*)\.\s+([a-zA-Z_]\w*)", r"\1.\2", out)
        out = re.sub(r"\)\s*\.\s*(show|count|collect|take|first|mean|sum|min|max|alias|cast|load|save|option)\(", r").\1(", out)
        # Vision OCR 'l' -> '1' / 'I' inside Python identifiers (cannot legally start with digit!)
        out = re.sub(r"\b1st\b", "lst", out)
        out = re.sub(r"\bIst\b", "lst", out)
        out = re.sub(r"\b1cm\b", "lcm", out)
        out = out.replace('voter_df.VOTER_NAME, "Ist\')', "voter_df.VOTER_NAME, r'\\s+')")
        out = out.replace("voter_df.VOTER_NAME, \"Ist')", "voter_df.VOTER_NAME, r'\\s+')")
    return out
