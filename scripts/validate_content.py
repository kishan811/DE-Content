"""Systematic content quality and schema validator across all 30 DE Hub content files."""

from __future__ import annotations
import ast
import glob
import json
import os
import re
import sys

ROOT = "/Users/kishansinghal/Downloads/DE Content"
DOCS_DATA = os.path.join(ROOT, "docs", "data")
MINI_PROJECTS_JS = os.path.join(ROOT, "docs", "js", "data", "miniProjectsData.js")
REPORT_PATH = os.path.join(ROOT, "VALIDATION_REPORT.md")
JSON_REPORT_PATH = os.path.join(ROOT, "VALIDATION_REPORT.json")


def iter_all_docs():
    """Yield (bundle_rel, doc_obj) tuples for every doc in the 29 JSON bundles."""
    for folder in ("core", "gcp", "additional"):
        for path in sorted(glob.glob(os.path.join(DOCS_DATA, folder, "*.json"))):
            rel = os.path.relpath(path, ROOT)
            name = os.path.basename(path)
            if name == "index.json":
                continue
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            if folder == "core":
                for sf in data.get("subfolders", []):
                    for d in sf.get("docs", []):
                        yield rel, d
            elif folder == "gcp":
                for d in data.get("docs", []):
                    yield rel, d
            elif name == "interviews.json":
                for c in data.get("companies", []):
                    for d in c.get("docs", []):
                        yield rel, d
            elif name == "personal-notes.json":
                for g in data.get("groups", []):
                    for d in g.get("docs", []):
                        yield rel, d
            elif name == "resumes.json":
                for d in data.get("guides", []):
                    yield rel, d
                for d in data.get("templates", []):
                    yield rel, d
            elif name == "career-prep.json":
                for m in data.get("modules", []):
                    for d in m.get("docs", []):
                        yield rel, d


def balanced_brackets_check(code: str, lang: str) -> str | None:
    """Check balanced (), [], {} ignoring quoted strings and comments."""
    if lang in ("Bash", "Text", "YAML"):
        return None
    pairs = {"(": ")", "[": "]", "{": "}"}
    closing = {")": "(", "]": "[", "}": "{"}
    stack = []
    # Strip -- and # comments cleanly outside strings
    cleaned = re.sub(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"", "''", code)
    if lang in ("Python", "PySpark"):
        cleaned = re.sub(r"#[^\n]*", "", cleaned)
    elif lang == "SQL":
        cleaned = re.sub(r"--[^\n]*", "", cleaned)
    else:
        cleaned = re.sub(r"//[^\n]*", "", cleaned)

    for ch in cleaned:
        if ch in pairs:
            stack.append(ch)
        elif ch in closing:
            if not stack or stack[-1] != closing[ch]:
                return f"Unmatched '{ch}'"
            stack.pop()
    if stack:
        return f"Unclosed {''.join(stack)}"
    return None


def check_python_indentation(code: str) -> str | None:
    """Detect Python/PySpark def/for/if header immediately followed by unindented body."""
    lines = [l for l in code.splitlines() if l.strip() and not l.strip().startswith("#")]
    for idx in range(len(lines) - 1):
        cur = lines[idx]
        nxt = lines[idx + 1]
        if re.match(r"^\s*(?:def|class|for|while|if|elif|else|try|except|finally|with)\b.*:\s*(?:#.*)?$", cur):
            cur_ind = len(cur) - len(cur.lstrip(" "))
            nxt_ind = len(nxt) - len(nxt.lstrip(" "))
            if nxt_ind <= cur_ind and not nxt.strip().startswith(("#", "elif", "else", "except", "finally")):
                return f"Suspicious missing indentation after '{cur.strip()[:45]}'"
    return None


