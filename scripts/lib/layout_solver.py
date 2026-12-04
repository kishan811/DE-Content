"""Geometry-aware PDF page layout reconstruction (reading order, multi-column, tables, hybrid OCR)."""

from __future__ import annotations
import re
from .text_utils import (
    clean_line_text,
    is_noise_glyph_line,
    normalize_chars,
    repair_ligatures,
    strip_watermarks_inline,
)

# PDFs whose selectable text layer is missing/corrupted and should use Vision OCR exclusively
PURE_OCR_PDFS = {
    "CORE TOPICS/SQL/CHEATSHEETS/SQL CHEATSHEET 1.pdf",
    "CORE TOPICS/PYSPARK/CHEATSHEETS/PYSPARK CHEATSHEET.pdf",
    "CORE TOPICS/PYSPARK/NOTES/DATA CLEANING.pdf",
    "CORE TOPICS/SQL/CODING Q&A/LEETCODE SQL CODING Q&A - 70+.pdf",
    "CORE TOPICS/SQL/CODING Q&A/SQL CODING Q&A  - 100+.pdf",
}

# PDFs where selectable prose coexists with embedded code/table images recovered via Vision OCR
HYBRID_OCR_PDFS = {
    "CORE TOPICS/PYTHON/CODING Q&A/40 NUMPY CODING.pdf": "all",
    "CORE TOPICS/PYTHON/CODING Q&A/70 PANDAS CODING.pdf": "all",
    "CORE TOPICS/PYTHON/CODING Q&A/PYTHON - 29 PROGRAMS FOR DATA ENGINEERS.pdf": "all",
    "CORE TOPICS/PYTHON/CODING Q&A/PYTHON - 85 BASIC PROGRAMS.pdf": "all",
    "CORE TOPICS/PYTHON/CODING Q&A/PYTHON HANDS-ON.pdf": {81, 85, 86, 89},
}

# Multi-column cheatsheet specs: (x_cutpoints, banner_y_threshold_p1, min_x_filter)
MULTI_COL_SPECS = {
    "CORE TOPICS/SQL/CHEATSHEETS/SQL CHEATSHEET 1.pdf": {"cuts": [300], "banner_y_p1": 710, "banner_y_all": 730},
    "CORE TOPICS/SQL/CHEATSHEETS/SQL CHEATSHEET 2.pdf": {"cuts": [210, 420, 630], "banner_y_p1": 535, "banner_y_all": 0},
    "CORE TOPICS/PYSPARK/CHEATSHEETS/PYSPARK CHEATSHEET.pdf": {"cuts": [290], "banner_y_p1": 715, "banner_y_all": 715},
    "CORE TOPICS/GIT/GIT CHEATSHEET 1.pdf": {"cuts": [295], "banner_y_p1": 545, "banner_y_all": 0},
    "CORE TOPICS/GIT/GIT CHEATSHEET 2.pdf": {"cuts": [295], "banner_y_p1": 0, "banner_y_all": 0},
    "CORE TOPICS/PYTHON/CHEATSHEETS/PYTHON CHEATSHEET 1.pdf": {"cuts": [300], "banner_y_p1": 780, "banner_y_all": 0},
    "CORE TOPICS/PYTHON/CHEATSHEETS/PYTHON CHEATSHEET 2.pdf": {"cuts": [264, 520], "banner_y_p1": 0, "banner_y_all": 0},
    "CORE TOPICS/PYTHON/CHEATSHEETS/PYTHON CHEATSHEET 3.pdf": {"cuts": [280], "banner_y_p1": 730, "banner_y_all": 0, "min_x": 55},
    "CORE TOPICS/PYTHON/CHEATSHEETS/NUMPY CHEATSHEET.pdf": {"cuts": [280, 560], "banner_y_p1": 535, "banner_y_all": 0},
    "CORE TOPICS/PYTHON/CHEATSHEETS/PANDAS CHEATSHEET 1.pdf": {"cuts": [300], "banner_y_p1": 0, "banner_y_all": 0},
}

