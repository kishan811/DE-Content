"""Semantic sectioning, multi-language code reconstruction, table & output extraction."""

from __future__ import annotations
import ast
import re
from .text_utils import clean_line_text, collapse_faux_bold, normalize_ocr_code_text, strip_watermarks_inline


SQL_KW_RE = re.compile(
    r"\b(?:SELECT|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|INSERT\s+INTO|UPDATE\s+\w+\s+SET|"
    r"DELETE\s+FROM|CREATE\s+(?:OR\s+REPLACE\s+)?(?:MATERIALIZED\s+VIEW|TABLE|VIEW|DATABASE|FUNCTION|PROCEDURE|TRIGGER|INDEX)|"
    r"REFRESH\s+MATERIALIZED\s+VIEW|MERGE\s+INTO|GRANT\s+|REVOKE\s+|"
    r"ALTER\s+(?:TABLE|VIEW|DATABASE)|DROP\s+(?:TABLE|VIEW|MATERIALIZED\s+VIEW|DATABASE|INDEX)|TRUNCATE\s+TABLE|WITH\s+\w+\s+AS|DENSE_RANK|ROW_NUMBER|"
    r"OVER\s*\(|PARTITION\s+BY|LEFT\s+JOIN|INNER\s+JOIN|RIGHT\s+JOIN|FULL\s+JOIN|CROSS\s+JOIN|"
    r"UNION\s+ALL|UNION|GROUPING\s+SETS|COALESCE|IFNULL)\b",
    re.I,
)

PYSPARK_RE = re.compile(
    r"\b(?:pyspark|SparkSession|SparkContext|StructType|StructField|withColumn|withColumnRenamed|"
    r"createDataFrame|repartition|coalesce|broadcast|spark\.sql|spark\.read|df\.write|"
    r"F\.\w+|groupBy\(|agg\(|printSchema\(|createOrReplaceTempView|rdd\.)\b"
)


def detect_code_language(code: str, doc_hint: str = "") -> str:
    """Classify code snippet into one of the 10 supported platform languages."""
    t = code.strip()
    if not t:
        return "Text"

    # JSON detection
    if ((t.startswith("{") and t.endswith("}")) or (t.startswith("[") and t.endswith("]"))) and re.search(
        r'"[\w.-]+"\s*:', t
    ):
        return "JSON"

    # YAML detection (Airflow/K8s/dbt/CI config)
    if (
        re.search(r"^(?:apiVersion|kind|metadata|name|on|jobs|steps|stages|version|services)\s*:", t, re.M)
        or (re.search(r"^[a-zA-Z_][\w-]*\s*:\s*(?:\S.*)?$", t, re.M) and re.search(r"^\s+-\s+\S+", t, re.M) and not re.search(r"\b(?:def|class|import|SELECT)\b", t))
    ):
        return "YAML"

    # Bash / CLI commands
    if re.search(
        r"^(?:\$\s+\S|git\s+(?:init|clone|status|add|commit|push|pull|checkout|switch|branch|merge|rebase|fetch|log|diff|reset|revert|stash|cherry-pick|remote|tag|rm|mv)\b|"
        r"docker\s+\w+|kubectl\s+\w+|gcloud\s+\w+|bq\s+\w+|gsutil\s+\w+|sqoop\s+\w+|spark-submit\s+|"
        r"pip3?\s+install\b|sudo\s+\w+|chmod\s+\d+|chown\s+|grep\s+|awk\s+|sed\s+|ls\s+-|cd\s+/|mkdir\s+|rm\s+-)",
        t,
        re.M,
    ):
        return "Bash"

    # JavaScript / React / Node
    if re.search(r"\b(?:const|let|var)\s+\w+\s*=|\b(?:function\s+\w+\(|console\.log\(|module\.exports|async\s+function|=>\s*\{)", t) and not re.search(r"\bdef\s+\w+\s*\(", t):
        return "JavaScript"

    # Java
    if re.search(r"\b(?:public\s+class\s+|public\s+static\s+void\s+main|System\.out\.println|private\s+\w+\s+\w+;|import\s+java\.)", t):
        return "Java"

    # Scala / Spark (check before Python/PySpark so `: Int` / `= {` / `scala.io` match Scala cleanly)
    if re.search(
        r"\b(?:val|var)\s+[a-zA-Z_]\w*(?:\s*:\s*\w+)?\s*=|"
        r"\b(?:object|trait|case\s+class)\s+\w+|"
        r"def\s+[a-zA-Z_]\w*\s*\([^)]*:\s*(?:Int|String|Boolean|Double|Long|Float|Any|Unit|List|Array|Set|Map)\b|"
        r"\)\s*(?::\s*[\w\[\], ]+)?\s*=\s*\{|"
        r"\bscala\.|"
        r"println\(|sc\.textFile|reduceByKey",
        t,
    ):
        return "Scala"

    # PySpark (check before generic Python and SQL because spark.sql exists)
    if PYSPARK_RE.search(t):
        return "PySpark"

    # SQL
    if SQL_KW_RE.search(t) and not re.search(r"^\s*(?:def|import|from\s+\w+\s+import|class|for\s+\w+\s+in|while\s+)\b", t, re.M):
        return "SQL"

    # Python (including NumPy, Pandas, Airflow PythonOperator)
    if re.search(
        r"\b(?:def\s+[a-zA-Z_]\w*\s*\(|import\s+\w+|from\s+[\w.]+\s+import|lambda\s+|pd\.|np\.|plt\.|print\(|elif\b|yield\b|__init__|DataFrame\(|DAG\()",
        t,
    ) or re.search(r"^\s*(?:for|while|if)\s+.+:\s*(?:#.*)?$", t, re.M):
        return "Python"

    hint = doc_hint.lower()
    if "sql" in hint and SQL_KW_RE.search(t):
        return "SQL"
    if "pyspark" in hint or "spark" in hint:
        return "PySpark" if re.search(r"[=()\[\].]", t) else "Text"
    if "python" in hint or "numpy" in hint or "pandas" in hint:
        return "Python" if re.search(r"[=()\[\]_]", t) else "Text"
    return "Text"


