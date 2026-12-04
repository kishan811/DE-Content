import { icons } from '../utils/icons.js';
import { escapeHtml } from '../utils/state.js';

const READ_DOCS_KEY = 'ks_de_read_docs';

export function getReadDocIds() {
  try {
    const raw = localStorage.getItem(READ_DOCS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch (_) {
    return new Set();
  }
}

export function toggleReadDocId(docKey) {
  const set = getReadDocIds();
  if (set.has(docKey)) {
    set.delete(docKey);
  } else {
    set.add(docKey);
  }
  try {
    localStorage.setItem(READ_DOCS_KEY, JSON.stringify([...set]));
  } catch (_) {}
  return set;
}

function linkifyText(rawText) {
  const urlRe = /(https?:\/\/[^\s<>"'\]]+)/g;
  let out = '';
  let lastIdx = 0;
  let match;

  while ((match = urlRe.exec(rawText)) !== null) {
    out += escapeHtml(rawText.slice(lastIdx, match.index));
    let url = match[0];
    let trailing = '';

    while (/[.,;:!?]$/.test(url)) {
      trailing = url.slice(-1) + trailing;
      url = url.slice(0, -1);
    }
    if (
      url.endsWith(')') &&
      (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length
    ) {
      trailing = ')' + trailing;
      url = url.slice(0, -1);
    }

    const safeUrl = escapeHtml(url);
    out += `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="doc-inline-link">${safeUrl}</a>${escapeHtml(
      trailing
    )}`;
    lastIdx = match.index + match[0].length;
  }

  out += escapeHtml(rawText.slice(lastIdx));
  return out;
}

// ============================================================================
// Strict Code vs Prose Classifier (never wraps plain English sentences!)
// ============================================================================
function looksLikeEnglishProse(line) {
  const t = line.trim();
  if (!t) return false;
  // Unambiguous code prefixes, docstrings, comments, and JSON/dict entries bypass prose word-count heuristics
  if (
    /^("""|''')/.test(t) ||
    /("""|'''),?$/.test(t) ||
    /^["'][\w.-]+["']\s*:/.test(t) ||
    /^@[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)?/.test(t) ||
    /^(?:self|cls)\.[a-zA-Z_]\w*/.test(t) ||
    /\bOVER\s*\(/i.test(t) ||
    /\bPARTITION\s+BY\b/i.test(t) ||
    /^(?:pass|break|continue|return|yield|del)\b/.test(t)
  ) {
    return false;
  }

  if (
    /^(from\s+[\w.]+\s+import\s+\S|import\s+[\w.]+|def\s+[a-zA-Z_]\w*\s*\(|class\s+[a-zA-Z_]\w*\s*[:(]|DECLARE\s+@?\w+|CREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|VIEW|DATABASE|FUNCTION|PROCEDURE|TRIGGER|INDEX)\s+[a-zA-Z_]|SELECT\s+(@|\*|1\b|DISTINCT\b|TOP\b|ALL\b))/i.test(
      t
    ) &&
    !/^(SELECT|DECLARE|FROM)\s*[:–—-]/.test(t) &&
    !/^(Select|From)\s+(all|the|a|an|this|that|each|every|employees|customers|students|products|users|records|rows)\b/.test(
      t
    )
  ) {
    // Still guard plain-English "Select the ...", "From the ..." unless SQL FROM follows
    if (!/\.\s+[A-Z][a-z]+/.test(t)) return false;
  }

  // Ends with question mark outside quotes -> prose question
  if (/\?\s*$/.test(t) && !/^['"#\-]/.test(t)) return true;

  // Explanatory prose definitions / descriptions starting with a SQL/tech keyword
  if (
    /^(?:SELECT|INSERT(?:\s+INTO)?|UPDATE|DELETE|CREATE(?:\s+TABLE)?|ALTER|DROP|WITH|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|JOIN|(?:LEFT|RIGHT|INNER|OUTER|FULL|CROSS)\s+JOIN|UNION)\s*(?:[:–—-]\s|is\b|are\b|was\b|were\b|can\b|will\b|clause\b|statement\b|command\b|keyword\b|operator\b|operations?\b|query\b|syntax\b|function\b|allows?\b|works?\b|means?\b|returns?\b|specifies?\b|groups?\b|filters?\b|sorts?\b|combines?\b|etc\.)/i.test(
      t
    )
  ) {
    return true;
  }

  // Inline prose sentence break (". Next sentence") outside SQL strings/semicolon/docstrings
  if (/\.\s+[A-Z][a-z]{1,}/.test(t) && !/^(--|#|\/\/|"""|''')/.test(t) && !/;\s*$/.test(t)) {
    return true;
  }

  // Prose prompts like "Select all employees...", "Write a SQL query...", "Find the..."
  if (
    /^(Select|Create|Drop|Alter|Update|Delete|Insert|Explain|Show|Find|Write|Report|List|Return|Get|Use|Set|For|From|With|Having|Where|Group|Order|Join|On)\s+(all|the|a|an|every|each|only|those|this|that|these|if|when|how|what|why|which|where|who|your|our|more|example|below|above|employees|customers|students|products|users|records|rows|data|table|tables)\b/.test(
      t
    ) &&
    !/[=;{}()\[\]`]/.test(t)
  ) {
    return true;
  }

  // Concise lowercase "group by col" / "order by col desc" without prose filler
  if (/^(group|order)\s+by\s+[a-z0-9_.,\s]+(?:\s+(?:asc|desc))?\s*;?$/i.test(t) && !/\b(the|a|an|and|this|that|to|for|with|way)\b/i.test(t)) {
    return false;
  }

  // Strip trailing inline code comments before counting English words ("pass # Implementation...")
  const codeOnly = t.replace(/(?:\s+--|\s+#|\s+\/\/).*$/, '').trim();
  const words = codeOnly ? codeOnly.split(/\s+/) : [];
  if (/\b(to\s+(produce|avoid|prevent|ensure|get|find|check|allow)|so\s+(you|each|it|we|that)|and\s+job\s+statistics|etc\.,\s+are)\b/i.test(codeOnly)) {
    return true;
  }
  if (/\.\s*$/.test(codeOnly) && !/;\s*$/.test(codeOnly) && words.length >= 3 && !/[=()]/.test(codeOnly)) {
    return true;
  }
  if (
    words.length >= 7 &&
    !/[=;{}()\[\]`@]/.test(codeOnly) &&
    !/^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|FROM|WHERE|GROUP|ORDER|HAVING|UNION|CASE|WHEN|THEN|ELSE)\b/.test(
      codeOnly
    )
  ) {
    return true;
  }
  // Uppercase JOIN/FROM/WHERE followed by >=7 words of plain English (contains English articles/verbs, no SQL symbols)
  if (
    words.length >= 6 &&
    /^(JOIN|FROM|WHERE|GROUP|ORDER|HAVING)\b/i.test(t) &&
    /\b(the|a|an|in|is|are|similar|like|because|operations|other|used|rarely)\b/i.test(t) &&
    !/[=<>(),;`]/.test(t)
  ) {
    return true;
  }
  return false;
}

function isStrongCodeLine(line) {
  const t = line.trim();
  if (!t || looksLikeEnglishProse(t)) return false;

  // Numbered questions, headings, or Step N prose are NOT code
  if (/^(\d+\.|Step\s+\d+[\.:]|Q\d+[\.:]|Question\s*\d+|Round\s+\d+|Part\s+\d+)/i.test(t)) {
    return false;
  }
  if (/^[•\-\*]\s+[A-Z]/.test(t) && !/[=();]/.test(t)) return false;
  if (/\|.*LeetCode$/i.test(t)) return false;

  // 1. SQL statements & subqueries (including multi-line SELECT/HAVING/CASE/subquery/T-SQL @var starts)
  if (
    /^(?:\(\s*)?SELECT\b(?:\s*$|\s+(\*|DISTINCT\b|TOP\b|ALL\b|CASE\b|IF\b|IFNULL\b|COALESCE\b|ROUND\b|SUM\b|AVG\b|COUNT\b|MIN\b|MAX\b|CONCAT\b|DENSE_RANK\b|RANK\b|ROW_NUMBER\b|LEAD\b|LAG\b|[a-zA-Z0-9_@<][\w.*`"[\]<>]*))/i.test(
      t
    )
  ) {
    // Reject only lowercase plain English like "select option A from menu" when not structured SQL
    if (!/^SELECT\b/.test(t) && /^select\s+[a-z]+\s+[a-z]+\s+[a-z]+/i.test(t) && !/\bFROM\b/i.test(t) && !/[*,=.(@]/.test(t)) {
      return false;
    }
    return true;
  }

  if (
    /^(WITH\s+[a-zA-Z_]\w*\s+AS\s*\(|INSERT\s+INTO\s+\w+|UPDATE\s+\w+\s+SET\s+|DELETE\s+(\w+\s+)?FROM\s+\w+|CREATE\s+(OR\s+REPLACE\s+)?(TABLE|VIEW|DATABASE|FUNCTION|PROCEDURE|TRIGGER|INDEX)\s+|ALTER\s+(TABLE|DATABASE)\s+\w+|DROP\s+(TABLE|VIEW|DATABASE|INDEX)\s+|TRUNCATE\s+TABLE\s+\w+|DECLARE\s+@?\w+\s+\w+|USE\s+\w+\s*;?$|EXPLAIN\s+(SELECT|WITH|ANALYZE)\b)/i.test(
      t
    )
  ) {
    return true;
  }

  // Concise lowercase "order by col [desc]" / "group by col" (e.g. sql-notes)
  if (/^(group|order)\s+by\s+[a-z0-9_.,\s]+(?:\s+(?:asc|desc))?\s*;?$/i.test(t) && t.split(/\s+/).length <= 8) {
    return true;
  }

  // Standalone uppercase SQL clauses (multi-line SQL query lines)
  if (
    /^(FROM\s+(\(|[a-zA-Z_][\w.]*)|WHERE\s+(\(|[a-zA-Z_][\w.`']*)|GROUP\s+BY\s+\S|ORDER\s+BY\s+\S|HAVING\s+\S|(?:LEFT|RIGHT|INNER|OUTER|FULL|CROSS)?\s*JOIN\s+\S|ON\s+[\w.`']+\s*=|USING\s*\(|UNION(\s+ALL)?$|EXCEPT$|INTERSECT$|LIMIT\s+\d+|OFFSET\s+\d+|SET\s+@?\w+\s*=|WHEN\s+.+\s+THEN\b|ELSE\s+\S|END\b)/i.test(
      t
    )
  ) {
    // Require uppercase SQL keyword OR SQL syntax tokens (=, <, >, (), `, ', ;) - note NO bare '.'
    if (
      /^(FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|LEFT\s+JOIN|RIGHT\s+JOIN|INNER\s+JOIN|OUTER\s+JOIN|FULL\s+JOIN|CROSS\s+JOIN|JOIN|ON|USING|UNION|EXCEPT|INTERSECT|LIMIT|OFFSET|SET|WHEN|ELSE|END)\b/.test(
        t
      ) ||
      /[=<>(),;`']/.test(t)
    ) {
      return true;
    }
  }

  // 2. Python / PySpark / Pandas / NumPy / Scala (lowercase Python keywords so prose "If ...", "For ..." never triggers)
  if (
    /^(from\s+[\w.]+\s+import\s+\S|import\s+[\w.]+(\s+as\s+\w+)?(\s*,\s*[\w.]+)*$|def\s+[a-zA-Z_]\w*\s*\(|class\s+[a-zA-Z_]\w*\s*[:(]|return\s+[^.]|print\s*\(|lambda\s+[^:]+:|for\s+[\w,\s()]+\s+in\s+.+:|while\s+.+:|if\s+[^:]+:|elif\s+[^:]+:|else\s*:|try\s*:|except(\s+.*)?\s*:|finally\s*:|with\s+.+\s+as\s+\w+\s*:)/.test(
      t
    )
  ) {
    return true;
  }

  if (
    /^(df\d*|rdd\w*|spark|sc|ssc|np|pd|plt|F)\s*((?:\.\w+)+\(|\[\s*['"]|\s*=)/.test(t) ||
    /^(StructType|StructField)\s*\(/.test(t) ||
    /^["'][\w.-]+["']\s*:\s*/.test(t) ||
    /^@[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)?(?:\(.*\))?$/.test(t) ||
    /^(?:del\s+[a-zA-Z_][\w.]*|[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*|\[[^\]]+\])+(?:\s*,\s*\S+)*\s*(?:[+\-*\/]?=|:=)\s*\S)/.test(t) ||
    /^[a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)+\s*=\s*\S/.test(t) ||
    /^[a-z_][a-zA-Z0-9_]*\s*[+\-*\/]?=\s*(?:spark\.|sc\.|pd\.|np\.|StructType|F\.|\[.*\]|\{.*\}|lambda\b|['"][^'"]*['"]|len\(|max\(|min\(|deque\(|[a-zA-Z_]\w*\s*=|\d)/.test(
      t
    ) ||
    /^(val|var)\s+[a-zA-Z_]\w*\s*=\s*/.test(t)
  ) {
    return true;
  }

  // 3. CLI / Git / Docker / GCP / HBase / Hive
  if (
    /^(\$\s+\S|git\s+(init|clone|status|add|commit|push|pull|checkout|switch|branch|merge|rebase|fetch|log|diff|reset|revert|stash|cherry-pick|remote|tag)\b|docker\s+(run|build|ps|exec|images|pull|push|compose)\b|kubectl\s+(get|apply|describe|logs|delete|exec)\b|gcloud\s+\w+|bq\s+(query|load|extract|mk|ls|show|cp|rm)\b|gsutil\s+(cp|mv|ls|mb|rb|rsync|lifecycle)\b|sqoop\s+\w+|spark-submit\s+|pip3?\s+install\s+|(put|get|scan|create|disable|drop)\s+'[^']+')/.test(
      t
    )
  ) {
    return true;
  }

  return false;
}

function isContinuationCodeLine(line) {
  const t = line.trim();
  if (!t || looksLikeEnglishProse(t)) return false;
  if (/^(\d+\.|Step\s+\d+[\.:]|Q\d+[\.:]|Solution\b|Output\b|Explanation\b|Note\b|Answer\b|Result\b|Table\b|Query\b)/i.test(t)) {
    return false;
  }
  if (/\|.*LeetCode$/i.test(t)) return false;
  return (
    isStrongCodeLine(line) ||
    // SQL clauses, expressions, column lists, window frames, table terminators
    /^(AND\s+|OR\s+|ON\s+[\w.]+|CASE\b|WHEN\s+|THEN\s+|ELSE\b|END\b|AS\s+\w+|INTO\s+|VALUES\s*\(|LIMIT\s+\d+|OFFSET\s+\d+|SET\s+\w+\s*=|\(\s*SELECT\b|PARTITION\s+BY\b|OVER\s*\()/i.test(
      t
    ) ||
    /\b(OVER\s*\(|PARTITION\s+BY|BETWEEN\s+.+\s+AND\b|UNBOUNDED\s+PRECEDING|CURRENT\s+ROW|FOLLOWING\b)/i.test(
      t
    ) ||
    /^[a-zA-Z_"`][\w.*`"'()\[\]]*(?:\s+(?:AS\s+)?[a-zA-Z_]\w*)?\s*,$/i.test(t) ||
    /^(?:AVG|SUM|COUNT|MIN|MAX|ROW_NUMBER|RANK|DENSE_RANK|NTILE|LEAD|LAG|FIRST_VALUE|LAST_VALUE|NTH_VALUE|PERCENT_RANK|CUME_DIST|DATE|COALESCE|IFNULL|NULLIF|ROUND|CAST|CASE|CONCAT)\s*\(/i.test(
      t
    ) ||
    /^[a-zA-Z_"`][\w.*`"\[\]]*\s*;$/i.test(t) ||
    // Python docstrings, dicts, assignments, flow control, calls, pass
    /^["']{3}/.test(t) ||
    /["']{3},?$/.test(t) ||
    /^["'][\w.-]+["']\s*:/.test(t) ||
    /^[\{\}\[\]],?;?$/.test(t) ||
    /^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*|\[[^\]]+\])*(?:\s*,\s*[a-zA-Z_]\w*)*\s*(?:[+\-*\/]?=|:=)\s*\S/.test(t) ||
    /^(?:if|elif|while|for|with|return|yield|raise|del)\s+\S/.test(t) ||
    /^(?:else|try|finally|break|continue|pass)\s*(?::\s*)?(?:#.*)?$/.test(t) ||
    /^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)*\([^)]*\)?[,;]?$/.test(t) ||
    /^[a-zA-Z_"`][\w."`]*\s+(?:INT|INTEGER|BIGINT|SMALLINT|TINYINT|VARCHAR|CHAR|TEXT|DATE|DATETIME|TIMESTAMP|FLOAT|DOUBLE|DECIMAL|NUMERIC|BOOLEAN|BOOL)\b/i.test(
      t
    ) ||
    /^(\)|\]|\}|;|,|\.[a-zA-Z_]\w*\()/.test(t) ||
    /^(#|\/\/|--)\s*\S/.test(t) ||
    (/^\s{2,}\S/.test(line) && /[=<>(),;.'"\[\]{}_]/.test(t))
  );
}

function detectCodeLanguage(code) {
  if (/^(git|docker|kubectl|gcloud|bq|gsutil|sqoop|spark-submit|pip|\$)\s+/m.test(code)) {
    return 'Shell';
  }
  if (/pyspark|SparkSession|SparkContext|StructType|withColumn|createDataFrame|repartition|broadcast\(/i.test(code)) {
    return 'PySpark';
  }
  if (
    /\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|GROUP\s+BY|ORDER\s+BY|LEFT\s+JOIN|INNER\s+JOIN|DENSE_RANK|ROW_NUMBER|HAVING)\b/i.test(
      code
    )
  ) {
    return 'SQL';
  }
  if (/\b(def\s+\w+|import\s+\w+|from\s+\w+\s+import|lambda\s+|pd\.|np\.|print\()/i.test(code)) {
    return 'Python';
  }
  if (/\b(val\s+\w+|var\s+\w+|sc\.textFile|flatMap\(|reduceByKey)\b/.test(code)) {
    return 'Scala / Spark';
  }
  return 'Code';
}

function highlightCode(rawCode, lang = 'Text') {
  const tokenRe =
    /(--[^\n]*|#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|\b(\d+(?:\.\d+)?)\b|\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|AS|ON|JOIN|LEFT|RIGHT|INNER|OUTER|FULL|CROSS|GROUP\s+BY|ORDER\s+BY|GROUPING\s+SETS|HAVING|LIMIT|OFFSET|UNION|ALL|EXCEPT|INTERSECT|WITH|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION\s+BY|ASC|DESC|BETWEEN|LIKE|EXISTS|CREATE|MATERIALIZED|TABLE|VIEW|DATABASE|FUNCTION|PROCEDURE|TRIGGER|INDEX|INSERT|INTO|VALUES|UPDATE|SET|DELETE|DROP|ALTER|TRUNCATE|REFRESH|MERGE|GRANT|REVOKE|COMMIT|ROLLBACK|BEGIN|RETURNS|RETURN|IF|ELIF|DEF|CLASS|IMPORT|FROM|LAMBDA|YIELD|FOR|WHILE|TRY|EXCEPT|FINALLY|PASS|BREAK|CONTINUE|TRUE|FALSE|NONE|VAL|VAR|OBJECT|TRAIT|CASE|MATCH|CONST|LET|ASYNC|AWAIT|PUBLIC|PRIVATE|STATIC|VOID|EXTENDS|IMPLEMENTS|NEW|THIS|SUPER|GIT|DOCKER|GCLOUD|BQ|GSUTIL|KUBECTL|SQOOP)\b|\b(SUM|AVG|COUNT|MIN|MAX|ROUND|COALESCE|IFNULL|NULLIF|ABS|SQRT|CONCAT|EXTRACT|DATEDIFF|DATE_ADD|DATE_SUB|DENSE_RANK|RANK|ROW_NUMBER|LEAD|LAG|FIRST_VALUE|LAST_VALUE|NTH_VALUE|PRINT|LEN|RANGE|MAP|FILTER|REDUCE|COL|LIT|WHEN|OTHERWISE|BROADCAST|STRUCTTYPE|STRUCTFIELD|STRINGTYPE|INTEGERTYPE|ARRAYTYPE|SHOW|SELECT|GROUPBY|ORDERBY|WITHCOLUMN|WITHCOLUMNRENAMED|DROP|FILTER|DISTINCT|CACHE|UNPERSIST|EXPLAIN|CREATEORREPLACETEMPVIEW|PARALLELIZE|TEXTFILE|COLLECT|FLATMAP|REDUCEBYKEY|READ|WRITE|PARQUET|CSV|JSON|AVRO|LOAD|SAVE|FORMAT|OPTION|OPTIONS|PRINTLN|SYSTEM\.OUT\.PRINTLN|CONSOLE\.LOG)\b/gi;

  // For YAML / JSON, add clean property key coloring while keeping strings & literals
  if (lang === 'JSON' || lang === 'YAML') {
    const kvRe = /("(?:\\.|[^"\\])*"\s*:|^[ \t-]*[a-zA-Z_][\w.-]*\s*:)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(#[^\n]*)|\b(true|false|null|\d+(?:\.\d+)?)\b/gm;
    let out = '';
    let last = 0;
    let m;
    while ((m = kvRe.exec(rawCode)) !== null) {
      out += escapeHtml(rawCode.slice(last, m.index));
      const tok = m[0];
      if (m[1]) out += `<span class="tok-fn">${escapeHtml(tok)}</span>`;
      else if (m[2]) out += `<span class="tok-string">${escapeHtml(tok)}</span>`;
      else if (m[3]) out += `<span class="tok-comment">${escapeHtml(tok)}</span>`;
      else if (m[4]) out += `<span class="tok-num">${escapeHtml(tok)}</span>`;
      else out += escapeHtml(tok);
      last = m.index + tok.length;
    }
    out += escapeHtml(rawCode.slice(last));
    return out;
  }

  let out = '';
  let last = 0;
  let m;

  while ((m = tokenRe.exec(rawCode)) !== null) {
    out += escapeHtml(rawCode.slice(last, m.index));
    const tok = m[0];
    if (m[1]) {
      out += `<span class="tok-comment">${escapeHtml(tok)}</span>`;
    } else if (m[2]) {
      out += `<span class="tok-string">${escapeHtml(tok)}</span>`;
    } else if (m[3]) {
      out += `<span class="tok-num">${escapeHtml(tok)}</span>`;
    } else if (m[4]) {
      out += `<span class="tok-kw">${escapeHtml(tok)}</span>`;
    } else if (m[5]) {
      out += `<span class="tok-fn">${escapeHtml(tok)}</span>`;
    } else {
      out += escapeHtml(tok);
    }
    last = m.index + tok.length;
  }

  out += escapeHtml(rawCode.slice(last));
  return out;
}

// ============================================================================
// Reflow PDF Pages into Continuous Prose + Split into Logical Web Pages
// ============================================================================
function isStructuralBoundaryLine(line) {
  const t = line.trim();
  if (!t) return true;
  return (
    /^(\d+[\.\)]\s+|Q\d+[\.:]\s*|Question\s*\d+|Step\s+\d+[\.:]\s*|Round\s+\d+|Part\s+\d+|Solution(\s+\d+)?[\.:]?|Explanation[\.:]?|Answer[\.:]?|Note[\.:]?|Example[\.:]?|[•\-\*]\s+|#{1,4}\s+)/i.test(
      t
    ) ||
    /^={3,}$/.test(t) ||
    isStrongCodeLine(line) ||
    (t.length < 75 && /^[A-Z0-9][A-Z0-9\s\-&/()+:,]{4,}$/.test(t))
  );
}

function classifyQuestionOrHeading(line) {
  const t = String(line || '').trim();
  if (!t || /^https?:\/\//i.test(t) || isStrongCodeLine(t)) return null;

  // 1. Explicit numbered Question / Problem / LeetCode entry
  const numMatch = t.match(
    /^(?:Question\s+(\d+)[\.:]?|Q(\d+)[\.:]|Problem\s+(\d+)[\.:]?|(\d{1,4})[\.\)])\s+(.+)$/i
  );
  if (numMatch && t.length < 240 && !/^Step\s+\d+/i.test(t)) {
    const qNum = numMatch[1] || numMatch[2] || numMatch[3] || numMatch[4];
    return { type: 'question', badge: `Q${qNum}`, text: numMatch[5].trim() };
  }

  // 2. Standalone Question ending in "?" (must begin with uppercase so wrapped fragments never split)
  if (
    t.length >= 12 &&
    t.length < 180 &&
    /^[A-Z]/.test(t) &&
    /\?\s*$/.test(t) &&
    !/^(Note|Tip):/i.test(t)
  ) {
    return { type: 'question', badge: 'Q', text: t };
  }

  // 3. Chapter / Section heading
  const isChapterHeading =
    (t.length < 95 && /^[A-Z0-9][A-Z0-9\s\-&/()+:,]{4,}$/.test(t) && !/^[0-9\s]+$/.test(t)) ||
    /^###?\s+/.test(t) ||
    /^(Round\s+\d+|Part\s+\d+|Scenario\s*:|Practice Problems:?)/i.test(t);

  if (isChapterHeading) {
    return { type: 'heading', text: t.replace(/^###?\s+/, '') };
  }

  return null;
}

function isTopLevelBreak(line) {
  const t = line.trim();
  return Boolean(classifyQuestionOrHeading(t));
}

function cleanPdfLineArtifacts(line) {
  let out = String(line || '');
  out = out.replace(/\bWINDOW\s+WINDOW\s+FUNCTIONS\b/g, 'SQL WINDOW FUNCTIONS');
  const t = out.trim();
  // Collapse PDF faux-bold double-printed phrases at start of line or full line
  const leadDbl = t.match(/^(\d+\.\s+)?(.{4,68}?)\s+\2(?:\s+(.*))?$/);
  if (leadDbl && !/^[0-9\s]+$/.test(leadDbl[2])) {
    const prefix = leadDbl[1] || '';
    const phrase = leadDbl[2].replace(/^(\d+\.\s+)/, '');
    const rest = leadDbl[3] ? ' ' + leadDbl[3] : '';
    return prefix + phrase + rest;
  }
  return out;
}

function isRawPdfTocPage(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return true;
  if (/^((?:No\s+)?outcome\s+)?is promised\.?$/i.test(txt)) return true;
  if (/No\.No\.\s*QuestionsQuestions|No\.\s+No\.\s*.*\nQuestions\s+Questions/i.test(txt)) return true;
  const dotLeaders = (txt.match(/\.{4,}\s*\d+\s*$/gm) || []).length;
  if (dotLeaders >= 3) return true;
  if (/^Table of Contents/i.test(txt) && dotLeaders >= 1) return true;
  return false;
}

function reflowDocumentText(rawPages) {
  const merged = (rawPages || [])
    .map((p) => {
      let txt = String(p.text || '').trim();
      if (!txt || isRawPdfTocPage(txt)) return '';
      // Strip trailing standalone PDF page numbers at bottom of each raw PDF page
      const pageLines = txt.split('\n');
      while (pageLines.length > 1 && /^\s*\d{1,3}\s*$/.test(pageLines[pageLines.length - 1])) {
        pageLines.pop();
      }
      return pageLines.join('\n');
    })
    .filter(Boolean)
    .join('\n');

  const rawLines = merged.split('\n').map(cleanPdfLineArtifacts);
  const reflowedLines = [];
  let inCode = false;
  let inDashFence = false;
  let sawQueryLabel = false;
  let inSampleTable = false;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trim = line.trim();

    if (!trim) {
      inCode = false;
      inSampleTable = false;
      if (reflowedLines.length && reflowedLines[reflowedLines.length - 1] !== '') {
        reflowedLines.push('');
      }
      continue;
    }

    // Drop stray single dot-leader TOC lines if embedded on a cover page
    if (/^.{2,90}\.{5,}\s*\d+\s*$/.test(trim) || /^Table of Contents$/i.test(trim)) {
      continue;
    }

    // Handle dashed fences (Query:\n--------\n...\n--------)
    if (/^-{12,}$/.test(trim)) {
      if (inDashFence) {
        inDashFence = false;
        inCode = false;
        sawQueryLabel = false;
      } else if (sawQueryLabel || (i + 1 < rawLines.length && isStrongCodeLine(rawLines[i + 1]))) {
        inDashFence = true;
        inCode = true;
        inSampleTable = false;
        sawQueryLabel = false;
      }
      continue;
    }

    if (/^(Query|Syntax):$/i.test(trim)) {
      sawQueryLabel = true;
      inSampleTable = false;
      reflowedLines.push(line);
      continue;
    }

    if (/^(Table|Result|Output):(?:\s+\S+)?$/i.test(trim)) {
      inSampleTable = true;
      inCode = false;
      sawQueryLabel = false;
      reflowedLines.push(line);
      continue;
    }

    if (inDashFence || isStrongCodeLine(line) || (inCode && isContinuationCodeLine(line))) {
      inCode = true;
      inSampleTable = false;
      sawQueryLabel = false;
      // Repair PDFKit-misplaced bare "FROM" line sitting right before an OVER/aggregate expression
      if (
        /^FROM$/i.test(trim) &&
        i + 2 < rawLines.length &&
        /\bOVER\s*\(/i.test(rawLines[i + 1]) &&
        /^[a-zA-Z_]\w*\s*;?$/.test(rawLines[i + 2].trim())
      ) {
        reflowedLines.push(rawLines[i + 1]);
        reflowedLines.push('FROM ' + rawLines[i + 2].trim());
        i += 2;
        continue;
      }
      reflowedLines.push(line);
      continue;
    }

    inCode = false;
    sawQueryLabel = false;

    // Exit sample table mode on clear explanation/heading/prose sentence
    if (inSampleTable && (/^(Explanation|Note|Key Points|Practical Use Cases):/i.test(trim) || classifyQuestionOrHeading(trim))) {
      inSampleTable = false;
    }

    // Keep URLs and table rows line-exact
    const looksLikeTableRow =
      inSampleTable ||
      /^https?:\/\//i.test(trim) ||
      /^[|+\-]{3,}/.test(trim) ||
      /^\d+\s+[A-Z][a-z]+(?:\s+\S+){1,5}$/.test(trim) ||
      /^[a-z]+_[a-z_]+\s+[a-z_]+\b/.test(trim);

    if (looksLikeTableRow) {
      reflowedLines.push(line);
      continue;
    }

    // Unwrap PDF line-breaks inside prose paragraphs & questions ONLY when prev is NOT a title/label
    const prev = reflowedLines.length ? reflowedLines[reflowedLines.length - 1] : '';
    const prevTrim = prev.trim();

    const prevIsStandaloneTitle =
      /\|.*LeetCode$/i.test(prevTrim) ||
      /^(Solution(\s+\d+)?|Explanation|Answer|Note|Output|Example|Result|Query|Table)[:.]?$/i.test(prevTrim) ||
      (prevTrim.length < 75 && /^[A-Z0-9][A-Z0-9\s\-&/()+:,]{4,}$/.test(prevTrim));

    const canJoinToPrev =
      prevTrim &&
      !prevIsStandaloneTitle &&
      !isStrongCodeLine(prev) &&
      !isContinuationCodeLine(prev) &&
      !isStructuralBoundaryLine(line) &&
      !/(\s--\s|\s#\s)/.test(prevTrim) &&
      !/^(--|#)\s/.test(prevTrim) &&
      !/^https?:\/\/\S+$/.test(prevTrim) &&
      !/^={3,}$/.test(prevTrim) &&
      !/[.;:!?]$/.test(prevTrim);

    if (canJoinToPrev) {
      if (prevTrim.endsWith('-') && /^[a-z]/.test(trim)) {
        reflowedLines[reflowedLines.length - 1] = prev.replace(/-\s*$/, '') + trim;
      } else {
        reflowedLines[reflowedLines.length - 1] = prev.trimEnd() + ' ' + trim;
      }
    } else {
      reflowedLines.push(line);
    }
  }

  return reflowedLines;
}

function sectionPlainText(sec) {
  const parts = [sec.title || ''];
  (sec.blocks || []).forEach((b) => {
    if (b.kind === 'paragraph' || b.kind === 'subheading') parts.push(b.text || '');
    else if (b.kind === 'list') parts.push((b.items || []).map((x) => `• ${x}`).join('\n'));
    else if (b.kind === 'steps') parts.push((b.items || []).map((x) => `${x.label}: ${x.text}`).join('\n'));
    else if (b.kind === 'code') parts.push(b.code || '');
    else if (b.kind === 'output') parts.push(`${b.label || 'Output'}:\n${b.text || ''}`);
    else if (b.kind === 'table') {
      if (b.caption) parts.push(b.caption);
      parts.push((b.headers || []).join(' | '));
      (b.rows || []).forEach((r) => parts.push(r.join(' | ')));
    } else if (b.kind === 'callout') parts.push(`${b.title || 'Note'}: ${b.text || ''}`);
  });
  return parts.filter(Boolean).join('\n\n');
}

export function extractBookIndex(logicalPages) {
  const entries = [];
  const seen = new Set();

  (logicalPages || []).forEach((p, idx) => {
    if (Array.isArray(p.sections) && p.sections.length) {
      p.sections.forEach((sec) => {
        const cleanTitle = String(sec.title || '').trim();
        const key = `${idx}:${cleanTitle.toLowerCase()}`;
        if (cleanTitle.length >= 2 && !seen.has(key)) {
          seen.add(key);
          entries.push({
            title: cleanTitle.length > 78 ? cleanTitle.slice(0, 75) + '...' : cleanTitle,
            pageIdx: idx,
            displayPage: idx + 1,
            kind: sec.type === 'question' || sec.type === 'coding-problem' ? 'question' : 'section'
          });
        }
      });
      return;
    }

    const lines = String(p.text || '').split('\n');
    let perPageCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t || /^https?:\/\//i.test(t) || isStrongCodeLine(t) || /^Step\s+\d+/i.test(t)) continue;
      const nextTrim = (lines[i + 1] || '').trim();
      if (/^#\s+/.test(t) && isStrongCodeLine(nextTrim)) continue;

      const isMarkdown = /^#{2,3}\s+/.test(t);
      const isCapsSection =
        t.length >= 4 &&
        t.length <= 78 &&
        /^[A-Z][A-Z0-9\s\-&/()+:,]+$/.test(t) &&
        !/^(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|NULL|TRUE|FALSE)\b/.test(t);
      const isTitledSection =
        t.length >= 6 &&
        t.length <= 82 &&
        /^(?:Introduction|Syntax|Practice Problems|Practical Use Cases|Types of .+|.+ Window Function:?|Round\s+\d+|Part\s+\d+)/i.test(
          t
        );
      const isNumberedQ =
        t.length >= 10 &&
        t.length <= 240 &&
        /^(\d{1,4}[\.\)]\s+[A-Z]|Q\d+[\.:]\s*\S|Problem\s+\d+)/.test(t);

      if (isMarkdown || isCapsSection || isTitledSection || isNumberedQ) {
        const cleanTitle = t.replace(/^#{1,3}\s+/, '').replace(/[:\s]+$/, '');
        const key = cleanTitle.toLowerCase();
        if (cleanTitle.length >= 4 && !seen.has(key) && perPageCount < 3) {
          seen.add(key);
          entries.push({
            title: cleanTitle.length > 78 ? cleanTitle.slice(0, 75) + '...' : cleanTitle,
            pageIdx: idx,
            displayPage: idx + 1,
            kind: isNumberedQ ? 'question' : 'section'
          });
          perPageCount++;
        }
      }
    }
  });

  return entries;
}

export function buildLogicalPages(doc, targetChars = 2600) {
  // Primary path: semantic whole-section pagination (never splits explanations, code, or tables mid-unit)
  if (Array.isArray(doc?.sections) && doc.sections.length) {
    const pages = [];
    let bucket = [];
    let charCount = 0;

    for (const sec of doc.sections) {
      const txt = sectionPlainText(sec);
      const secLen = txt.length;
      if (bucket.length > 0 && charCount + secLen > targetChars) {
        pages.push({
          page: pages.length + 1,
          sections: bucket,
          text: bucket.map(sectionPlainText).join('\n\n---\n\n')
        });
        bucket = [];
        charCount = 0;
      }
      bucket.push(sec);
      charCount += secLen;
    }

    if (bucket.length) {
      pages.push({
        page: pages.length + 1,
        sections: bucket,
        text: bucket.map(sectionPlainText).join('\n\n---\n\n')
      });
    }
    return pages;
  }

  // Fallback path for legacy docs with raw .pages
  const lines = reflowDocumentText(doc?.pages || []);
  if (!lines.length) return [];

  const pages = [];
  let buf = [];
  let charCount = 0;
  let insideCode = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trim = line.trim();

    if (isStrongCodeLine(line)) insideCode = true;
    else if (!isContinuationCodeLine(line)) insideCode = false;

    const prevLineTrim = buf.length ? buf[buf.length - 1].trim() : '';
    const isBreak = isTopLevelBreak(line);

    // Split ONLY cleanly before a new Question/Chapter heading once targetChars is reached,
    // so questions and answers NEVER break in the middle!
    // Safety fallback splits only on ultra-long continuous docs (>2.8x target) without breaks.
    const shouldSplitHere =
      !insideCode &&
      buf.length > 4 &&
      ((charCount >= targetChars && isBreak) ||
        (charCount >= targetChars * 2.8 && (!trim || /[.;:!?]$/.test(prevLineTrim))));

    if (shouldSplitHere) {
      pages.push({ page: pages.length + 1, text: buf.join('\n').trim() });
      buf = [];
      charCount = 0;
    }

    buf.push(line);
    charCount += line.length + 1;
  }

  if (buf.length) {
    const tail = buf.join('\n').trim();
    if (tail) pages.push({ page: pages.length + 1, text: tail });
  }

  return pages;
}

function formatSourcePagesLabel(pages) {
  if (!Array.isArray(pages) || !pages.length) return '';
  if (pages.length === 1) return `PDF p.${pages[0]}`;
  return `PDF pp.${pages[0]}–${pages[pages.length - 1]}`;
}

function renderCodeWindow(code, lang, origin = 'text', codeBlocksCollector = null) {
  const codeId = codeBlocksCollector ? codeBlocksCollector.length : -1;
  if (codeBlocksCollector) codeBlocksCollector.push(code);

  return `
    <div class="mac-code-window">
      <div class="mac-code-bar">
        <div class="mac-traffic-lights" aria-hidden="true">
          <span class="dot-red"></span>
          <span class="dot-yellow"></span>
          <span class="dot-green"></span>
        </div>
        <span class="mac-code-lang">${escapeHtml(lang || 'Text')}</span>
        ${origin === 'ocr' ? '<span class="doc-ocr-chip" title="Extracted from source PDF image">OCR</span>' : ''}
        <button type="button" class="mac-copy-btn" data-copy-code-idx="${codeId}" aria-label="Copy code snippet">
          ${icons.copy(12)}
          <span>Copy</span>
        </button>
      </div>
      <pre class="mac-code-pre"><code>${highlightCode(code, lang)}</code></pre>
    </div>
  `;
}

function renderSemanticSections(sections, codeBlocksCollector = null) {
  return (sections || [])
    .map((sec) => {
      const pageLabel = formatSourcePagesLabel(sec.sourcePages);
      const isInterviewQ =
        sec.type === 'interview_question' ||
        sec.type === 'certification_question' ||
        sec.type === 'question';
      const isQ = isInterviewQ || sec.type === 'coding-problem' || sec.type === 'scenario';
      const badgeText = sec.badge || (isInterviewQ ? 'Q&A' : sec.type === 'coding-problem' ? 'Code' : sec.type === 'scenario' ? 'Scenario' : 'Topic');
      const kindLabel =
        sec.type === 'certification_question'
          ? 'Exam Q'
          : isInterviewQ
          ? 'Interview Q&A'
          : sec.type === 'coding-problem'
          ? 'Problem'
          : sec.type === 'scenario'
          ? 'Scenario'
          : '';

      const blocksHtml = (sec.blocks || [])
        .map((b) => {
          if (b.kind === 'subheading') {
            return `<h5 class="doc-subheading">${escapeHtml(b.text)}</h5>`;
          }
          if (b.kind === 'paragraph') {
            return `<div class="doc-para"><div>${linkifyText(b.text || '')}</div></div>`;
          }
          if (b.kind === 'list') {
            const tag = b.ordered ? 'ol' : 'ul';
            return `<${tag} class="doc-list">${(b.items || [])
              .map((item) => `<li>${linkifyText(item)}</li>`)
              .join('')}</${tag}>`;
          }
          if (b.kind === 'steps') {
            return `<div class="doc-para">${(b.items || [])
              .map(
                (st) =>
                  `<div class="doc-step-line"><span class="doc-step-tag">${escapeHtml(
                    st.label
                  )}</span><span>${linkifyText(st.text)}</span></div>`
              )
              .join('')}</div>`;
          }
          if (b.kind === 'code') {
            return renderCodeWindow(b.code || '', b.language || 'Text', b.origin || 'text', codeBlocksCollector);
          }
          if (b.kind === 'output') {
            return `
              <div class="doc-output-box">
                <div class="doc-output-label">${escapeHtml(b.label || 'Expected Output')}</div>
                <pre class="doc-output-pre">${escapeHtml(b.text || '')}</pre>
              </div>
            `;
          }
          if (b.kind === 'table') {
            return `
              <div class="doc-table-wrap">
                ${b.caption ? `<div class="doc-table-caption">${escapeHtml(b.caption)}</div>` : ''}
                <table class="doc-data-table">
                  ${
                    b.headers && b.headers.length
                      ? `<thead><tr>${b.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`
                      : ''
                  }
                  <tbody>
                    ${(b.rows || [])
                      .map(
                        (row) =>
                          `<tr>${row
                            .map((cell) => {
                              const s = String(cell || '');
                              return s.includes('\n')
                                ? `<td><pre class="doc-cell-code">${escapeHtml(s)}</pre></td>`
                                : `<td>${linkifyText(s)}</td>`;
                            })
                            .join('')}</tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            `;
          }
          if (b.kind === 'callout') {
            return `
              <div class="doc-callout">
                <strong>${escapeHtml(b.title || 'Note')}</strong>
                <span>${linkifyText(b.text || '')}</span>
              </div>
            `;
          }
          return '';
        })
        .join('');

      const reviewHtml =
        Array.isArray(sec.reviewFlags) && sec.reviewFlags.length
          ? `<div class="doc-callout"><strong>Source Review Note</strong><span>${escapeHtml(
              sec.reviewFlags.join(' ')
            )}</span></div>`
          : '';

      const bodyHtml = isInterviewQ
        ? `<details class="doc-answer-details" open>
             <summary class="doc-answer-summary">Answer &amp; Explanation</summary>
             <div class="doc-answer-body">${blocksHtml}${reviewHtml}</div>
           </details>`
        : `${blocksHtml}${reviewHtml}`;

      return `
        <section class="doc-section-block ${isInterviewQ ? 'is-question-card' : ''}">
          <div class="doc-section-head">
            <div class="doc-section-title-row">
              <span class="doc-q-badge">${escapeHtml(badgeText)}</span>
              <h4 class="doc-section-title">${linkifyText(sec.title || '')}</h4>
            </div>
            <div class="doc-section-meta">
              ${kindLabel ? `<span class="doc-type-chip">${escapeHtml(kindLabel)}</span>` : ''}
              ${sec.origin === 'ocr' || sec.origin === 'hybrid' ? '<span class="doc-ocr-chip">OCR</span>' : ''}
              ${pageLabel ? `<span class="doc-source-chip">${escapeHtml(pageLabel)}</span>` : ''}
            </div>
          </div>
          ${bodyHtml}
        </section>
      `;
    })
    .join('');
}

export function formatPageContent(rawTextOrPage, codeBlocksCollector = null) {
  if (rawTextOrPage && typeof rawTextOrPage === 'object' && Array.isArray(rawTextOrPage.sections)) {
    return renderSemanticSections(rawTextOrPage.sections, codeBlocksCollector);
  }
  const rawText = typeof rawTextOrPage === 'object' ? rawTextOrPage?.text || '' : rawTextOrPage;
  const lines = String(rawText || '').split('\n');
  const outHtml = [];
  let answerHtml = [];
  let inAnswer = false;
  let hasOpenQuestion = false;
  let codeBuf = [];
  let paraBuf = [];

  const pushNode = (html) => {
    if (inAnswer) {
      answerHtml.push(html);
    } else {
      outHtml.push(html);
    }
  };

  const closeAnswer = () => {
    if (inAnswer && answerHtml.length) {
      outHtml.push(
        `<div class="doc-answer-block">${
          hasOpenQuestion ? '<div class="doc-answer-eyebrow">Answer</div>' : ''
        }${answerHtml.join('')}</div>`
      );
    }
    answerHtml = [];
    inAnswer = false;
    hasOpenQuestion = false;
  };

  const emitQuestion = (badgeLabel, bodyText) => {
    closeAnswer();
    outHtml.push(`
      <div class="doc-question-banner">
        <span class="doc-q-badge">${escapeHtml(badgeLabel)}</span>
        <div class="doc-q-text">${linkifyText(bodyText)}</div>
      </div>
    `);
    inAnswer = true;
    hasOpenQuestion = true;
  };

  const flushPara = () => {
    if (!paraBuf.length) return;
    const text = paraBuf.join('\n').trim();
    paraBuf = [];
    if (!text) return;

    const linesInPara = text.split('\n');
    const firstLine = linesInPara[0].trim();

    if (linesInPara.length === 1) {
      const cls = classifyQuestionOrHeading(firstLine);
      if (cls?.type === 'question') {
        emitQuestion(cls.badge, cls.text);
        return;
      }
      if (cls?.type === 'heading') {
        closeAnswer();
        outHtml.push(`<h4 class="doc-chapter-heading">${linkifyText(cls.text)}</h4>`);
        return;
      }
    }

    // Regular paragraph / bullets / Steps (if page starts mid-answer, wrap in soft continuation box or body)
    const htmlLines = linesInPara.map((ln) => {
      const t = ln.trim();
      if (/^={3,}$/.test(t)) {
        return `<hr class="doc-divider" />`;
      }
      if (/^[•\-\*]\s+/.test(t)) {
        return `<div class="doc-bullet"><span class="doc-bullet-dot">•</span><span>${linkifyText(
          t.replace(/^[•\-\*]\s+/, '')
        )}</span></div>`;
      }
      const stepMatch = t.match(/^(Step\s+\d+[\.:]?)\s+(.*)$/i);
      if (stepMatch) {
        return `<div class="doc-step-line"><span class="doc-step-tag">${escapeHtml(
          stepMatch[1]
        )}</span><span>${linkifyText(stepMatch[2])}</span></div>`;
      }
      return `<div>${linkifyText(ln)}</div>`;
    });

    pushNode(`<div class="doc-para">${htmlLines.join('')}</div>`);
  };

  const flushCode = () => {
    if (!codeBuf.length) return;
    const code = codeBuf.join('\n').trim();
    codeBuf = [];
    if (!code) return;

    // Do not wrap a bare 1-2 word keyword header (like "SELECT" heading in cheatsheets) in a terminal window
    if (/^(?:SELECT|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|JOIN|UNION|CREATE\s+TABLE|INSERT\s+INTO)$/i.test(code)) {
      closeAnswer();
      outHtml.push(`<h4 class="doc-chapter-heading">${escapeHtml(code)}</h4>`);
      return;
    }

    const lang = detectCodeLanguage(code);
    const codeId = codeBlocksCollector ? codeBlocksCollector.length : -1;
    if (codeBlocksCollector) codeBlocksCollector.push(code);

    pushNode(`
      <div class="mac-code-window">
        <div class="mac-code-bar">
          <div class="mac-traffic-lights" aria-hidden="true">
            <span class="dot-red"></span>
            <span class="dot-yellow"></span>
            <span class="dot-green"></span>
          </div>
          <span class="mac-code-lang">${escapeHtml(lang)}</span>
          <button type="button" class="mac-copy-btn" data-copy-code-idx="${codeId}" aria-label="Copy code snippet">
            ${icons.copy(12)}
            <span>Copy</span>
          </button>
        </div>
        <pre class="mac-code-pre"><code>${highlightCode(code)}</code></pre>
      </div>
    `);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) {
      if (codeBuf.length > 0 && i + 1 < lines.length && isStrongCodeLine(lines[i + 1])) {
        codeBuf.push('');
        continue;
      }
      flushCode();
      flushPara();
      continue;
    }

    if (isStrongCodeLine(line) || (codeBuf.length > 0 && isContinuationCodeLine(line))) {
      flushPara();
      codeBuf.push(line);
    } else if (/^#\s+\S/.test(line.trim()) && i + 1 < lines.length && isStrongCodeLine(lines[i + 1])) {
      flushPara();
      codeBuf.push(line);
    } else if (classifyQuestionOrHeading(line)) {
      flushCode();
      flushPara();
      paraBuf.push(line);
      flushPara();
    } else {
      flushCode();
      paraBuf.push(line);
    }
  }
  flushCode();
  flushPara();
  closeAnswer();

  return outHtml.join('');
}

export function renderDocumentReader({
  doc,
  docKey,
  searchQuery = '',
  pageSliceStart = 0,
  pageTurnDir = 'none',
  bookFocusMode = false,
  bookIndexOpen = false,
  codeBlocksCollector = null,
  logicalPagesCollector = null
}) {
  if (!doc) {
    return `<div class="detail-card"><p style="margin:0;color:var(--text-muted);">Select a document to start reading.</p></div>`;
  }

  const isRead = getReadDocIds().has(docKey);
  const q = searchQuery.trim().toLowerCase();
  const logicalPages = buildLogicalPages(doc, 2200);
  if (logicalPagesCollector) {
    logicalPagesCollector.length = 0;
    logicalPages.forEach((p) => logicalPagesCollector.push(p));
  }

  const matchingPages = q
    ? logicalPages.filter((p) => p.text.toLowerCase().includes(q))
    : logicalPages;

  const totalPages = matchingPages.length;
  // Clean 1-page-at-a-time book reader on Laptop, Tablet, and Mobile (never split mid-content)
  const spreadActive = false;
  const step = 1;

  const bookIndex = q ? [] : extractBookIndex(logicalPages);
  const hasBookIndex = bookIndex.length >= 2 && totalPages >= 2;

  const currentIdx = Math.max(0, Math.min(pageSliceStart, Math.max(0, totalPages - 1)));

  const leftPage = matchingPages[currentIdx] || null;
  const rightPage = spreadActive ? matchingPages[currentIdx + 1] || null : null;

  const hasPrev = currentIdx > 0;
  const hasNext = spreadActive ? currentIdx + 2 < totalPages : currentIdx + 1 < totalPages;

  // Compute preview content revealed underneath the curling corner
  const nextPeekPage = spreadActive
    ? matchingPages[currentIdx + 2] || null
    : matchingPages[currentIdx + 1] || null;
  const prevPeekPage = spreadActive
    ? matchingPages[Math.max(0, currentIdx - 2)] || null
    : matchingPages[Math.max(0, currentIdx - 1)] || null;
  const prevPeekNum = spreadActive ? Math.max(1, currentIdx - 1) : Math.max(1, currentIdx);

  const renderLeafInner = (pageObj, displayNum, isEndplate = false, collectCode = true) => {
    if (isEndplate) {
      return `
        <div class="book-endplate">
          <div class="book-endplate-ornament">❦</div>
          <h4>End of Guide</h4>
          <p>You have finished all sections of <strong>${escapeHtml(doc.title)}</strong>.</p>
          <button
            type="button"
            class="btn btn-sm ${isRead ? 'btn-secondary' : 'btn-primary'}"
            data-toggle-read-doc="${escapeHtml(docKey)}"
          >
            ${icons.check(14)}
            <span>${isRead ? 'Completed' : 'Mark Guide Read'}</span>
          </button>
        </div>
        <div class="book-folio-footer"><span>—</span></div>
      `;
    }
    if (!pageObj) return '';
    return `
      <div class="book-leaf-header">
        <span class="book-running-head">${escapeHtml(doc.title)}</span>
        ${
          collectCode
            ? `<button
                 type="button"
                 class="book-copy-page-btn"
                 data-copy-text-idx="${pageObj.page}"
                 title="Copy this page text"
               >
                 ${icons.copy(12)}
                 <span>Copy</span>
               </button>`
            : '<span></span>'
        }
      </div>
      <div class="doc-page-body">
        ${formatPageContent(pageObj, collectCode ? codeBlocksCollector : null)}
      </div>
      <div class="book-folio-footer">
        <span>${displayNum}</span>
      </div>
    `;
  };

  // Numbered spread/page navigation pills
  const buildPagePills = () => {
    const numSteps = Math.ceil(totalPages / step);
    if (numSteps <= 1) return '';
    const activeStepIdx = Math.floor(currentIdx / step);
    const maxPills = 7;
    let start = Math.max(0, activeStepIdx - Math.floor(maxPills / 2));
    let end = Math.min(numSteps, start + maxPills);
    if (end - start < maxPills) start = Math.max(0, end - maxPills);

    const pills = [];
    for (let s = start; s < end; s++) {
      const targetPageIdx = s * step;
      const label =
        spreadActive && targetPageIdx + 1 < totalPages
          ? `${targetPageIdx + 1}-${targetPageIdx + 2}`
          : `${targetPageIdx + 1}`;
      pills.push(`
        <button
          type="button"
          class="book-page-pill ${s === activeStepIdx ? 'active' : ''}"
          data-jump-page="${targetPageIdx}"
          aria-label="Go to page ${label}"
        >
          ${label}
        </button>
      `);
    }
    return pills.join('');
  };

  const rangeLabel =
    spreadActive && rightPage
      ? `Pages ${currentIdx + 1}–${currentIdx + 2} of ${totalPages}`
      : `Page ${currentIdx + 1} of ${totalPages}`;

  const turnSettleClass =
    pageTurnDir === 'next'
      ? 'book-settle-next'
      : pageTurnDir === 'prev'
      ? 'book-settle-prev'
      : '';

  return `
    <div class="detail-card doc-reader-card ${bookFocusMode ? 'book-focus-active' : ''}">
      <div class="doc-reader-header">
        <div style="min-width:0;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <span class="badge badge-primary">${totalPages} ${totalPages === 1 ? 'Page' : 'Pages'}</span>
            ${q ? `<span class="badge badge-secondary">${totalPages} matching</span>` : ''}
          </div>
          <h2 style="margin:0; font-family:var(--font-display); font-size:clamp(1.15rem, 2vw, 1.5rem); line-height:1.28;">
            ${escapeHtml(doc.title)}
          </h2>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <button
            type="button"
            class="btn btn-secondary btn-sm book-focus-toggle"
            data-toggle-book-focus
            title="${bookFocusMode ? 'Show sidebar' : 'Expand full open-book view'}"
          >
            ${bookFocusMode ? icons.layers(14) : icons.code(14)}
            <span>${bookFocusMode ? 'Show Sidebar' : 'Full Book'}</span>
          </button>

          ${
            hasBookIndex
              ? `<button
                   type="button"
                   class="btn btn-sm ${bookIndexOpen ? 'btn-primary' : 'btn-secondary'}"
                   data-toggle-book-index
                 >
                   ${icons.bookOpen(14)}
                   <span>Book Index (${bookIndex.length})</span>
                 </button>`
              : ''
          }

          <button
            type="button"
            class="btn btn-sm ${isRead ? 'btn-primary' : 'btn-secondary'}"
            data-toggle-read-doc="${escapeHtml(docKey)}"
          >
            ${icons.check(15)}
            <span>${isRead ? 'Read' : 'Mark Read'}</span>
          </button>
        </div>
      </div>

      ${
        hasBookIndex && bookIndexOpen
          ? `<div class="book-toc-drawer" id="book-toc-drawer">
               <div class="book-toc-head">
                 <div>
                   <span class="book-toc-eyebrow">Table of Contents</span>
                   <h4>${escapeHtml(doc.title)}</h4>
                 </div>
                 <span class="book-toc-meta">Live Website Pages (1–${totalPages}) · Click any topic to jump</span>
               </div>
               <div class="book-toc-grid">
                 ${bookIndex
                   .map((entry) => {
                     const isCurrent =
                       entry.pageIdx === currentIdx ||
                       (spreadActive && entry.pageIdx === currentIdx + 1);
                     const jumpTarget = spreadActive ? entry.pageIdx - (entry.pageIdx % 2) : entry.pageIdx;
                     return `
                       <button
                         type="button"
                         class="book-toc-row ${isCurrent ? 'active' : ''}"
                         data-jump-page="${jumpTarget}"
                       >
                         <span class="book-toc-title">${escapeHtml(entry.title)}</span>
                         <span class="book-toc-dots" aria-hidden="true"></span>
                         <span class="book-toc-pg">Page ${entry.displayPage}</span>
                       </button>
                     `;
                   })
                   .join('')}
               </div>
             </div>`
          : ''
      }

      <div class="doc-reader-toolbar">
        <div class="search-box" style="max-width:none; flex:1;">
          ${icons.search(16)}
          <input
            type="text"
            class="search-input"
            id="doc-inner-search"
            value="${escapeHtml(searchQuery)}"
            placeholder="Search inside ${escapeHtml(doc.title)}..."
            aria-label="Search inside document"
          />
        </div>
        ${
          totalPages > 1
            ? `<div class="doc-pager-info">
                 ${rangeLabel} · Drag corner or swipe to turn
               </div>`
            : ''
        }
      </div>

      <div class="book-desk ${spreadActive ? 'is-spread' : 'is-single'} ${turnSettleClass}" id="book-desk">
        ${
          !leftPage
            ? `<div style="padding:40px; text-align:center; color:var(--text-muted);">
                 No content matched "${escapeHtml(searchQuery)}".
               </div>`
            : `<div class="book-volume">
                 <div class="book-binding-pages ${spreadActive ? 'book-spread-grid' : 'book-single-grid'}">
                   ${
                     spreadActive
                       ? `<article class="book-leaf book-leaf-left">
                            ${renderLeafInner(leftPage, currentIdx + 1, false, true)}
                          </article>
                          <div class="book-spine-gutter" aria-hidden="true"></div>
                          <article class="book-leaf book-leaf-right" id="book-flip-target">
                            ${renderLeafInner(rightPage, currentIdx + 2, !rightPage, true)}
                          </article>`
                       : `<article class="book-leaf book-leaf-single" id="book-flip-target">
                            ${renderLeafInner(leftPage, currentIdx + 1, false, true)}
                          </article>`
                   }
                 </div>

                 <!-- Underlying next/prev page revealed in real-time when corner curls -->
                 <div class="book-under-sheet ${spreadActive ? 'mode-spread' : 'mode-single'}" id="book-under-sheet" aria-hidden="true">
                   ${
                     hasNext && nextPeekPage
                       ? `<div class="book-leaf book-under-inner" data-under-dir="next">
                            ${renderLeafInner(
                              nextPeekPage,
                              spreadActive ? currentIdx + 3 : currentIdx + 2,
                              false,
                              false
                            )}
                          </div>`
                       : ''
                   }
                   ${
                     hasPrev && prevPeekPage
                       ? `<div class="book-leaf book-under-inner" data-under-dir="prev" hidden>
                            ${renderLeafInner(
                              prevPeekPage,
                              prevPeekNum,
                              false,
                              false
                            )}
                          </div>`
                       : ''
                   }
                 </div>

                 <!-- Cast diagonal shadow + Curled backside triangle flap -->
                 <div class="book-curl-shadow ${spreadActive ? 'mode-spread' : 'mode-single'}" id="book-curl-shadow" aria-hidden="true"></div>
                 <div class="book-curl-flap ${spreadActive ? 'mode-spread' : 'mode-single'}" id="book-curl-flap" aria-hidden="true">
                   <div class="book-curl-backface"></div>
                 </div>

                 ${
                   hasNext
                     ? `<button
                          type="button"
                          class="book-corner-handle book-corner-next"
                          id="book-corner-next"
                          title="Click or drag corner to turn to next page"
                          aria-label="Turn to next page"
                        >
                          <span class="book-corner-ear"></span>
                        </button>`
                     : ''
                 }

                 ${
                   hasPrev
                     ? `<button
                          type="button"
                          class="book-corner-handle book-corner-prev"
                          id="book-corner-prev"
                          title="Click or drag corner to turn to previous page"
                          aria-label="Turn to previous page"
                        >
                          <span class="book-corner-ear"></span>
                        </button>`
                     : ''
                 }
               </div>`
        }
      </div>

      ${
        totalPages > step
          ? `<div class="book-pagination">
               <button type="button" class="btn btn-secondary btn-sm" id="doc-prev-chunk" ${!hasPrev ? 'disabled style="opacity:0.4;pointer-events:none;"' : ''}>
                 ${icons.arrowLeft(14)}
                 <span>Prev ${spreadActive ? 'Spread' : 'Page'}</span>
               </button>

               <div class="book-page-pills" role="navigation" aria-label="Document pages">
                 ${buildPagePills()}
               </div>

               <button type="button" class="btn btn-primary btn-sm" id="doc-next-chunk" ${!hasNext ? 'disabled style="opacity:0.4;pointer-events:none;"' : ''}>
                 <span>Next ${spreadActive ? 'Spread' : 'Page'}</span>
                 ${icons.arrowRight(14)}
               </button>
             </div>`
          : ''
      }
    </div>
  `;
}