# 3-column horizontal comparison PDFs (Concept | SQL | PySpark)
SQL_VS_PYSPARK_PDFS = {
    "CORE TOPICS/PYSPARK/SQL VS PYSPARK/SQL VS PYSPARK 1.pdf": {"cuts": [150, 405]},
    "CORE TOPICS/PYSPARK/SQL VS PYSPARK/SQL VS PYSPARK 2.pdf": {"cuts": [118, 302]},
    "CORE TOPICS/PYSPARK/SQL VS PYSPARK/SQL VS PYSPARK 3.pdf": {"cuts": [128, 310]},
}


def is_raw_toc_page_lines(texts: list[str]) -> bool:
    """Detect raw PDF Table of Contents, dot-leader index, or unanswered Question-Index tables."""
    joined = "\n".join(texts).strip()
    if not joined:
        return True
    dot_leaders = len(re.findall(r"\.{4,}\s*\d+\s*$", joined, flags=re.M))
    if dot_leaders >= 3:
        return True
    if re.search(r"^Table of Contents\b", joined, re.I) and (dot_leaders >= 1 or len(texts) < 60):
        num_ending = sum(1 for t in texts if re.search(r"\s\d{1,3}$", t.strip()))
        q_cnt = sum(1 for t in texts if t.strip().endswith("?"))
        if num_ending >= 3 or dot_leaders >= 1 or q_cnt >= 6:
            return True
    if re.match(r"^(?:Table of Contents|No\.?\s*Questions)\s*$", joined, re.I):
        return True
    # Detect pure unanswered Q&A Index Table pages (like THEORY Q&A 175 p2-p6 & PYSPARK 56 p2):
    has_no_q_hdr = any(re.search(r"\bNo\.\s+(?:No\.\s+)?Questions\b|\bQuestions\s*$", t.strip()) and len(t.strip()) < 90 for t in texts)
    q_lines = sum(
        1
        for t in texts
        if t.strip().endswith("?") or re.match(r"^(?:\d{1,3}(?:\s+\d{1,3})*\s+|No\.)", t.strip())
    )
    long_answers = sum(1 for t in texts if len(t.strip()) >= 145 and not t.strip().endswith("?"))
    if has_no_q_hdr and q_lines >= 6 and long_answers <= 1:
        return True
    if len(texts) >= 12 and (q_lines / len(texts)) >= 0.72 and long_answers == 0:
        return True
    return False


def strip_inline_toc_index_block(items: list[dict]) -> list[dict]:
    """Strip partial-page TOC / No.-Questions directory blocks (e.g. THEORY Q&A 175 P7 top half)."""
    if len(items) < 6:
        return items
    # Look for "No. ... Questions" directory marker near top of page (y > 400), ending before big body heading (e.g. fs >= 13)
    has_hdr_idx = next(
        (idx for idx, it in enumerate(items[:8]) if re.search(r"\bNo\.\b|\bQuestions\b", it["t"]) and len(it["t"]) < 90 and idx < 4),
        None,
    )
    if has_hdr_idx is not None:
        # Check if a body banner ("... Questions & Answers" or fs >= 13) follows on the same page
        body_hdr_idx = next(
            (idx for idx in range(has_hdr_idx + 1, len(items)) if float(items[idx].get("fs", 11)) >= 12.5 or re.search(r"Interview Questions\s*&\s*Answers", items[idx]["t"], re.I)),
            None,
        )
        if body_hdr_idx is not None:
            return items[:has_hdr_idx] + items[body_hdr_idx:]
        end_idx = has_hdr_idx + 1
        while end_idx < len(items):
            cur = items[end_idx]
            if len(cur["t"]) >= 165 and not cur["t"].endswith("?"):
                break
            end_idx += 1
        if end_idx - has_hdr_idx >= 5:
            return items[:has_hdr_idx] + items[end_idx:]
    return items