def _looks_like_prose(t: str) -> bool:
    """Reject plain English sentences so they never enter code blocks."""
    s = t.strip()
    if not s:
        return True
    if s.startswith(("•", "◦", "Question:", "Scenario:", "Explanation:", "Logic:", "Answer:", "Note:", "Tip:", "Goal:")):
        return True
    if re.match(r"^(?:Step\s+\d+[\.:]|Q\d+[\.:]|Question\s*\d+|Round\s+\d+|Solution(?:\s+\d+)?\s*:|Resulting\s+Table\s*:|Output\s*:|Result\s*:|Table\s+Structure\s*:)", s, re.I):
        return True
    if re.match(r"^\d{1,4}[\.\)]\s+[A-Z]", s):
        return True
    if re.match(r"^(?:http|https)://\S+$", s, re.I):
        return True
    if s.endswith("?") and not re.match(r"^['\"#-]", s):
        return True
    # Explanatory definitions like "SELECT: Used to..." or "WHERE clause filters..."
    if re.match(
        r"^(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|JOIN|"
        r"(?:LEFT|RIGHT|INNER|OUTER|FULL|CROSS)\s+JOIN|UNION)\s*(?:[:–—-]\s|is\b|are\b|was\b|can\b|will\b|"
        r"clause\b|statement\b|command\b|keyword\b|operator\b|allows?\b|filters?\b|sorts?\b|groups?\b|combines?\b|removes?\b|returns?\b)",
        s,
        re.I,
    ):
        return True
    # Prose imperative instructions like "Select the employees...", "From the above table...", "Write a query..."
    # Guard against table alias "a." or bare "Update a" (where "a" is a SQL alias, NOT the English article "a").
    if re.match(
        r"^(?:Select|Create|Drop|Alter|Update|Delete|Insert|Explain|Show|Find|Write|Report|List|Return|Get|Use|Set|"
        r"For|From|With|Having|Where|Group|Order|Join|On|If|When|While|Print|Import|Using)\s+"
        r"(?:all\b|the\b|a\s+[a-z]{2,}\b|an\b|every\b|each\b|only\b|those\b|this\b|that\b|these\b|if\b|when\b|how\b|what\b|why\b|which\b|where\b|who\b|your\b|our\b|more\b|"
        r"example\b|below\b|above\b|employees\b|customers\b|students\b|products\b|users\b|records\b|rows\b|data\b|table\b|tables\b)",
        s,
    ) and not re.search(r"[=;{}()\[\]`_]|(?<=\w)\.(?=\w)", s):
        return True
    # Lowercase prepositional phrase starting with SQL keyword + article + plain words (e.g. "from the employees table.")
    if re.match(r"^(?:from|where|with|using|having|into|on|in)\s+(?:the|a|an|this|that|each|all|your|our)\s+[a-z]{2,}(?:\s+[a-z]+)*\.?$", s) and not re.search(r"[=;{}()\[\]`_*]|(?<=\w)\.(?=\w)", s):
        return True
    # Sentence ending in period with normal English words and NO code tokens (guard OCR spaces like "t1. Company =")
    if (
        re.search(r"\.\s+[A-Z][a-z]+", s)
        and not re.match(r"^(?:--|#|//|\"\"\"|''')", s)
        and not s.endswith(";")
        and not re.search(r"[=<>()]|\b(?:SELECT|FROM|WHERE|JOIN|GROUP\s+BY|ORDER\s+BY|HAVING)\b", s, re.I)
    ):
        return True
    # Parenthetical prose tail ending a sentence: "HashPartitioner, RangePartitioner)." or "collect), performing computations..."
    if re.search(r"\)\.\s*$", s) and not re.search(r"[=<>+\-*/]|SELECT|FROM|import\b", s):
        return True
    if re.match(r"^[a-zA-Z_]\w*(?:\(\))?\s*,\s+[a-z]+\s+[a-z]+", s) and not re.search(r"[=<>+\-*/\[\]{};:]", s):
        return True
    # Note-style prose definition using '=': "spark.stop() = End of the application..." or "watermark = Timeframe you mentioned."
    m_eq_prose = re.match(r"^[^=\n]+\s=\s+([A-Za-z][A-Za-z0-9\s,;:'\"()\-]+\.?)$", s)
    if m_eq_prose:
        rhs = m_eq_prose.group(1).strip()
        if len(rhs.split()) >= 4 and (rhs.endswith(".") or re.match(r"^(?:is|are|the|a|an|to|end|if|when|time|means)\b", rhs, re.I)):
            return True
    words = re.sub(r"(?:\s+--|\s+#|\s+//).*$", "", s).split()
    if len(words) >= 8 and not re.search(r"[=;{}()\[\]`@]", s) and not SQL_KW_RE.match(s):
        return True
    return False