def validate_all():
    errors: list[dict] = []
    warnings: list[dict] = []
    stats = {
        "json_files": 0,
        "docs": 0,
        "sections": 0,
        "code_blocks": 0,
        "table_blocks": 0,
        "steps_blocks": 0,
        "output_blocks": 0,
        "ocr_code_blocks": 0,
        "review_flagged_sections": 0,
        "languages": {},
    }

    # 1. Verify all 29 JSON files parse cleanly + verify index counts match
    for folder in ("core", "gcp", "additional"):
        for path in sorted(glob.glob(os.path.join(DOCS_DATA, folder, "*.json"))):
            rel = os.path.relpath(path, ROOT)
            try:
                with open(path, encoding="utf-8") as f:
                    json.load(f)
                stats["json_files"] += 1
            except Exception as exc:
                errors.append({"file": rel, "doc": "-", "issue": f"Broken JSON: {exc}"})

    # Verify index.json consistency against topic bundles
    with open(os.path.join(DOCS_DATA, "core", "index.json"), encoding="utf-8") as f:
        core_idx = json.load(f)
    for item in core_idx:
        p = os.path.join(DOCS_DATA, "core", f"{item['id']}.json")
        if not os.path.exists(p):
            errors.append({"file": "docs/data/core/index.json", "doc": item["id"], "issue": "Missing core bundle JSON"})
            continue
        with open(p, encoding="utf-8") as f:
            b = json.load(f)
        actual_docs = sum(len(sf.get("docs", [])) for sf in b.get("subfolders", []))
        if actual_docs != item.get("totalDocs"):
            errors.append({"file": p, "doc": item["id"], "issue": f"Index totalDocs={item.get('totalDocs')} != actual {actual_docs}"})

    with open(os.path.join(DOCS_DATA, "gcp", "index.json"), encoding="utf-8") as f:
        gcp_idx = json.load(f)
    for item in gcp_idx.get("services", []) + gcp_idx.get("certifications", []):
        p = os.path.join(DOCS_DATA, "gcp", f"{item['id']}.json")
        if not os.path.exists(p):
            errors.append({"file": "docs/data/gcp/index.json", "doc": item["id"], "issue": "Missing GCP bundle JSON"})
            continue
        with open(p, encoding="utf-8") as f:
            b = json.load(f)
        actual_docs = len(b.get("docs", []))
        if actual_docs != item.get("totalDocs"):
            errors.append({"file": p, "doc": item["id"], "issue": f"GCP index totalDocs={item.get('totalDocs')} != actual {actual_docs}"})

    # Verify miniProjectsData.js integrity
    with open(MINI_PROJECTS_JS, encoding="utf-8") as f:
        mp_txt = f.read()
    proj_count = len(re.findall(r"id:\s*'project-\d+'", mp_txt))
    ds_count = len(re.findall(r"name:\s*'[^']+',\s*\n\s*category:", mp_txt))
    if proj_count != 14:
        errors.append({"file": "docs/js/data/miniProjectsData.js", "doc": "mini-projects", "issue": f"Expected 14 projects, found {proj_count}"})

    # 2. Validate every doc and section
    seen_ids_per_file: dict[str, set] = {}
    for rel, doc in iter_all_docs():
        stats["docs"] += 1
        f_seen = seen_ids_per_file.setdefault(rel, set())
        if doc["id"] in f_seen:
            errors.append({"file": rel, "doc": doc["id"], "issue": "Duplicate doc id in bundle"})
        f_seen.add(doc["id"])

        sections = doc.get("sections", [])
        if not sections:
            errors.append({"file": rel, "doc": doc["id"], "issue": "Document has zero sections"})
            continue

        prev_sec_sig = None
        for sec in sections:
            stats["sections"] += 1
            if sec.get("reviewFlags"):
                stats["review_flagged_sections"] += 1
                for rf in sec["reviewFlags"]:
                    warnings.append({
                        "file": rel,
                        "doc": doc["id"],
                        "sec": sec["title"][:60],
                        "kind": "SOURCE_REVIEW_FLAG",
                        "detail": rf,
                    })

            blocks = sec.get("blocks", [])
            if not blocks:
                errors.append({"file": rel, "doc": doc["id"], "issue": f"Empty section '{sec.get('title')}'"})
                continue

            # Detect wrapped question title tails left in block 0 (e.g. "pipelines?")
            if blocks[0]["kind"] == "paragraph":
                b0 = blocks[0]["text"].strip()
                if re.match(r"^[a-z0-9_ ,\-\(\)]{1,45}\?$", b0) and not sec.get("title", "").endswith("?"):
                    errors.append({
                        "file": rel,
                        "doc": doc["id"],
                        "issue": f"Wrapped question tail '{b0}' spilled into body of '{sec['title'][:45]}'",
                    })

            # Detect SQL / Python clauses sandwiched between two code blocks
            for b_i in range(1, len(blocks) - 1):
                if blocks[b_i - 1]["kind"] == "code" and blocks[b_i + 1]["kind"] == "code" and blocks[b_i]["kind"] == "paragraph":
                    st = blocks[b_i]["text"].strip()
                    if (
                        re.match(r"^(?:CLUSTER\s+BY|PARTITION\s+BY|FROM\s+[`a-zA-Z_]|JOIN\s+|WHERE\s+|with\s+DAG\(|UPDATE\s+[`a-zA-Z_]|MERGE\s+INTO\b|SET\s+[\w.]+\s*=)", st, re.I)
                        or re.match(r"^(?:USING\s+(?:\(|[`a-zA-Z_][\w.`]*\s+(?:AS\b|ON\b|\())|MERGE\s+[`A-Z_{])", st)
                    ):
                        errors.append({
                            "file": rel,
                            "doc": doc["id"],
                            "issue": f"Split code clause '{st[:55]}' left outside code block in '{sec['title'][:40]}'",
                        })

            sec_sig = (sec.get("title", "").lower(), json.dumps(blocks, sort_keys=True)[:160])
            if sec_sig == prev_sec_sig:
                warnings.append({
                    "file": rel,
                    "doc": doc["id"],
                    "sec": sec["title"][:60],
                    "kind": "DUPLICATE_SECTION",
                    "detail": "Consecutive duplicate section detected.",
                })
            prev_sec_sig = sec_sig

            last_block = blocks[-1]
            if last_block["kind"] == "subheading" and last_block["text"].lower() in ("program", "for example", "query", "code", "output", "result"):
                warnings.append({
                    "file": rel,
                    "doc": doc["id"],
                    "sec": sec["title"][:60],
                    "kind": "DANGLING_LABEL",
                    "detail": f"Section ends with label '{last_block['text']}' with no code/content underneath.",
                })

            for bidx, blk in enumerate(blocks):
                kind = blk["kind"]
                if kind == "code":
                    stats["code_blocks"] += 1
                    lang = blk.get("language", "Text")
                    stats["languages"][lang] = stats["languages"].get(lang, 0) + 1
                    if blk.get("origin") == "ocr":
                        stats["ocr_code_blocks"] += 1
                    code = blk.get("code", "")
                    if "```" in code:
                        errors.append({"file": rel, "doc": doc["id"], "issue": f"Unmatched markdown fence inside {sec['title'][:45]}"})
                    # Language checks
                    if lang in ("Python", "PySpark") and re.match(r"^\s*SELECT\b[\s\S]+\bFROM\b", code, re.I) and "spark.sql" not in code:
                        warnings.append({"file": rel, "doc": doc["id"], "sec": sec["title"][:50], "kind": "LANG_LABEL", "detail": f"Python label on SQL-looking snippet: {code[:50]}"})
                    if lang in ("Python", "PySpark"):
                        ast_target = code
                        if re.search(r"^>>>\s", ast_target, re.M):
                            # Extract REPL input lines (`>>> ...` / `... ...`) for AST validation
                            repl_lines = []
                            for rl in ast_target.splitlines():
                                sl = rl.lstrip()
                                if sl.startswith(">>> "):
                                    repl_lines.append(sl[4:])
                                elif sl.startswith("... "):
                                    repl_lines.append(sl[4:])
                            ast_target = "\n".join(repl_lines)
                        if ast_target.strip():
                            try:
                                ast.parse(ast_target)
                            except SyntaxError as exc:
                                warnings.append({
                                    "file": rel,
                                    "doc": doc["id"],
                                    "sec": sec["title"][:55],
                                    "kind": "PYTHON_SYNTAX",
                                    "detail": f"Line {exc.lineno}: {exc.msg} | {ast_target.splitlines()[min(len(ast_target.splitlines())-1, (exc.lineno or 1)-1)][:60]}",
                                })
                        ind_warn = check_python_indentation(code)
                        if ind_warn:
                            warnings.append({"file": rel, "doc": doc["id"], "sec": sec["title"][:55], "kind": "PYTHON_INDENT", "detail": ind_warn})
                    br = balanced_brackets_check(code, lang)
                    if br:
                        warnings.append({"file": rel, "doc": doc["id"], "sec": sec["title"][:55], "kind": "UNBALANCED_BRACKETS", "detail": f"{br} in {lang}: {code[:55]}"})

                elif kind == "table":
                    stats["table_blocks"] += 1
                elif kind == "steps":
                    stats["steps_blocks"] += 1
                elif kind == "output":
                    stats["output_blocks"] += 1

                # Scan all block text for residual leaks / broken ligatures
                txt_blob = json.dumps(blk, ensure_ascii=False)
                if re.search(r"Shubham\s+Wadekar|©\s*Shubham|outcome is promised", txt_blob, re.I):
                    errors.append({"file": rel, "doc": doc["id"], "issue": f"Watermark leak inside {sec['title'][:45]}"})
                if re.search(r"[\uf0b7\uf0d7\uf0da\uf0a7\ufb00-\ufb04\u01b1\u01b2\u01af\u4e00-\u9fff]", txt_blob):
                    warnings.append({"file": rel, "doc": doc["id"], "sec": sec["title"][:50], "kind": "GLYPH_ARTIFACT", "detail": "Residual PUA/CJK glyph in block text."})
                if kind == "paragraph":
                    ptxt = blk.get("text", "").strip()
                    if re.search(r"\b(?:di\s+erence|speci\s+c|e\s+cient| rst|CSV\s+le|to\s+nd|to\s+lter)\b", ptxt):
                        warnings.append({"file": rel, "doc": doc["id"], "sec": sec["title"][:50], "kind": "LIGATURE_SPLIT", "detail": ptxt[:80]})
                    # Check if a question/interview record merged unrelated subsequent questions inside its paragraph
                    if sec.get("type") in ("question", "interview_question", "certification_question"):
                        embedded_qs = re.findall(r"(?:^|\s)(?:\d{1,3}[\.\)]?\s+)?(?:What|How|Why|Which|When|Where|Difference\s+between|Advantages\s+and\s+Disadvantages)\b[^?]{8,140}\?", ptxt)
                        if len(embedded_qs) >= 2:
                            errors.append({
                                "file": rel,
                                "doc": doc["id"],
                                "issue": f"Multi-question merge in section '{sec['title'][:45]}': {embedded_qs[:2]}",
                            })

        # Exact regression test for THEORY Q&A 175 (screenshot bug)
        if rel == "docs/data/core/sql.json" and doc["id"] == "theory-q-a-175":
            oltp_secs = [s for s in sections if "Online Transaction Processing" in s.get("title", "")]
            agg_secs = [s for s in sections if "Aggregate and Scalar Functions" in s.get("title", "")]
            if not oltp_secs:
                errors.append({"file": rel, "doc": doc["id"], "issue": "Missing independent OLTP question section"})
            elif "Advantages and Disadvantages of Stored Procedure" in json.dumps(oltp_secs[0]):
                errors.append({"file": rel, "doc": doc["id"], "issue": "OLTP card still contains unrelated Stored Procedure TOC text"})
            if not agg_secs:
                errors.append({"file": rel, "doc": doc["id"], "issue": "Missing independent Aggregate & Scalar Functions section"})
            elif "integration services in sql server" in json.dumps(agg_secs[0]).lower():
                errors.append({"file": rel, "doc": doc["id"], "issue": "Aggregate/Scalar card still contains unrelated SSIS TOC text"})

    # Write VALIDATION_REPORT.md
    by_kind = {}
    for w in warnings:
        by_kind[w["kind"]] = by_kind.get(w["kind"], 0) + 1

    lines = [
        "# DE Hub — Semantic Extraction & Quality Validation Report\n",
        "## Summary Metrics\n",
        f"- **JSON Content Files Validated**: {stats['json_files']} / 29 (+ `miniProjectsData.js`: {proj_count} projects)",
        f"- **Total Documents Processed**: {stats['docs']}",
        f"- **Semantic Sections Built**: {stats['sections']}",
        f"- **Code Blocks Extracted**: {stats['code_blocks']} (`{stats['ocr_code_blocks']}` OCR-recovered)",
        f"- **Languages Detected**: " + ", ".join(f"`{k}` ({v})" for k, v in sorted(stats["languages"].items(), key=lambda kv: -kv[1])),
        f"- **Structured Tables / Steps / Outputs**: {stats['table_blocks']} tables · {stats['steps_blocks']} step sequences · {stats['output_blocks']} outputs",
        f"- **Critical Schema / Leak Errors**: **{len(errors)}**",
        f"- **Quality / Review Warnings**: **{len(warnings)}** across `{stats['review_flagged_sections']}` source-flagged sections\n",
    ]

    if errors:
        lines.append("## Critical Errors (Must Fix)\n")
        for e in errors[:50]:
            lines.append(f"- `{e['file']}` (`{e['doc']}`): {e['issue']}")
        lines.append("")

    if by_kind:
        lines.append("## Warning Breakdown by Category\n")
        for k, v in sorted(by_kind.items(), key=lambda kv: -kv[1]):
            lines.append(f"- **{k}**: {v}")
        lines.append("\n## Detailed Review Items (Top 60)\n")
        for w in warnings[:60]:
            lines.append(f"- **[{w['kind']}]** `{w['file']}` → `{w['doc']}` (*{w['sec']}*): {w['detail']}")

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    # Machine-readable JSON report
    suggest_map = {
        "PYTHON_SYNTAX": "Verify original snippet or interactive REPL formatting against PDF source.",
        "UNBALANCED_BRACKETS": "Verify multi-line statement boundaries or intentionally abbreviated pseudocode.",
        "SOURCE_REVIEW_FLAG": "Inspect original PDF image crop/edge for clipped lines.",
        "PYTHON_INDENT": "Verify leading whitespace against visual PDF margin.",
        "DANGLING_LABEL": "Check following page of PDF for detached code block or example.",
        "LANG_LABEL": "Review detected language tag for accuracy.",
        "DUPLICATE_SECTION": "Confirm whether duplicate entries appear verbatim in PDF source.",
        "LIGATURE_SPLIT": "Restore broken ff/fi/fl ligature word in text_utils.",
    }
    json_payload = {
        "summary": {**stats, "errors": len(errors), "warnings": len(warnings), "warningBreakdown": by_kind},
        "errors": [
            {
                "filename": e["file"],
                "topic": e["doc"],
                "recordId": "-",
                "issueType": "CRITICAL_ERROR",
                "severity": "error",
                "detail": e["issue"],
                "suggestedReviewAction": "Fix extractor/parser root cause and re-run build.",
            }
            for e in errors
        ],
        "warnings": [
            {
                "filename": w["file"],
                "topic": w["doc"],
                "recordId": w["sec"],
                "issueType": w["kind"],
                "severity": "warning",
                "detail": w["detail"],
                "suggestedReviewAction": suggest_map.get(w["kind"], "Manual review recommended."),
            }
            for w in warnings
        ],
    }
    with open(JSON_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(json_payload, f, ensure_ascii=False, indent=2)

    print(f"VALIDATION COMPLETE: {len(errors)} errors, {len(warnings)} warnings")
    print("Stats:", json.dumps(stats, indent=2))
    print("Warning breakdown:", json.dumps(by_kind, indent=2))
    print(f"Reports written to {REPORT_PATH} and {JSON_REPORT_PATH}")
    return len(errors)


if __name__ == "__main__":
    sys.exit(1 if validate_all() > 0 else 0)