def _cluster_same_y_fragments(items: list[dict], y_tol: float = 5.5, col_gap_split: float = 135.0) -> list[dict]:
    """Merge horizontal fragments sitting on the same visual baseline (|dy| <= y_tol).
    Splits only when fragments sit across distinct wide columns (> col_gap_split away).
    """
    if not items:
        return []
    ordered = sorted(items, key=lambda it: (-it["y"], it["x"]))
    bands: list[list[dict]] = []
    for it in ordered:
        if not bands or abs(bands[-1][0]["y"] - it["y"]) > y_tol:
            bands.append([it])
        else:
            bands[-1].append(it)

    merged = []
    for band in bands:
        band.sort(key=lambda it: it["x"])
        cur_group = [band[0]]
        for nx in band[1:]:
            prev = cur_group[-1]
            # Split into separate fragment groups when separated by a huge horizontal column gutter
            approx_prev_end = prev["x"] + max(prev.get("w", 0), len(prev["t"]) * 4.2)
            gap = nx["x"] - approx_prev_end
            if gap > col_gap_split:
                merged.append(_join_band_group(cur_group))
                cur_group = [nx]
            else:
                cur_group.append(nx)
        merged.append(_join_band_group(cur_group))
    return merged


def _join_band_group(group: list[dict]) -> dict:
    parts = [group[0]["t"]]
    for i in range(1, len(group)):
        prev_t = parts[-1]
        cur_t = group[i]["t"]
        # Rejoin split identifiers like "first" + "_name" or punctuation "," / ")"
        if cur_t.startswith(("_", ",", ".", ";", ")", "]", ":")):
            parts.append(cur_t)
        elif prev_t.endswith(("_", "(", "[")):
            parts.append(cur_t)
        else:
            parts.append(" " + cur_t)
    first = group[0]
    return {
        "x": first["x"],
        "y": first["y"],
        "fs": max(it.get("fs", 11.0) for it in group),
        "b": any(it.get("b", False) for it in group),
        "m": any(it.get("m", False) for it in group),
        "origin": "ocr" if all(it.get("origin") == "ocr" for it in group) else first.get("origin", "text"),
        "t": "".join(parts),
    }


def _prepare_clean_items(raw_items: list[dict], ph: float, origin: str = "text", min_x: float = 0.0) -> list[dict]:
    cleaned = []
    for it in raw_items:
        t = clean_line_text(it.get("t", ""))
        if not t:
            continue
        x = float(it.get("x", 0.0))
        y = float(it.get("y", 0.0))
        if min_x and x < min_x and len(t) < 25:
            continue
        if is_noise_glyph_line(t, y, ph):
            continue
        # Strip bottom standalone page numbers (in bottom footer region y < 58)
        if y < 58 and re.match(r"^\d{1,3}$", t):
            continue
        h = float(it.get("h", 0.0))
        raw_fs = float(it.get("fs", 0.0))
        fs = raw_fs if raw_fs > 0 else (round(h, 1) if h > 0 else 11.0)
        cleaned.append({
            "x": x,
            "y": y,
            "w": float(it.get("w", 0.0)),
            "fs": fs,
            "b": bool(it.get("b", False)),
            "m": bool(it.get("m", False)),
            "origin": it.get("origin", origin),
            "t": t,
        })
    return cleaned


def _merge_hybrid_items(sel_items: list[dict], ocr_items: list[dict], force_ocr_page: bool = False) -> list[dict]:
    """Combine selectable PDFKit lines with non-overlapping Vision OCR items (image code/table boxes)."""
    if force_ocr_page or not sel_items:
        return ocr_items
    if not ocr_items:
        return sel_items

    # First merge Vision OCR horizontal fragments so full lines compare cleanly
    ocr_merged = _cluster_same_y_fragments(ocr_items, y_tol=6.8, col_gap_split=95.0)
    sel_merged = _cluster_same_y_fragments(sel_items, y_tol=5.0, col_gap_split=95.0)

    combined = list(sel_merged)
    for o in ocr_merged:
        o_low = re.sub(r"\W+", "", o["t"].lower())
        collides = False
        for s in sel_merged:
            if abs(s["y"] - o["y"]) <= 11.5:
                s_low = re.sub(r"\W+", "", s["t"].lower())
                # Collision if same Y line already has selectable text covering this text or x-range
                if abs(s["x"] - o["x"]) <= 48.0 or (o_low and o_low in s_low) or (s_low and s_low in o_low):
                    collides = True
                    break
        if not collides:
            combined.append(o)
    return combined