def is_strong_code_line(line_obj: dict | str, doc_hint: str = "") -> bool:
    """Identify strong code lines using syntax, monospace font metadata, and prose guards."""
    t = (line_obj["t"] if isinstance(line_obj, dict) else line_obj).strip()
    is_mono = bool(line_obj.get("m", False)) if isinstance(line_obj, dict) else False
    if not t or _looks_like_prose(t):
        return False

    # Monospace font signal from PDF typography when line isn't plain label/prose
    if is_mono and (re.search(r"[=()\[\]{};:_<>|.]", t) or SQL_KW_RE.search(t)):
        return True

    # Python / PySpark "from pkg import ..." MUST be checked before SQL FROM clauses
    if re.match(r"^from\s+[\w.]+\s+import(?:\s*\S|\s*$)", t):
        return True

    # 1. SQL
    if re.match(
        r"^(?:\(\s*)?SELECT\b(?:\s*$|\s+(?:\*|DISTINCT\b|TOP\b|ALL\b|CASE\b|IF\b|COALESCE\b|ROUND\b|SUM\b|AVG\b|COUNT\b|MIN\b|MAX\b|DENSE_RANK\b|RANK\b|ROW_NUMBER\b|LEAD\b|LAG\b|[a-zA-Z0-9_@<`\"][\w.*`\"\[\]<>]*))",
        t,
        re.I,
    ):
        if not t.startswith("SELECT") and re.match(r"^select\s+[a-z]+\s+[a-z]+\s+[a-z]+", t, re.I) and "FROM" not in t.upper() and not re.search(r"[*,=.(@]", t):
            return False
        return True

    if re.match(
        r"^(?:WITH\s+[a-zA-Z_`]\w*\s+AS\s*\(|INSERT\s+INTO\s+[a-zA-Z_`][\w.`]*|"
        r"UPDATE\s+(?:SET\s+[`a-zA-Z_][\w.`]*|[a-zA-Z_`][\w.`]*(?:\s+[a-zA-Z_]\w*)?(?:\s+SET\s+|\s*$))|"
        r"DELETE\s+(?:\w+\s+)?FROM\s+[a-zA-Z_`][\w.`]*|"
        r"CREATE\s+(?:OR\s+REPLACE\s+)?(?:MATERIALIZED\s+VIEW|TABLE|VIEW|DATABASE|FUNCTION|PROCEDURE|TRIGGER|INDEX)\s+|"
        r"REFRESH\s+MATERIALIZED\s+VIEW\s+[a-zA-Z_`]\w*|MERGE\s+(?:INTO\s+)?[`a-zA-Z_{][\w.`{}]*|GRANT\s+.+\s+ON\s+|REVOKE\s+.+\s+ON\s+|"
        r"ALTER\s+(?:TABLE|VIEW|DATABASE)\s+[a-zA-Z_`][\w.`]*|DROP\s+(?:TABLE|VIEW|MATERIALIZED\s+VIEW|DATABASE|INDEX)\s+|TRUNCATE\s+TABLE\s+[a-zA-Z_`][\w.`]*|"
        r"EXPLAIN\s+(?:SELECT|WITH|ANALYZE)\b|USE\s+\w+\s*;?$|(?:BEGIN|COMMIT|ROLLBACK|SAVEPOINT\s+\w+)\s*;?$)",
        t,
        re.I,
    ):
        return True

    if re.match(
        r"^(?:FROM\s+(?:\(|[`a-zA-Z_][\w.`]*)|WHERE\s+(?:\(|[`a-zA-Z0-9_'\"-][\w.`']*)|GROUP\s+BY\s+\S|ORDER\s+BY\s+\S|"
        r"CLUSTER\s+BY\s+\S|PARTITION\s+BY\s+\S|DISTRIBUTE\s+BY\s+\S|SORT\s+BY\s+\S|QUALIFY\s+\S|WINDOW\s+\w+\s+AS\b|"
        r"OPTIONS\s*\(|USING\s+(?:\(|[`a-zA-Z_][\w.`]*)|HAVING\s+\S|(?:LEFT|RIGHT|INNER|OUTER|FULL|CROSS)?\s*JOIN\s+[`a-zA-Z_(]\S*|ON\s+[\w.`']+\s*=|"
        r"UNION(?:\s+ALL)?$|EXCEPT$|INTERSECT$|LIMIT\s+\d+|OFFSET\s+\d+|SET\s+@?[`a-zA-Z_][\w.`]*\s*=|"
        r"ADD\s+CONSTRAINT\b|VALUES\s*\(|WHEN\s+.+\s+THEN\b|WHEN\s+(?:NOT\s+)?MATCHED\b|RETURN\s+(?:EXISTS\s*\(|\(|[A-Z_]+\b)|RETURNS\s+(?:INT|TABLE|VARCHAR|BOOLEAN|STRING|FLOAT)\b|"
        r"LATERAL\s+VIEW\b|STORED\s+AS\b|ROW\s+FORMAT\b|TBLPROPERTIES\s*\()",
        t,
        re.I,
    ):
        has_inner_sql_kw = bool(re.search(r"\b(?:AS|ON|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|UNION|IS\s+NULL|IS\s+NOT\s+NULL|NOT\s+IN|BETWEEN|LIKE|AND|OR|ASC|DESC)\b", t, re.I))
        if not has_inner_sql_kw and re.match(r"^(?:FROM|WHERE|GROUP|ORDER|CLUSTER|PARTITION|USING|HAVING|JOIN|ON|SET|OPTIONS|from|where|using)\s+[a-z]+\s+[a-z]+\s+[a-z]+", t) and not re.search(r"[=().,;*`']", t):
            return False
        return True

    # 2. Python / PySpark / Airflow / Scala / Java / JS (including REPL >>> lines)
    if re.match(
        r"^(?:>>>\s+\S|\.\.\.\s+\S|from\s+[\w.]+\s+import(?:\s*\S|\s*$)|import\s+[\w.]+(?:\s+as\s+\w+)?(?:\s*,\s*[\w.]+)*$|def\s+[a-zA-Z_]\w*\s*\(|"
        r"class\s+[a-zA-Z_]\w*\s*[:(\{]|return(?:\s+(?!(?:the|all|only|rows|top)\b)\S|\s*$)|yield\b|raise\b|lambda\s+[^:]+:|print\s*\(|"
        r"(?:for|while)\s+.+:\s*(?:#.*)?$|(?:if|elif)\s+[^:]+:\s*(?:#.*)?$|(?:else|try|finally)\s*:\s*(?:#.*)?$|"
        r"except(?:\s+.*)?:\s*(?:#.*)?$|with\s+(?:[a-zA-Z_]\w*\s*\(|.+\s+as\s+\w+\s*:)|"
        r"public\s+(?:class|static|void)\b|(?:const|let|var)\s+[a-zA-Z_]\w*\s*=|\b(?:val|var)\s+[a-zA-Z_]\w*(?:\s*:\s*\w+)?\s*=)",
        t,
    ):
        return True

    if (
        re.match(r"^(?:df\d*|rdd\w*|spark|sc|ssc|np|pd|plt|F|arr\w*|fig|ax)\s*(?:(?:\.\s*\w+)+\(|\[\s*['\"]|\s*=)", t)
        or re.match(r"^(?:StructType|StructField|PythonOperator|BashOperator|BigQueryInsertJobOperator|DataflowStartFlexTemplateOperator|Dataproc\w+|GCS\w+|DAG)\s*[\(,]", t)
        or re.match(r'^@[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)?(?:\(.*\))?$', t)
        or re.match(r"^@[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)?\($", t)
        or re.match(r"^[a-zA-Z_]\w*(?:\[[^\]]+\]|\.[a-zA-Z_]\w*)+\([^\)]*\)?(?:\s*#.*)?$", t)
        or re.match(r"^[a-zA-Z_]\w*(?:\.\s*[a-zA-Z_]\w*|\[[^\]]+\])*(?:\s*,\s*[a-zA-Z_]\w*)*\s*(?:[+\-*/]?=|:=)(?:\s*\S|\s*$)", t)
    ):
        # Avoid plain text like "A = 10 percent" unless looks like code literal/expr
        if re.match(r"^[A-Z][a-z]+(?:\s+\w+)*\s*=", t):
            return False
        # Avoid plain English prose like "data.Something()" without real code symbols
        if re.match(r"^[A-Z][a-z]+", t) and not re.search(r"[_=(){}\[\]]", t):
            return False
        return True

    # 3. CLI / Bash / Git / Docker / GCP / Sqoop
    if re.match(
        r"^(?:\$\s+\S|git\s+(?:init|clone|status|add|commit|push|pull|checkout|switch|branch|merge|rebase|fetch|log|diff|reset|revert|stash|cherry-pick|remote|tag|rm)\b|"
        r"docker\s+\w+|kubectl\s+\w+|gcloud\s+\w+|bq\s+\w+|gsutil\s+\w+|sqoop\s+\w+|spark-submit\s+|pip3?\s+install\b)",
        t,
    ):
        return True

    # 4. JSON / YAML starts (when doc_hint or exact syntax)
    if t in ("{", "[", "---") or re.match(r'^"[\w.-]+"\s*:\s*(?:\S|\{|\[)', t):
        return True

    # 5. Inline Python/SQL comment immediately adjacent to code (handled cleanly inside parser context too)
    if re.match(r"^--\s+[A-Za-z0-9]", t) and "sql" in doc_hint.lower():
        return True

    return False


def is_continuation_code_line(line_obj: dict | str, in_lang_hint: str = "") -> bool:
    t = (line_obj["t"] if isinstance(line_obj, dict) else line_obj).strip()
    is_mono = bool(line_obj.get("m", False)) if isinstance(line_obj, dict) else False
    x = float(line_obj.get("x", 0.0)) if isinstance(line_obj, dict) else 0.0
    if not t or _looks_like_prose(t):
        return False
    if is_strong_code_line(line_obj, in_lang_hint):
        return True
    if is_mono:
        return True
    if re.match(r"^\|.*LeetCode$", t, re.I):
        return False
    return bool(
        (in_lang_hint == "SQL" and re.match(r"^(?:SELECT|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|CLUSTER\s+BY|PARTITION\s+BY|HAVING|VALUES|AS|BEGIN|END;?|UNION(?:\s+ALL)?)\s*$", t, re.I))
        or re.match(r"^(?:[A-Z]\w*(?:Operator|Sensor|Hook)\s*,?)+$", t)
        or re.match(r"^(?:AND\s+|OR\s+|ON\s+[`\w.]+|CASE\b|WHEN\s+|THEN\s+|ELSE\b|END\b|AS\s+[`\w]+|INTO\s+|VALUES\s*\(|LIMIT\s+\d+|OFFSET\s+\d+|\(\s*SELECT\b|PARTITION\s+BY\b|CLUSTER\s+BY\b|OVER\s*\()", t, re.I)
        or re.search(r"\b(?:OVER\s*\(|PARTITION\s+BY|UNBOUNDED\s+PRECEDING|CURRENT\s+ROW|FOLLOWING\b)", t, re.I)
        or re.match(r'^[a-zA-Z_"`][\w.*`"\'()\[\]]*(?:\s+(?:AS\s+)?[a-zA-Z_]\w*)?\s*[,;]$', t, re.I)
        or re.match(r'^(?:AVG|SUM|COUNT|MIN|MAX|ROW_NUMBER|RANK|DENSE_RANK|NTILE|LEAD|LAG|COALESCE|IFNULL|NULLIF|ROUND|CAST|CONCAT|EXTRACT|DATEDIFF|DATE_ADD)\s*\(', t, re.I)
        or re.match(r'^[a-zA-Z_"`][\w."`]*\s+(?:INT|INTEGER|BIGINT|VARCHAR|CHAR|TEXT|DATE|DATETIME|TIMESTAMP|FLOAT|DOUBLE|DECIMAL|NUMERIC|BOOLEAN|BOOL)\b', t, re.I)
        or re.match(r'^(?:"""|\'\'\'|\{|\}|\[|\]|\)|;|,|\.[a-zA-Z_]\w*\()', t)
        or re.match(r'^(?:#|//|--)\s*\S', t)
        or re.match(r'^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)*\([^)]*\)?[,;]?$', t)
        or (in_lang_hint in ("Python", "PySpark") and re.match(r'^(?:pass|break|continue)\s*(?:#.*)?$', t))
        or (in_lang_hint in ("JSON", "YAML") and re.match(r'^(?:[\w."-]+\s*:|-\s+\S|[\}\]],?$)', t))
        or (x > 95 and re.search(r"[=<>(),;.'\"\[\]{}_:`]", t))
    )


def _apply_indentation(code_lines: list[dict], lang: str) -> str:
    """Restore clean spaces-based indentation using PDF X coordinates."""
    if not code_lines:
        return ""
    xs = [ln.get("x", 0.0) for ln in code_lines if ln.get("x", 0.0) > 1.0 and ln["t"].strip()]
    if not xs:
        return "\n".join(ln["t"] for ln in code_lines)

    # Use minimum non-comment left edge as base X so comments slightly shifted don't zero-out real indent
    code_xs = [ln["x"] for ln in code_lines if ln.get("x", 0.0) > 1.0 and not ln["t"].lstrip().startswith(("#", "--", "//"))]
    base_x = min(code_xs) if code_xs else min(xs)
    step_pt = 4.5 if lang in ("Python", "PySpark", "YAML", "JSON") else 5.5

    out_lines = []
    for ln in code_lines:
        txt = ln["t"].strip()
        if not txt:
            out_lines.append("")
            continue
        dx = max(0.0, float(ln.get("x", base_x)) - base_x)
        spaces = int(round(dx / step_pt))
        if spaces < 2:
            spaces = 0
        elif lang in ("Python", "PySpark"):
            # Snap Python/PySpark indentation cleanly to multiples of 2/4
            spaces = max(2, min(16, int(round(spaces / 2.0)) * 2))
            if abs(spaces - 4) <= 1:
                spaces = 4
            elif abs(spaces - 8) <= 1:
                spaces = 8
        else:
            spaces = min(12, int(round(spaces / 2.0)) * 2)
        out_lines.append((" " * spaces) + txt)

    # Normalize common 2-space->4-space Python blocks if clean
    raw_code = "\n".join(out_lines).strip()
    return normalize_ocr_code_text(raw_code, lang)


def _classify_section_start(line_obj: dict, next_obj: dict | None, prev_section: dict | None, median_fs: float = 11.0, doc_hint: str = "") -> dict | None:
    """Detect whether an event opens a new semantic section (Question, Scenario, Program, Heading)."""
    t = line_obj["t"].strip()
    fs = float(line_obj.get("fs", 11.0))
    if not t or len(t) > 260:
        return None
    if t.startswith(("•", "◦", "*", "- ")):
        return None
    if re.match(r"^https?://", t, re.I) or is_strong_code_line(line_obj):
        return None
    if re.match(r"^(?:Step\s+\d+|Solution(?:\s+\d+)?|Logic|Explanation|Answer|For\s+Example|Example\s+\d+|Output|Result(?:ing\s+Table)?|Query|Syntax|Note|Tip|Goal|Tables?)\s*[:.]?(?:\s|$)|^Question\s*:\s*$", t, re.I):
        return None

    # 1. Explicit "Scenario: Title" (e.g. SQL 100+ -> fs >= 20 or starts with Scenario:)
    m_scen = re.match(r"^Scenario\s*[:–-]\s*(.+)$", t, re.I)
    if m_scen:
        return {"type": "scenario", "badge": "Scenario", "title": m_scen.group(1).strip(), "wrap_fs": fs}

    # 2. LeetCode problem line: "175. Combine Two Tables | Easy | LeetCode"
    m_lc = re.match(r"^(\d{1,4})\.\s+(.+?)\s*\|\s*(Easy|Medium|Hard)\b(.*)$", t, re.I)
    if m_lc:
        num, title, diff = m_lc.group(1), m_lc.group(2).strip(), m_lc.group(3).capitalize()
        return {"type": "coding-problem", "badge": f"LC #{num} · {diff}", "title": f"{num}. {title}", "wrap_fs": fs}

    # 3a. Standalone certification / exam header on its own line: "Question 118" (no inline body text)
    m_bare_q = re.match(r"^(?:Question|QUESTION)\s+(\d+)\s*[:.]?$", t)
    if m_bare_q:
        qnum = m_bare_q.group(1)
        nt_preview = next_obj["t"].strip() if next_obj and next_obj.get("t") else ""
        short_title = f"Question {qnum}"
        if nt_preview and len(nt_preview) <= 95 and not re.match(r"^(?:Options|Answer|[A-D]\.)\b", nt_preview):
            short_title = f"Q{qnum}. {nt_preview}"
        return {"type": "certification_question", "badge": f"Q{qnum}", "title": short_title, "wrap_fs": fs}

    # 3b. Numbered Interview Question / Coding Program ("1. What is ...?", "Q1. ...", "Question 1: ...", "Question: ...")
    m_bare_qlabel = re.match(r"^Question\s*:\s+(.+)$", t, re.I)
    if m_bare_qlabel:
        body = m_bare_qlabel.group(1).strip()
        if len(body) >= 6:
            return {
                "type": "interview_question",
                "badge": "Q&A",
                "title": f"Question: {body}",
                "wrap_incomplete": not body.endswith(("?", ".", "!")),
                "wrap_fs": fs,
            }

    m_num = re.match(r"^(?:Question\s+(\d+)[\.:]?|Q(\d+)[\.:]|Problem\s+(\d+)[\.:]?|(\d{1,4})[\.\)])\s+(.+)$", t)
    if m_num:
        qnum = m_num.group(1) or m_num.group(2) or m_num.group(3) or m_num.group(4)
        body = m_num.group(5).strip()
        # Do NOT split inline numbered definition bullets ("1. Space: Can consume more storage...", "2. Range Partitioning: Data is...") into separate top-level cards!
        is_inline_def_bullet = bool(re.match(r"^[A-Za-z][A-Za-z0-9\s\-()/]{1,42}:\s+\S{4,}", body)) and fs <= median_fs + 1.0
        if is_inline_def_bullet:
            return None
        # Guard false split inside sub-bullets (e.g. "1. Add column" right after "Options:")
        if prev_section and prev_section.get("_has_open_list"):
            return None
        # Inside SQL CHEATSHEET 1 ("1. Get all the listings..."), small sequential queries belong inside their topic
        if "cheatsheet" in doc_hint.lower() and re.match(r"^(?:Get|Select|Filter|Find|Count|Calculate|Display)\s+(?:all\s+)?the\s+", body, re.I) and fs < 14 and len(t) < 95:
            return None
        if len(body) >= 4:
            is_q = body.endswith("?")
            return {
                "type": "interview_question" if is_q else "coding-problem",
                "badge": f"Q{qnum}",
                "title": f"{qnum}. {body}",
                "qnum": qnum,
                "wrap_incomplete": not body.endswith(("?", ".", "!")),
                "wrap_fs": fs,
            }

    # 4. Interview experience Round headings ("Round 1:", "Technical Round 2", "HR Round")
    if re.match(r"^(?:Round\s+\d+|Technical\s+Round\s*\d*|Coding\s+Round|System\s+Design\s+Round|Managerial\s+Round|HR\s+Round)\b", t, re.I):
        return {"type": "interview-experience", "badge": "Round", "title": t.rstrip(":"), "wrap_fs": fs}

    # Inside an active certification exam question (PCA / PDE / ACE), do NOT break inner stems into separate sections
    if prev_section and prev_section.get("type") == "certification_question":
        return None

    # 5. Relative font-size heading OR clear ALL-CAPS/titled chapter headers (no 13.5pt floor so 9.6pt over 7.2pt works!)
    is_ocr = line_obj.get("origin") == "ocr"
    font_thresh = max(24.0, median_fs * 1.32) if is_ocr else max(9.0, median_fs * 1.24)
    is_large_font = fs >= font_thresh and len(t) <= 165 and not t.endswith((".", ";", "(", ","))
    is_caps_heading = 4 <= len(t) <= 85 and bool(re.match(r"^[A-Z0-9][A-Z0-9\s\-&/()+:,']+$", t)) and not re.match(r"^[0-9\s]+$", t) and not re.match(r"^(?:NULL|TRUE|FALSE|SELECT|FROM|WHERE|GROUP BY|ORDER BY)$", t) and not t.endswith(("(", ",")) and not re.match(r"^(?:RETURN\b|SELECT\b|WHERE\b|CREATE\b)", t)
    is_titled_heading = bool(re.match(r"^(?:###?\s+.+|.+WINDOW\s+FUNCTIONS?:?$|Introduction(?:\s+to\b.*)?|Types\s+of\b.*|Part\s+\d+[:\s-].+|Case\s+Study\s*\d*:.*)$", t, re.I)) and len(t) <= 95

    if is_large_font or is_caps_heading or is_titled_heading:
        clean_t = re.sub(r"^#{1,4}\s+", "", t).rstrip(":")
        if len(clean_t) >= 4 and not (prev_section and prev_section.get("type") == "scenario" and not is_large_font and len(clean_t.split()) <= 3):
            if clean_t.endswith("?") or re.match(r"^(?:What|How|Why|Which|Difference\s+Between|Explain|Describe)\b", clean_t, re.I):
                return {"type": "interview_question", "badge": "Q&A", "title": clean_t, "wrap_incomplete": not clean_t.endswith(("?", ".", "!")), "wrap_fs": fs}
            return {"type": "concept", "badge": "Topic", "title": clean_t, "wrap_incomplete": is_large_font and not clean_t.endswith(("?", ".", "!")), "wrap_fs": fs}

    # 6. Standalone Interview Question ending with "?" at standard left margin
    if 12 <= len(t) <= 210 and t[0].isupper() and t.endswith("?") and not re.match(r"^(?:Note|Tip|Why\?|What if\?):", t, re.I):
        return {"type": "interview_question", "badge": "Q&A", "title": t, "wrap_fs": fs}

    return None