def _extract_sql_vs_pyspark_rows(pages_items: list[tuple[int, list[dict], float]], cuts: list[int]) -> list[dict]:
    """Reconstruct Concept | SQL | PySpark rows across pages preserving multi-line cells."""
    c1, c2 = cuts
    out_events = []
    for pg_num, items, ph in pages_items:
        # Sort top-to-bottom within Y-bands
        ordered = sorted(items, key=lambda it: (-it["y"], it["x"]))
        # Separate page title/section headings (standalone numbered headings e.g. '3. Table Alterations')
        # and tabular lines (`Concept` header + 3 columns)
        rows_buffer = []
        current_band = None

        for it in ordered:
            t = it["t"]
            if re.match(r"^Concept\s+SQL", t, re.I) or t in ("SQL Query", "PySpark Equivalent", "Concept", "SQL", "PySpark"):
                continue
            if re.match(r"^(?:\d+\.\s+[A-Z]|SQL\s*&\s*PYSPARK\s+EQUIVALENT|DML\s+OPERATIONS|DDL\s+OPERATIONS|[A-Z][A-Z\s&/-]{4,36})$", t) and (it["x"] < 90 or "OPERATIONS" in t or "EQUIVALENT" in t):
                if current_band:
                    rows_buffer.append(current_band)
                    current_band = None
                out_events.append({"kind": "heading", "text": t, "page": pg_num, "origin": "text"})
                continue

            col = 0 if it["x"] < c1 else (1 if it["x"] < c2 else 2)
            # Check if PDFKit concatenated Concept + SQL + PySpark on one line
            split_m = re.match(
                r"^([A-Za-z][A-Za-z0-9\s/()\-]{1,28}?)\s+((?:SELECT|CREATE|USE|DROP|TRUNCATE|DESCRIBE|SHOW|ALTER|INSERT|UPDATE|DELETE|WITH)\b.+?)(?:\s+((?:from pyspark|df\.|spark\.|rdd\.).+))?$",
                t,
            )
            if split_m and col == 0:
                c_part = split_m.group(1).strip()
                s_part = split_m.group(2).strip()
                p_part = (split_m.group(3) or "").strip()
                if current_band and current_band["cols"][0] and current_band["y_bot"] - it["y"] >= 16:
                    rows_buffer.append(current_band)
                    current_band = None
                if not current_band:
                    current_band = {"y_top": it["y"], "y_bot": it["y"], "cols": [[], [], []], "page": pg_num}
                current_band["y_bot"] = min(current_band["y_bot"], it["y"])
                current_band["cols"][0].append(c_part)
                current_band["cols"][1].append(s_part)
                if p_part:
                    current_band["cols"][2].append(p_part)
                continue
            # Check if belongs to current row (y within 30pt and left concept started near/before or same concept row)
            if current_band is None:
                current_band = {"y_top": it["y"], "y_bot": it["y"], "cols": [[], [], []], "page": pg_num}
                current_band["cols"][col].append(t)
            else:
                gap_y = current_band["y_bot"] - it["y"]
                # Start new row when col 0 gets a new Concept below OR Y gap >= 26pt
                starts_new_concept = (col == 0 and current_band["cols"][0] and gap_y >= 10)
                large_row_gap = gap_y >= 24 and (not current_band["cols"][0] or col == 0 or (current_band["cols"][1] and col == 1 and gap_y >= 28))
                if starts_new_concept or large_row_gap:
                    rows_buffer.append(current_band)
                    current_band = {"y_top": it["y"], "y_bot": it["y"], "cols": [[], [], []], "page": pg_num}
                    current_band["cols"][col].append(t)
                else:
                    current_band["y_bot"] = min(current_band["y_bot"], it["y"])
                    current_band["cols"][col].append(t)

        if current_band:
            rows_buffer.append(current_band)

        # Group consecutive rows into a table block for that section/page
        clean_rows = []
        for rb in rows_buffer:
            c_txt = " ".join(rb["cols"][0]).strip()
            s_txt = "\n".join(rb["cols"][1]).strip()
            p_txt = "\n".join(rb["cols"][2]).strip()
            # Handle merged cell text when PDFKit merged Concept+SQL+PySpark onto 1 line (like in SQL VS PYSPARK 1/3)
            if c_txt and not s_txt and not p_txt:
                m = re.match(
                    r"^(.+?)\s+((?:SELECT|CREATE|USE|DROP|TRUNCATE|DESCRIBE|SHOW|ALTER|INSERT|UPDATE|DELETE|WITH)\b.+?)\s+((?:df\.|spark\.|from pyspark\b|rdd\.).+)$",
                    c_txt,
                )
                if m:
                    c_txt, s_txt, p_txt = m.group(1).strip(), m.group(2).strip(), m.group(3).strip()
            if c_txt or s_txt or p_txt:
                clean_rows.append([c_txt, s_txt, p_txt])

        if clean_rows:
            out_events.append({
                "kind": "table_rows",
                "headers": ["Concept", "SQL", "PySpark"],
                "rows": clean_rows,
                "page": pg_num,
                "origin": "text",
            })
    return out_events