def _parse_table_lines(lines: list[dict], caption: str = "") -> dict | None:
    """Convert contiguous pipe-delimited or whitespace/cell-split table lines into a structured table block."""
    rows: list[list[str]] = []
    for ln in lines:
        if "cells" in ln and len(ln["cells"]) >= 2:
            rows.append([c.strip() for c in ln["cells"]])
            continue
        t = ln["t"].strip()
        if not t:
            continue
        # Skip LeetCode Vision ASCII table border noise ("T---___---", "+---+---+", "|------|")
        if re.match(r"^[T+\-|_=H\s]{4,}$", t):
            continue
        if "|" in t:
            cells = [c.strip() for c in t.strip("|").split("|")]
            cells = [c for c in cells if not re.match(r"^[-_=]{2,}$", c)]
            if len(cells) >= 2:
                rows.append(cells)
                continue
        # Whitespace column split (2+ spaces or camelCase header + row numbers)
        parts = re.split(r"\s{2,}", t)
        if len(parts) >= 2:
            rows.append(parts)
        else:
            # Single spaces across tabular headers/rows like "student_id student_name subject Grade" / "1 Alice Math 85.5"
            sp = t.split(" ")
            if 2 <= len(sp) <= 7:
                rows.append(sp)

    if len(rows) < 2:
        return None

    col_count = max(len(r) for r in rows)
    norm_rows = []
    for r in rows:
        # Handle unsplit middle/tail cells ("1", "6000 3000", "") -> ["1", "6000", "3000"]
        non_empty = [c for c in r if c]
        if col_count >= 3 and len(non_empty) < col_count:
            expanded = []
            for c in r:
                if c:
                    expanded.extend(c.split())
            if len(expanded) == col_count:
                r = expanded
        if len(r) < col_count:
            r = r + [""] * (col_count - len(r))
        elif len(r) > col_count:
            r = r[: col_count - 1] + [" ".join(r[col_count - 1 :])]
        norm_rows.append(r)

    return {
        "kind": "table",
        "caption": caption,
        "headers": norm_rows[0],
        "rows": norm_rows[1:],
    }


def parse_document_events(
    events: list[dict],
    doc_title: str,
    doc_hint: str = "",
) -> list[dict]:
    """Group continuous document events into semantic educational sections with typed blocks."""
    sections: list[dict] = []
    cur_sec: dict | None = None
    fs_vals = sorted(float(ev.get("fs", 11.0)) for ev in events if ev["kind"] == "line" and ev.get("fs", 0) > 0)
    median_fs = fs_vals[len(fs_vals) // 2] if fs_vals else 11.0

    def ensure_section(default_page: int = 1) -> dict:
        nonlocal cur_sec
        if cur_sec is None:
            cur_sec = {
                "id": f"sec-{len(sections) + 1}",
                "title": doc_title,
                "type": "concept",
                "badge": "Overview",
                "sourcePages": [default_page],
                "origin": "text",
                "reviewFlags": [],
                "blocks": [],
                "_has_open_list": False,
                "_last_fs": 0.0,
            }
        return cur_sec

    def close_section():
        nonlocal cur_sec
        if cur_sec is None:
            return
        cur_sec.pop("_has_open_list", None)
        cur_sec.pop("_last_fs", None)
        if cur_sec["blocks"]:
            sections.append(cur_sec)
        cur_sec = None

    def add_page_ref(sec: dict, pg: int, origin: str = "text"):
        if pg and pg not in sec["sourcePages"]:
            sec["sourcePages"].append(pg)
        if origin == "ocr":
            sec["origin"] = "hybrid" if sec["origin"] == "text" and sec["blocks"] else ("ocr" if sec["origin"] == "text" else sec["origin"])

    i = 0
    n = len(events)
    while i < n:
        ev = events[i]
        if ev["kind"] == "page_end":
            i += 1
            continue

        pg = int(ev.get("page", 1))
        origin = ev.get("origin", "text")

        # Direct table_rows event (e.g. SQL VS PYSPARK 1/2/3)
        if ev["kind"] == "table_rows":
            sec = ensure_section(pg)
            add_page_ref(sec, pg, origin)
            # Merge consecutive tables with identical headers across pages
            if sec["blocks"] and sec["blocks"][-1]["kind"] == "table" and sec["blocks"][-1]["headers"] == ev["headers"]:
                sec["blocks"][-1]["rows"].extend(ev["rows"])
            else:
                sec["blocks"].append({
                    "kind": "table",
                    "caption": "",
                    "headers": ev["headers"],
                    "rows": ev["rows"],
                })
            i += 1
            continue

        if ev["kind"] == "heading":
            close_section()
            cur_sec = {
                "id": f"sec-{len(sections) + 1}",
                "title": ev["text"],
                "type": "reference",
                "badge": "Topic",
                "sourcePages": [pg],
                "origin": origin,
                "reviewFlags": [],
                "blocks": [],
                "_has_open_list": False,
                "_last_fs": 0.0,
            }
            i += 1
            continue

        t = ev["t"].strip()
        if not t or re.match(r"^[-=]{8,}$", t):
            i += 1
            continue

        # In/Out Jupyter prompt normalization ("In [94]:" + next code lines -> code; "Out[94]: ..." -> output)
        if re.match(r"^Out\[\d+\]:\s*(.*)$", t):
            sec = ensure_section(pg)
            add_page_ref(sec, pg, origin)
            sec["blocks"].append({"kind": "output", "label": "Output", "text": t})
            i += 1
            continue
        if re.match(r"^In\s*\[\d+\]:$", t):
            i += 1
            continue

        next_ev = events[i + 1] if i + 1 < n and events[i + 1]["kind"] == "line" else None
        sec_start = _classify_section_start(ev, next_ev, cur_sec, median_fs, doc_hint)
        if sec_start:
            # Handle wrapped multi-line headings / questions (including 21pt headings and across soft page boundaries)
            last_hdr_y = float(ev.get("y", 0))
            last_hdr_pg = pg
            max_dy = max(24.0, float(sec_start["wrap_fs"]) * 1.65)
            wrap_steps = 0
            while wrap_steps < 5:
                look_idx = i + 1
                while look_idx < n and events[look_idx]["kind"] == "page_end":
                    look_idx += 1
                if look_idx >= n or events[look_idx]["kind"] != "line":
                    break
                nxt_ev = events[look_idx]
                nt = nxt_ev["t"].strip()
                nt_pg = int(nxt_ev.get("page", last_hdr_pg))
                nt_y = float(nxt_ev.get("y", last_hdr_y))
                dy = (last_hdr_y - nt_y) if nt_pg == last_hdr_pg else 0.0
                if not nt or dy > max_dy or len(sec_start["title"]) + len(nt) > 280:
                    break
                if re.match(r"^(?:Question\s+\d+|Question:|For Example|Scenario:|Step\s+\d+|Options\b|Answer:|Correct\s+Answer|[A-D]\.|Explanation\b|Logic\b|Program\b|•|◦)", nt, re.I) or is_strong_code_line(nxt_ev, doc_hint):
                    break
                cur_title = sec_start["title"]
                # Stop merging if title ALREADY ended with ? / ! / . (unless large-font Scenario/Title)
                is_big_title = sec_start["wrap_fs"] >= max(18.0, median_fs * 1.18) and abs(float(nxt_ev.get("fs", 0)) - sec_start["wrap_fs"]) <= 3.0
                if cur_title.endswith(("?", "!", ".")) and not is_big_title:
                    break
                # Append wrapped continuation of incomplete title/question (e.g., "pipelines?", "answer?", "manipulate intermediate data?")
                same_font = abs(float(nxt_ev.get("fs", sec_start["wrap_fs"])) - sec_start["wrap_fs"]) <= 1.2
                looks_cont = same_font or nt[0].islower() or nt.endswith("?") or len(nt.split()) <= 5
                allow_wrap = is_big_title or (bool(sec_start.get("wrap_incomplete") or "qnum" in sec_start) and not cur_title.endswith((".", "?", "!", ":")))
                if allow_wrap and looks_cont:
                    sec_start["title"] = (cur_title + " " + nt).strip()
                    last_hdr_y = nt_y
                    last_hdr_pg = nt_pg
                    wrap_steps += 1
                    i = look_idx
                    if nt_pg != pg:
                        # Record crossed page so sourcePages catches both start and continuation page later
                        pg = nt_pg
                    if sec_start["title"].endswith(("?", ".", "!")):
                        break
                else:
                    break

            # Promote to interview_question whenever full unwrapped title ends with '?'
            if sec_start["title"].endswith("?") and sec_start["type"] in ("coding-problem", "concept"):
                sec_start["type"] = "interview_question"

            close_section()
            cur_sec = {
                "id": f"sec-{len(sections) + 1}",
                "title": sec_start["title"],
                "type": sec_start["type"],
                "badge": sec_start["badge"],
                "sourcePages": [pg],
                "origin": origin,
                "reviewFlags": [],
                "blocks": [],
                "_has_open_list": False,
                "_last_fs": sec_start["wrap_fs"],
            }
            i += 1
            continue

        sec = ensure_section(pg)
        add_page_ref(sec, pg, origin)

        # 1. Explicit code fences ("Query:", "Syntax:", "Program:", "Code:") or strong code lines
        if re.match(r"^(?:Query|Syntax|Program(?:\s*\([^)]+\))?|Code(?:\s*:[^)]*)?):$", t, re.I):
            sec["blocks"].append({"kind": "subheading", "text": t.rstrip(":")})
            i += 1
            continue

        # Inline Output / Answer / Explanation prefix on a single line (e.g. THEORY Q&A 175 P8: "Output: The database is created...")
        m_inline_out = re.match(r"^(Output|Result)\s*:\s*(.+)$", t, re.I)
        if m_inline_out and len(t) < 220:
            sec = ensure_section(pg)
            add_page_ref(sec, pg, origin)
            sec["blocks"].append({"kind": "output", "label": m_inline_out.group(1).title(), "text": m_inline_out.group(2).strip()})
            i += 1
            continue

        # Table / Result caption followed by tabular rows OR plain output lines
        m_cap = re.match(r"^(Result(?:ing)?(?:\s+Table)?|Output|Table(?:\s+Structure)?|Sample\s+Table|Input(?:\s+Table)?|([a-z_]+\s+Table\s+Structure)):?$", t, re.I)
        if m_cap:
            cap_label = t.rstrip(":")
            i += 1
            tbl_lines = []
            while i < n:
                nxt = events[i]
                if nxt["kind"] == "page_end":
                    i += 1
                    continue
                if nxt["kind"] != "line":
                    break
                nt = nxt["t"].strip()
                if not nt:
                    break
                # Stop collecting table rows when explanation/prose sentence, heading, or new code starts
                if (
                    _classify_section_start(nxt, None, sec, median_fs, doc_hint)
                    or is_strong_code_line(nxt, doc_hint)
                    or re.match(r"^(?:Explanation|Logic|Program|Query|For Example|Solution|Result|Output|Step\s+\d+|•)\b", nt, re.I)
                    or (len(nt.split()) >= 7 and not ("cells" in nxt or "|" in nt))
                ):
                    break
                add_page_ref(sec, int(nxt.get("page", pg)), nxt.get("origin", "text"))
                tbl_lines.append(nxt)
                i += 1
                if len(tbl_lines) >= 35:
                    break
            tbl = _parse_table_lines(tbl_lines, caption=cap_label)
            if tbl:
                sec["blocks"].append(tbl)
            elif tbl_lines:
                sec["blocks"].append({
                    "kind": "output",
                    "label": cap_label,
                    "text": "\n".join(x["t"] for x in tbl_lines),
                })
            continue

        # 2. Code Block collection (spans PDF page boundaries cleanly & keeps open parens/brackets together!)
        is_comment_before_code = bool(
            re.match(r"^(?:--|#|//)\s+\S", t)
            and i + 1 < n
            and events[i + 1]["kind"] == "line"
            and is_strong_code_line(events[i + 1], doc_hint)
        )
        def _bracket_balance(text_buf: str) -> int:
            cleaned = re.sub(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"", "", text_buf)
            return sum(1 for c in cleaned if c in "([{") - sum(1 for c in cleaned if c in ")]}")

        if is_strong_code_line(ev, doc_hint) or is_comment_before_code:
            code_items = [ev]
            code_origin = origin
            in_lang_hint = detect_code_language(t, doc_hint)
            i += 1
            while i < n:
                nxt = events[i]
                if nxt["kind"] == "page_end":
                    i += 1
                    continue
                if nxt["kind"] != "line":
                    break
                nt = nxt["t"].strip()
                if not nt or re.match(r"^[-=]{8,}$", nt):
                    if code_items[-1]["t"].strip().endswith(";"):
                        i += 1
                        break
                    i += 1
                    continue
                # Stop if new section header starts
                if _classify_section_start(nxt, None, sec, median_fs, doc_hint):
                    break
                # Stop if explicit Result / Output / Explanation / prose caption starts
                if re.match(r"^(?:Result(?:ing)?(?:\s+Table)?|Output|Explanation|Logic|Answer|Note|Query|Solution(?:\s+\d+)?|For\s+Example)\s*:", nt, re.I):
                    break
                # Stop before LeetCode ASCII border table markers ("TEXT", "T----", "| Col |")
                if re.match(r"^(?:TEXT|[T+\-|_=H]{4,})$", nt):
                    break

                prev_txt = "\n".join(c["t"] for c in code_items)
                open_depth = _bracket_balance(prev_txt)
                prev_last_line = code_items[-1]["t"].rstrip()
                prev_backslash = prev_last_line.endswith(("\\", "="))
                prev_unfinished_import = bool(re.match(r"^from\s+[\w.]+\s+import\s*$", prev_last_line))
                if open_depth > 0 or prev_backslash or prev_unfinished_import or is_continuation_code_line(nxt, in_lang_hint):
                    add_page_ref(sec, int(nxt.get("page", pg)), nxt.get("origin", "text"))
                    if nxt.get("origin") == "ocr":
                        code_origin = "ocr"
                    code_items.append(nxt)
                    if len(code_items) > 1:
                        in_lang_hint = detect_code_language("\n".join(c["t"] for c in code_items), doc_hint)
                    i += 1
                    joined_so_far = "\n".join(c["t"] for c in code_items)
                    begin_cnt = len(re.findall(r"\bBEGIN\b", joined_so_far, re.I))
                    end_cnt = len(re.findall(r"\bEND\b", joined_so_far, re.I))
                    if nt.endswith(";") and in_lang_hint == "SQL" and begin_cnt <= end_cnt and _bracket_balance(joined_so_far) <= 0:
                        break
                else:
                    break

            final_lang = detect_code_language("\n".join(c["t"] for c in code_items), doc_hint)
            code_str = _apply_indentation(code_items, final_lang)

            # Edge-case guard: single keyword heading ("SELECT", "WHERE") shouldn't be a code block
            if re.match(r"^(?:SELECT|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|JOIN|UNION)$", code_str, re.I):
                sec["blocks"].append({"kind": "subheading", "text": code_str})
                continue

            # Validate Python / PySpark AST syntax to flag genuine clipped/incomplete OCR code cleanly
            if final_lang in ("Python", "PySpark") and code_origin == "ocr":
                try:
                    ast.parse(code_str)
                except SyntaxError as exc:
                    msg = f"OCR Python block near line {exc.lineno} may reflect source clipping or OCR syntax discrepancy ({exc.msg})."
                    if msg not in sec["reviewFlags"]:
                        sec["reviewFlags"].append(msg)

            sec["blocks"].append({
                "kind": "code",
                "language": final_lang,
                "code": code_str,
                "origin": code_origin,
            })
            sec["_has_open_list"] = False
            continue

        # 3. Step-by-step lists ("Step 1. ...")
        m_step = re.match(r"^(Step\s+\d+)[\.:]?\s+(.+)$", t, re.I)
        if m_step:
            step_label = m_step.group(1).title()
            step_body = [m_step.group(2).strip()]
            i += 1
            while i < n:
                nxt = events[i]
                if nxt["kind"] == "page_end":
                    i += 1
                    continue
                if nxt["kind"] != "line":
                    break
                nt = nxt["t"].strip()
                if (
                    not nt
                    or re.match(r"^(?:Step\s+\d+|Code:|•)", nt, re.I)
                    or _classify_section_start(nxt, None, sec, median_fs, doc_hint)
                    or is_strong_code_line(nxt, doc_hint)
                ):
                    break
                add_page_ref(sec, int(nxt.get("page", pg)), nxt.get("origin", "text"))
                step_body.append(nt)
                i += 1
            item_obj = {"label": step_label, "text": " ".join(step_body)}
            if sec["blocks"] and sec["blocks"][-1]["kind"] == "steps":
                sec["blocks"][-1]["items"].append(item_obj)
            else:
                sec["blocks"].append({"kind": "steps", "items": [item_obj]})
            sec["_has_open_list"] = False
            continue

        # 4a. Inline numbered definition list ("1. Space: Can consume...", "2. Range Partitioning: Data...")
        m_ord = re.match(r"^(\d{1,3})\.\s+([A-Za-z][A-Za-z0-9\s\-()/]{1,42}:\s+\S.*)$", t)
        if m_ord:
            ord_lines = [m_ord.group(2).strip()]
            ord_y = float(ev.get("y", 0))
            ord_pg = pg
            i += 1
            while i < n:
                nxt = events[i]
                if nxt["kind"] == "page_end":
                    i += 1
                    continue
                if nxt["kind"] != "line":
                    break
                nt = nxt["t"].strip()
                ny = float(nxt.get("y", ord_y))
                npg = int(nxt.get("page", ord_pg))
                dy = (ord_y - ny) if npg == ord_pg else 0.0
                if (
                    not nt
                    or dy >= 22.0
                    or re.match(r"^(?:\d{1,3}\.\s+|[•◦\*]|-\s+|Step\s+\d+)", nt, re.I)
                    or _classify_section_start(nxt, None, sec, median_fs, doc_hint)
                    or is_strong_code_line(nxt, doc_hint)
                ):
                    break
                add_page_ref(sec, npg, nxt.get("origin", "text"))
                ord_lines.append(nt)
                ord_y = ny
                ord_pg = npg
                i += 1
            item_txt = " ".join(ord_lines)
            if sec["blocks"] and sec["blocks"][-1]["kind"] == "list" and sec["blocks"][-1]["ordered"]:
                sec["blocks"][-1]["items"].append(item_txt)
            else:
                sec["blocks"].append({"kind": "list", "ordered": True, "items": [item_txt]})
            sec["_has_open_list"] = True
            continue

        # 4b. Bullet lists ("• ..." / "- ..." / hollow "o ...")
        m_bul = re.match(r"^(?:[•◦\*]|-\s+|o(?=\s+[A-Z]))\s*(.+)$", t)
        if m_bul:
            bul_lines = [m_bul.group(1).strip()]
            i += 1
            while i < n:
                nxt = events[i]
                if nxt["kind"] == "page_end":
                    i += 1
                    continue
                if nxt["kind"] != "line":
                    break
                nt = nxt["t"].strip()
                if (
                    not nt
                    or re.match(r"^(?:[•◦\*]|-\s+|Step\s+\d+)", nt, re.I)
                    or _classify_section_start(nxt, None, sec, median_fs, doc_hint)
                    or is_strong_code_line(nxt, doc_hint)
                    or re.match(r"^(?:Explanation|Logic|Example|Query|Result|Output|Code)\s*[:.]?$", nt, re.I)
                    or nxt.get("x", 0) < ev.get("x", 0) - 8 and re.match(r"^[A-Z][a-zA-Z\s]+:$", nt)
                ):
                    break
                add_page_ref(sec, int(nxt.get("page", pg)), nxt.get("origin", "text"))
                bul_lines.append(nt)
                i += 1
            item_txt = " ".join(bul_lines)
            if sec["blocks"] and sec["blocks"][-1]["kind"] == "list" and not sec["blocks"][-1]["ordered"]:
                sec["blocks"][-1]["items"].append(item_txt)
            else:
                sec["blocks"].append({"kind": "list", "ordered": False, "items": [item_txt]})
            sec["_has_open_list"] = True
            continue

        # 5. Subheadings ("Explanation:", "Logic:", "Question:", "Key Points:", "Solution 1:")
        # Avoid promoting long conversational prose sentences ending with ':' (e.g. "In SQL, I define it like this:")
        is_explicit_subhdr = bool(re.match(r"^(?:Question|Explanation|Logic|For\s+Example|Example(?:\s+\d+)?|Solution(?:\s+\d+)?|Answer|Key\s+Points|Advantages|Disadvantages|Summary|Syntax|Goal|Tables?|Code\s+of\s+.+)\s*:?$", t, re.I))
        is_short_label = t.endswith(":") and len(t) <= 42 and "," not in t and not re.match(r"^(?:https?:|For example|In\s+SQL|To\s+do|If\s+)", t, re.I)
        if is_explicit_subhdr or is_short_label:
            sec["blocks"].append({"kind": "subheading", "text": t.rstrip(":")})
            sec["_has_open_list"] = False
            i += 1
            continue

        # 6. Multi-cell tabular lines without caption (e.g. "101 | Alice | 50000" or LINUX commands)
        if "cells" in ev and len(ev["cells"]) >= 2:
            tbl_lines = [ev]
            i += 1
            while i < n:
                nxt = events[i]
                if nxt["kind"] == "page_end":
                    i += 1
                    continue
                if nxt["kind"] == "line" and "cells" in nxt and len(nxt["cells"]) >= 2:
                    add_page_ref(sec, int(nxt.get("page", pg)), nxt.get("origin", "text"))
                    tbl_lines.append(nxt)
                    i += 1
                else:
                    break
            tbl = _parse_table_lines(tbl_lines, caption="")
            if tbl:
                sec["blocks"].append(tbl)
            else:
                for x in tbl_lines:
                    sec["blocks"].append({"kind": "paragraph", "text": x["t"]})
            continue

        # 7. Reflowed prose paragraph across line wraps & PDF page boundaries
        prev_y = float(events[i - 1].get("y", 0)) if i > 0 and events[i - 1]["kind"] == "line" and events[i - 1].get("page") == pg else None
        gap_before = (prev_y - float(ev.get("y", 0))) if prev_y is not None else 0.0
        para_parts = [t]
        last_y = float(ev.get("y", 0))
        last_pg = pg
        i += 1
        while i < n:
            nxt = events[i]
            if nxt["kind"] == "page_end":
                i += 1
                continue
            if nxt["kind"] != "line":
                break
            nt = nxt["t"].strip()
            nxt_pg = int(nxt.get("page", last_pg))
            nxt_y = float(nxt.get("y", last_y))
            dy = (last_y - nxt_y) if nxt_pg == last_pg else 0.0
            if (
                not nt
                or re.match(r"^[-=]{8,}$", nt)
                or "cells" in nxt
                or _classify_section_start(nxt, None, sec, median_fs, doc_hint)
                or is_strong_code_line(nxt, doc_hint)
                or re.match(r"^(?:[•◦\*]|-\s+|Step\s+\d+|Out\[\d+\]:|In\s*\[\d+\]:|Question:|Output:|Result:|Syntax:|Example\s*:)", nt, re.I)
                or (nt.endswith(":") and len(nt) <= 68)
                or re.match(r"^https?://", nt, re.I)
            ):
                break
            # Stop joining into new paragraph if vertical spacing jumped to a new paragraph
            prev_last = para_parts[-1]
            if (re.search(r"[.:!?]$", prev_last) and dy >= 18.0) or dy >= 28.0:
                break
            add_page_ref(sec, nxt_pg, nxt.get("origin", "text"))
            if prev_last.endswith("-") and nt and nt[0].islower():
                para_parts[-1] = prev_last[:-1] + nt
            else:
                para_parts.append(nt)
            last_y = nxt_y
            last_pg = nxt_pg
            i += 1

        para_text = collapse_faux_bold(strip_watermarks_inline(" ".join(para_parts)))
        if not para_text:
            continue

        # Promote standalone or post-gap multi-line questions into independent interview_question sections
        is_post_gap_question = bool(
            sec["blocks"]
            and (gap_before >= 26.0 or len(para_parts) <= 4 or float(ev.get("fs", 11.0)) >= max(9.0, median_fs * 1.24))
            and 14 <= len(para_text) <= 420
            and (
                (
                    para_text.endswith("?")
                    and re.match(r"^(?:What|How|Why|Which|When|Where|Who|Can|Could|Would|Do|Does|Did|Is|Are|Explain|Compare|Difference|In\s+\w+|If\s+(?:the|our|you|a|we))\b", para_text, re.I)
                )
                or (
                    gap_before >= 26.0
                    and re.match(r"^(?:What|How|Why|Which|When|Where|Is|Are|Can|Do|Does|If\s+(?:the|our|you|a|we))\b[^?]{10,200}\?(?:\s|$)", para_text, re.I)
                )
            )
        )
        if is_post_gap_question:
            q_match = re.match(r"^([^?]{10,220}\?)\s*(.*)$", para_text)
            q_title = q_match.group(1).strip() if q_match else para_text
            extra_context = q_match.group(2).strip() if (q_match and q_match.group(2).strip()) else ""
            close_section()
            cur_sec = {
                "id": f"sec-{len(sections) + 1}",
                "title": q_title,
                "type": "interview_question",
                "badge": "Q&A",
                "sourcePages": [pg],
                "origin": origin,
                "reviewFlags": [],
                "blocks": [{"kind": "paragraph", "text": extra_context}] if extra_context else [],
                "_has_open_list": False,
                "_last_fs": 11.0,
            }
            continue

        # Skip duplicate back-to-back identical paragraphs
        if sec["blocks"] and sec["blocks"][-1]["kind"] == "paragraph" and sec["blocks"][-1]["text"] == para_text:
            continue
        sec["blocks"].append({"kind": "paragraph", "text": para_text})
        sec["_has_open_list"] = False

    close_section()
    return sections


def parse_plain_text_document(raw_text: str, doc_title: str, doc_hint: str = "") -> list[dict]:
    """Convert raw .txt / .docx content into pseudo-line events and run the semantic parser."""
    events = []
    for ln in str(raw_text or "").splitlines():
        expanded = ln.replace("\t", "    ")
        t = clean_line_text(expanded)
        if not t:
            continue
        indent_px = 72.0 + (len(expanded) - len(expanded.lstrip(" "))) * 4.5
        events.append({
            "kind": "line",
            "page": 1,
            "x": indent_px,
            "y": 500.0,
            "fs": 11.0,
            "b": False,
            "m": False,
            "origin": "text",
            "t": t,
        })
    return parse_document_events(events, doc_title, doc_hint=doc_hint)