def solve_document_layout(rel_path: str, geom_doc: dict | None, ocr_doc: dict | None) -> list[dict]:
    """Produce ordered line/table events across all pages of a PDF with coordinates & typography."""
    if not geom_doc and not ocr_doc:
        return []

    is_pure_ocr = rel_path in PURE_OCR_PDFS
    hybrid_spec = HYBRID_OCR_PDFS.get(rel_path)
    multi_spec = MULTI_COL_SPECS.get(rel_path)
    sql_pyspark_spec = SQL_VS_PYSPARK_PDFS.get(rel_path)

    page_count = geom_doc["pageCount"] if geom_doc else len(ocr_doc or {})
    events: list[dict] = []
    sql_pyspark_pages = []

    for pi in range(page_count):
        pg_num = pi + 1
        g_page = geom_doc["pages"][pi] if geom_doc and pi < len(geom_doc["pages"]) else None
        pw = float(g_page["pw"]) if g_page else 612.0
        ph = float(g_page["ph"]) if g_page else 792.0
        raw_sel = g_page["lines"] if g_page else []
        raw_ocr = (ocr_doc or {}).get(str(pg_num), [])

        min_x = multi_spec.get("min_x", 0.0) if multi_spec else 0.0
        sel_items = _prepare_clean_items(raw_sel, ph, origin="text", min_x=min_x) if not is_pure_ocr else []
        ocr_items = _prepare_clean_items(raw_ocr, ph, origin="ocr", min_x=min_x) if (is_pure_ocr or hybrid_spec) else []

        if is_pure_ocr:
            # Keep widely spaced table cells / multi-column entries separate before column splitting
            page_items = _cluster_same_y_fragments(ocr_items, y_tol=6.8, col_gap_split=22.0)
        elif hybrid_spec:
            force_ocr = isinstance(hybrid_spec, set) and pg_num in hybrid_spec
            page_items = _merge_hybrid_items(sel_items, ocr_items, force_ocr_page=force_ocr)
        else:
            page_items = _cluster_same_y_fragments(sel_items, y_tol=5.0, col_gap_split=22.0 if (multi_spec or sql_pyspark_spec) else 150.0)

        if not page_items:
            continue

        # Skip raw TOC / pure copyright cover pages cleanly
        if is_raw_toc_page_lines([it["t"] for it in page_items]):
            continue

        if sql_pyspark_spec:
            sql_pyspark_pages.append((pg_num, page_items, ph))
            continue

        if multi_spec:
            cuts = multi_spec["cuts"]
            banner_y = multi_spec.get("banner_y_p1", 0) if pg_num == 1 else multi_spec.get("banner_y_all", 0)
            banners = [it for it in page_items if banner_y and it["y"] >= banner_y]
            body = [it for it in page_items if not (banner_y and it["y"] >= banner_y)]

            ordered_page_items = sorted(banners, key=lambda it: (-it["y"], it["x"]))
            num_cols = len(cuts) + 1
            for col_idx in range(num_cols):
                lo = -1e9 if col_idx == 0 else cuts[col_idx - 1]
                hi = 1e9 if col_idx == num_cols - 1 else cuts[col_idx]
                col_items = [it for it in body if lo <= it["x"] < hi]
                col_items.sort(key=lambda it: (-it["y"], it["x"]))
                # Re-merge tight same-Y fragments within this single column (like Operators | Functionality in PYTHON CHEATSHEET 1)
                col_merged = _cluster_same_y_fragments(col_items, y_tol=5.0, col_gap_split=300.0)
                ordered_page_items.extend(col_merged)
        else:
            # Single-column flow sorted strictly visually (Y desc, X asc)
            # Detect local 2-column side-by-side comparison boxes (e.g. Pros vs Cons in PySpark 56 P5 or SVN vs GIT)
            ordered_page_items = _order_single_col_with_local_tables(page_items, pw)
            ordered_page_items = strip_inline_toc_index_block(ordered_page_items)

        # Strip trailing/leading lone page number artifacts if any survived
        while ordered_page_items and re.match(r"^\d{1,3}$", ordered_page_items[-1]["t"]):
            ordered_page_items.pop()

        for idx_it, it in enumerate(ordered_page_items):
            it["page"] = pg_num
            nxt_t = ordered_page_items[idx_it + 1]["t"].strip() if idx_it + 1 < len(ordered_page_items) else ""
            # Split inline SQL SELECT clause glued to prose ("... use the SELECT DeptID, MAX(Salary) MAX()..." + next "FROM Employee")
            if not re.match(r"^(?:SELECT|WITH|INSERT|UPDATE|DELETE|CREATE)\b", it["t"], re.I):
                m_tail_sql = re.match(
                    r"^(.+?)\s+(SELECT\s+(?:\*(?:\s+FROM\b.*)?|DISTINCT\s+\S+(?:\s*,\s*\S+)*(?:\s+FROM\b.*)?|(?:[A-Za-z_]\w*(?:\s*\([^)]*\))?)(?:\s*,\s*(?:[A-Za-z_]\w*(?:\s*\([^)]*\))?|\*))*\s*(?:FROM\b.*)?))$",
                    it["t"],
                )
                if m_tail_sql and (re.search(r"\bFROM\b", m_tail_sql.group(2), re.I) or re.match(r"^FROM\b", nxt_t, re.I)):
                    pref_sql, sql_tail = m_tail_sql.group(1).strip(), m_tail_sql.group(2).strip()
                    if len(pref_sql) >= 5:
                        events.append({"kind": "line", **{**it, "t": pref_sql}})
                        events.append({"kind": "line", **{**it, "t": sql_tail, "m": True}})
                        continue
                if re.match(r"^FROM\b", nxt_t, re.I):
                    m_mid_sql = re.search(
                        r"\b(SELECT\s+(?:\*|DISTINCT\s+[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*|(?:[A-Za-z_]\w*\s*\([^)]*\)|[A-Za-z_]\w*)(?:\s*,\s*(?:[A-Za-z_]\w*\s*\([^)]*\)|[A-Za-z_]\w*))*))\s+",
                        it["t"],
                    )
                    if m_mid_sql:
                        sql_chunk = m_mid_sql.group(1).strip()
                        prose_clean = (it["t"][:m_mid_sql.start()] + " " + it["t"][m_mid_sql.end():]).strip()
                        prose_clean = re.sub(r"\s{2,}", " ", prose_clean)
                        if prose_clean:
                            events.append({"kind": "line", **{**it, "t": prose_clean}})
                        events.append({"kind": "line", **{**it, "t": sql_chunk, "m": True}})
                        continue
            # Split out faux-bold duplicated Q&A or Topic headings glued onto the end/middle of another PDFKit line
            m_inline_q = re.search(r"^(.*?)\s+([A-Z][^?.!\n]{8,160}\?)\s+\2(.*)$", it["t"])
            if m_inline_q and m_inline_q.group(1).strip():
                prefix, q_txt, tail = m_inline_q.group(1).strip(), m_inline_q.group(2).strip(), m_inline_q.group(3).strip()
                events.append({"kind": "line", **{**it, "t": prefix}})
                events.append({"kind": "line", **{**it, "t": q_txt, "fs": max(float(it.get("fs", 11)), 14.0)}})
                if tail:
                    events.append({"kind": "line", **{**it, "t": tail}})
                continue
            m_inline_hdr = None
            if not re.match(r"^(?:Question\s+\d+|Q\d+[\.:]|\d{1,4}[\.\)]|[•◦*-])", it["t"].lstrip(), re.I):
                m_inline_hdr = re.search(r"^(.*?[\.\)\:,;])\s+((?:Advantages\s+and\s+Disadvantages\s+of|What\s+is\s+|Difference\s+[Bb]etween\s+)[A-Za-z0-9\s\-(),?/]+)$", it["t"])
            if m_inline_hdr and len(m_inline_hdr.group(1).strip()) >= 25:
                prefix, h_txt = m_inline_hdr.group(1).strip(), m_inline_hdr.group(2).strip()
                events.append({"kind": "line", **{**it, "t": prefix}})
                events.append({"kind": "line", **{**it, "t": h_txt, "fs": max(float(it.get("fs", 11)), 14.0)}})
                continue
            events.append({"kind": "line", **it})

        # Add subtle soft page boundary marker so parser tracks sourcePages accurately WITHOUT breaking flow
        events.append({"kind": "page_end", "page": pg_num})

    if sql_pyspark_spec and sql_pyspark_pages:
        return _extract_sql_vs_pyspark_rows(sql_pyspark_pages, sql_pyspark_spec["cuts"])

    return events


def _order_single_col_with_local_tables(items: list[dict], pw: float) -> list[dict]:
    """Sort single-column items top-to-bottom; handle side-by-side 2-col table rows when aligned horizontally."""
    # First group items by Y-bands (tol 5.5pt)
    if not items:
        return []
    ordered = sorted(items, key=lambda it: (-it["y"], it["x"]))
    bands: list[list[dict]] = []
    for it in ordered:
        if not bands or abs(bands[-1][0]["y"] - it["y"]) > 5.5:
            bands.append([it])
        else:
            bands[-1].append(it)

    result = []
    for band in bands:
        band.sort(key=lambda it: it["x"])
        if len(band) == 1:
            result.append(band[0])
            continue
        # If multiple items share exact same Y: check if it's a side-by-side 2-col cell pair vs close phrase fragments
        approx_end = band[0]["x"] + max(band[0].get("w", 0), len(band[0]["t"]) * 4.5)
        max_gap = max(band[i]["x"] - (band[i - 1]["x"] + max(band[i - 1].get("w", 0), len(band[i - 1]["t"]) * 4.5)) for i in range(1, len(band)))
        if len(band) >= 2 and max_gap > 35:
            # If both horizontal fragments are Python/PySpark code lines sitting side-by-side, do NOT join with '|'
            if all(re.search(r"^(?:from |import |def |#|spark\.|df\d*[.=]|rdd\d*[.=]|[a-z_]\w*\s*=)", it["t"].strip()) for it in band):
                result.extend(band)
            else:
                # Side-by-side table row (e.g. LINUX: "ls" | "List contents" | "ls -l", or SQL 100+ table row: "1 | Alice | 101")
                result.append({
                    "x": band[0]["x"],
                    "y": band[0]["y"],
                    "fs": max(it.get("fs", 11.0) for it in band),
                    "b": band[0].get("b", False),
                    "m": any(it.get("m", False) for it in band),
                    "origin": "ocr" if any(it.get("origin") == "ocr" for it in band) else "text",
                    "cells": [it["t"] for it in band],
                    "cell_xs": [it["x"] for it in band],
                    "t": " | ".join(it["t"] for it in band),
                })
        else:
            result.append(_join_band_group(band))
    return result
