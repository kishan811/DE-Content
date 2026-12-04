"""Build all 29 semantic JSON content bundles in docs/data/ from local PDF/TXT/DOCX + Vision OCR sources."""

from __future__ import annotations
import json
import os
import re
import sys

ROOT = "/Users/kishansinghal/Downloads/DE Content"
SCRATCH = "/Users/kishansinghal/.gemini/antigravity/brain/1e8f1b9e-cabc-43c2-966a-7c2fbe07ae6e/scratch"
DOCS_DATA = os.path.join(ROOT, "docs", "data")

sys.path.insert(0, os.path.join(ROOT, "scripts"))
from lib.layout_solver import solve_document_layout, PURE_OCR_PDFS, HYBRID_OCR_PDFS
from lib.semantic_parser import parse_document_events, parse_plain_text_document


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# Known source PDFs where embedded PNG code images were physically clipped in the original document
KNOWN_CLIPPED_SECTIONS = {
    "CORE TOPICS/PYTHON/CODING Q&A/PYTHON - 29 PROGRAMS FOR DATA ENGINEERS.pdf": {
        "28": "Source PDF code box for Problem #28 clips its top function signature line in the original PDF."
    },
    "CORE TOPICS/PYTHON/CODING Q&A/70 PANDAS CODING.pdf": {
        "53": "Source PDF code box for Problem #53 clips at the bottom border in the original PDF.",
        "59": "Source PDF code box for Problem #59 clips at the bottom border in the original PDF.",
        "63": "Source PDF code box for Problem #63 clips at the bottom border in the original PDF.",
        "65": "Source PDF code box for Problem #65 clips at the bottom border in the original PDF.",
    },
}


def build_source_index(raw_geom: dict, raw_td: dict) -> tuple[dict[tuple[str, str], str], dict[str, str]]:
    """Map exact relative source paths by (parent_rel_folder, filename_stem) and exact relPath."""
    all_paths = sorted(
        list(raw_geom.keys())
        + list(raw_td.get("core_txt", {}).keys())
        + list(raw_td.get("docx", {}).keys())
        + list(raw_td.get("txt", {}).keys())
    )
    by_slug: dict[str, list[str]] = {}
    for p in all_paths:
        stem = os.path.splitext(os.path.basename(p))[0]
        by_slug.setdefault(slugify(stem), []).append(p)
    return all_paths, by_slug


def find_source_file(
    expected_prefix: str,
    doc_id: str,
    doc_title: str,
    all_paths: list[str],
    used: set[str],
) -> str | None:
    """Resolve the exact PDF/TXT/DOCX source path matching an existing doc entry."""
    candidates = [p for p in all_paths if p.startswith(expected_prefix) and p not in used]
    title_norm = re.sub(r"\s*\([^)]*\)$", "", doc_title).strip()
    target_slugs = [doc_id, slugify(title_norm)]
    # Check exact stem slug match first
    for ts in target_slugs:
        for p in candidates:
            stem_slug = slugify(os.path.splitext(os.path.basename(p))[0])
            if stem_slug == ts:
                return p
    # Fallback relaxed comparison (handles DATA WAREHOSUING / PYSAPRK typos & Expedia - 3+)
    for ts in target_slugs:
        ts_clean = re.sub(r"-(?:\d+|plus)$", "", ts)
        for p in candidates:
            stem_slug = slugify(os.path.splitext(os.path.basename(p))[0])
            if stem_slug.replace("-", "") == ts.replace("-", "") or (ts_clean and ts_clean == stem_slug):
                return p
    return candidates[0] if len(candidates) == 1 else None


def build_doc_object(
    doc_id: str,
    title: str,
    category: str,
    kind: str,
    rel_src: str,
    raw_geom: dict,
    vision_ocr: dict,
    raw_td: dict,
    orig_page_count: int = 1,
) -> dict:
    """Create one semantically structured document entry."""
    ext = os.path.splitext(rel_src)[1].lower() if rel_src else ""
    extraction_mode = "pdf-geometry"
    ocr_pages: list[int] = []

    if rel_src in raw_td.get("core_txt", {}):
        text_body = raw_td["core_txt"][rel_src]
        sections = parse_plain_text_document(text_body, title, doc_hint=f"{category} {rel_src}")
        page_count = 1
        extraction_mode = "text"
    elif rel_src in raw_td.get("txt", {}):
        text_body = raw_td["txt"][rel_src]
        sections = parse_plain_text_document(text_body, title, doc_hint=f"{category} {rel_src}")
        page_count = max(1, orig_page_count)
        extraction_mode = "text"
    elif rel_src in raw_td.get("docx", {}):
        text_body = raw_td["docx"][rel_src]
        sections = parse_plain_text_document(text_body, title, doc_hint=f"{category} {rel_src}")
        page_count = 1
        extraction_mode = "docx"
    else:
        gdoc = raw_geom.get(rel_src)
        odoc = vision_ocr.get(rel_src)
        page_count = gdoc["pageCount"] if gdoc else (len(odoc) if odoc else orig_page_count)
        if rel_src in PURE_OCR_PDFS:
            extraction_mode = "vision-ocr"
            ocr_pages = sorted(int(k) for k in (odoc or {}).keys())
        elif rel_src in HYBRID_OCR_PDFS:
            extraction_mode = "hybrid-geometry-ocr"
            spec = HYBRID_OCR_PDFS[rel_src]
            ocr_pages = sorted(spec) if isinstance(spec, set) else sorted(int(k) for k in (odoc or {}).keys())

        events = solve_document_layout(rel_src, gdoc, odoc)
        sections = parse_document_events(events, title, doc_hint=f"{category} {title} {rel_src}")

    # Annotate known PDF-clipped source flags without altering original text
    clipped_map = KNOWN_CLIPPED_SECTIONS.get(rel_src, {})
    doc_flags: list[str] = []
    for sec in sections:
        sec_title = sec["title"]
        m_num = re.match(r"^(?:Q|Problem\s*)?(\d+)\.", sec_title)
        q_num = m_num.group(1) if m_num else (sec.get("badge", "").lstrip("Q") if sec.get("badge", "").startswith("Q") else "")
        if q_num and q_num in clipped_map:
            msg = clipped_map[q_num]
            if msg not in sec["reviewFlags"]:
                sec["reviewFlags"].append(msg)
        for rf in sec.get("reviewFlags", []):
            if rf not in doc_flags:
                doc_flags.append(rf)

    # Guarantee non-empty section fallback if a single-page cover PDF yielded only stripped copyright boilerplate
    if not sections:
        sections = [{
            "id": "sec-1",
            "title": title,
            "type": "reference",
            "badge": "Note",
            "sourcePages": [1],
            "origin": extraction_mode,
            "reviewFlags": ["No extractable body text after boilerplate filtering; verify source document."],
            "blocks": [{"kind": "callout", "tone": "review", "title": "Empty Extract", "text": "No text blocks extracted from source document."}],
        }]
        doc_flags.append("Empty section fallback triggered.")

    return {
        "id": doc_id,
        "title": title,
        "category": category,
        "kind": kind,
        "pageCount": page_count,
        "sectionCount": len(sections),
        "source": {
            "document": rel_src,
            "pageCount": page_count,
            "extraction": extraction_mode,
            "ocrPages": ocr_pages,
            "reviewFlags": doc_flags,
        },
        "sections": sections,
    }


def main():
    print("Loading extracted sources from scratch...")
    with open(os.path.join(SCRATCH, "raw_geom.json")) as f:
        raw_geom = json.load(f)
    with open(os.path.join(SCRATCH, "vision_ocr.json")) as f:
        vision_ocr = json.load(f)
    with open(os.path.join(SCRATCH, "raw_text_docx.json")) as f:
        raw_td = json.load(f)
    with open(os.path.join(SCRATCH, "schema_map.json")) as f:
        schema_map = json.load(f)

    all_paths, _ = build_source_index(raw_geom, raw_td)
    used_paths: set[str] = set()

    # ------------------------------------------------------------------
    # 1. Core Topics (docs/data/core/*.json + index.json)
    # ------------------------------------------------------------------
    with open(os.path.join(DOCS_DATA, "core", "index.json")) as f:
        core_index = json.load(f)
    core_idx_map = {item["id"]: item for item in core_index}

    for fname, info in sorted(schema_map["core"].items()):
        meta = dict(info["meta"])
        folder_name = meta["folder"]
        new_subfolders = []
        tot_pages = 0
        tot_docs = 0

        for sf in info["subfolders"]:
            raw_sub = sf.get("rawName", "")
            prefix = f"CORE TOPICS/{folder_name}/" + (f"{raw_sub}/" if raw_sub else "")
            new_docs = []
            for d in sf["docs"]:
                src = find_source_file(prefix, d["id"], d["title"], all_paths, used_paths)
                if not src:
                    # Try category root if folder structure differed
                    src = find_source_file(f"CORE TOPICS/{folder_name}/", d["id"], d["title"], all_paths, used_paths)
                if not src:
                    raise RuntimeError(f"Missing source for core/{fname} doc {d['id']} under {prefix}")
                used_paths.add(src)
                doc_obj = build_doc_object(
                    d["id"], d["title"], meta["title"], d.get("kind", "notes"), src, raw_geom, vision_ocr, raw_td
                )
                new_docs.append(doc_obj)
                tot_pages += doc_obj["pageCount"]
                tot_docs += 1
            new_subfolders.append({**sf, "docs": new_docs})

        meta["totalDocs"] = tot_docs
        meta["totalPages"] = tot_pages
        meta["subfolders"] = new_subfolders
        out_path = os.path.join(DOCS_DATA, "core", fname)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
        if meta["id"] in core_idx_map:
            core_idx_map[meta["id"]]["totalDocs"] = tot_docs
            core_idx_map[meta["id"]]["totalPages"] = tot_pages
        print(f"  Built core/{fname}: {tot_docs} docs, {tot_pages} src pages, {sum(d['sectionCount'] for sf in new_subfolders for d in sf['docs'])} semantic sections")

    with open(os.path.join(DOCS_DATA, "core", "index.json"), "w", encoding="utf-8") as f:
        json.dump(core_index, f, ensure_ascii=False, indent=2)

    # ------------------------------------------------------------------
    # 2. GCP Services & Certifications (docs/data/gcp/*.json + index.json)
    # ------------------------------------------------------------------
    with open(os.path.join(DOCS_DATA, "gcp", "index.json")) as f:
        gcp_index = json.load(f)
    gcp_idx_map = {item["id"]: item for item in gcp_index.get("services", []) + gcp_index.get("certifications", [])}

    for fname, info in sorted(schema_map["gcp"].items()):
        meta = dict(info["meta"])
        folder_name = meta["folder"]
        prefix = (
            f"GCP/CERTIFICATIONS/{folder_name}/"
            if meta.get("kind") == "certification"
            else f"GCP/GCP SERVICES/{folder_name}/"
        )
        new_docs = []
        tot_pages = 0
        for d in info["docs"]:
            src = find_source_file(prefix, d["id"], d["title"], all_paths, used_paths)
            if not src:
                raise RuntimeError(f"Missing source for gcp/{fname} doc {d['id']} under {prefix}")
            used_paths.add(src)
            doc_obj = build_doc_object(
                d["id"], d["title"], meta["title"], d.get("kind", "notes"), src, raw_geom, vision_ocr, raw_td
            )
            new_docs.append(doc_obj)
            tot_pages += doc_obj["pageCount"]

        meta["totalDocs"] = len(new_docs)
        meta["totalPages"] = tot_pages
        meta["docs"] = new_docs
        with open(os.path.join(DOCS_DATA, "gcp", fname), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
        if meta["id"] in gcp_idx_map:
            gcp_idx_map[meta["id"]]["totalDocs"] = len(new_docs)
            gcp_idx_map[meta["id"]]["totalPages"] = tot_pages
        print(f"  Built gcp/{fname}: {len(new_docs)} docs, {tot_pages} src pages, {sum(d['sectionCount'] for d in new_docs)} semantic sections")

    with open(os.path.join(DOCS_DATA, "gcp", "index.json"), "w", encoding="utf-8") as f:
        json.dump(gcp_index, f, ensure_ascii=False, indent=2)

    # ------------------------------------------------------------------
    # 3. Additional (interviews, personal-notes, resumes, career-prep, index)
    # ------------------------------------------------------------------
    with open(os.path.join(DOCS_DATA, "additional", "index.json")) as f:
        add_index = json.load(f)

    # 3a. Interviews
    with open(os.path.join(DOCS_DATA, "additional", "interviews.json")) as f:
        iv_data = json.load(f)
    iv_pages = 0
    iv_docs = 0
    for comp in iv_data["companies"]:
        # Match directory under ADDITIONAL/30 INTERVIEW EXPEREINCES/
        comp_slug = comp["id"]
        # find matching company folder
        cand_dirs = sorted(set(
            "/".join(p.split("/")[:3]) + "/"
            for p in all_paths
            if p.startswith("ADDITIONAL/30 INTERVIEW EXPEREINCES/") and p not in used_paths
        ))
        matched_dir = next((cd for cd in cand_dirs if slugify(cd.split("/")[2]) == comp_slug), None)
        if not matched_dir:
            matched_dir = next((cd for cd in cand_dirs if comp_slug in slugify(cd.split("/")[2])), None)
        new_docs = []
        c_pages = 0
        for d in comp["docs"]:
            src = find_source_file(matched_dir or "ADDITIONAL/30 INTERVIEW EXPEREINCES/", d["id"], d["title"], all_paths, used_paths)
            if not src:
                raise RuntimeError(f"Missing interview source for {comp['id']} / {d['id']}")
            used_paths.add(src)
            doc_obj = build_doc_object(
                d["id"], d["title"], comp["company"], "interview-experience", src, raw_geom, vision_ocr, raw_td
            )
            new_docs.append(doc_obj)
            c_pages += doc_obj["pageCount"]
            iv_docs += 1
        comp["docs"] = new_docs
        comp["totalDocs"] = len(new_docs)
        comp["totalPages"] = c_pages
        iv_pages += c_pages
    with open(os.path.join(DOCS_DATA, "additional", "interviews.json"), "w", encoding="utf-8") as f:
        json.dump(iv_data, f, ensure_ascii=False, indent=2)
    add_index["interviews"]["docCount"] = iv_docs
    add_index["interviews"]["pageCount"] = iv_pages
    print(f"  Built additional/interviews.json: {iv_docs} docs, {iv_pages} src pages")

    # 3b. Personal Notes
    with open(os.path.join(DOCS_DATA, "additional", "personal-notes.json")) as f:
        pn_data = json.load(f)
    pn_pages = 0
    pn_docs = 0
    for grp in pn_data["groups"]:
        new_docs = []
        g_pages = 0
        for d in grp["docs"]:
            src = find_source_file("ADDITIONAL/MY PERSONAL NOTES/", d["id"], d["title"], all_paths, used_paths)
            if not src:
                raise RuntimeError(f"Missing personal note source for {grp['id']} / {d['id']}")
            used_paths.add(src)
            doc_obj = build_doc_object(
                d["id"], d["title"], grp["title"], "notes", src, raw_geom, vision_ocr, raw_td, orig_page_count=d.get("pageCount", 1)
            )
            new_docs.append(doc_obj)
            g_pages += doc_obj["pageCount"]
            pn_docs += 1
        grp["docs"] = new_docs
        grp["totalDocs"] = len(new_docs)
        grp["totalPages"] = g_pages
        pn_pages += g_pages
    with open(os.path.join(DOCS_DATA, "additional", "personal-notes.json"), "w", encoding="utf-8") as f:
        json.dump(pn_data, f, ensure_ascii=False, indent=2)
    add_index["personalNotes"]["docCount"] = pn_docs
    add_index["personalNotes"]["pageCount"] = pn_pages
    print(f"  Built additional/personal-notes.json: {pn_docs} docs, {pn_pages} src pages")

    # 3c. Resumes (guides + templates)
    with open(os.path.join(DOCS_DATA, "additional", "resumes.json")) as f:
        rs_data = json.load(f)
    new_guides = []
    for d in rs_data.get("guides", []):
        src = find_source_file("ADDITIONAL/RESUMEs/", d["id"], d["title"], all_paths, used_paths)
        if not src:
            raise RuntimeError(f"Missing resume guide source for {d['id']}")
        used_paths.add(src)
        new_guides.append(build_doc_object(d["id"], d["title"], "Resumes & Guides", "resume-guide", src, raw_geom, vision_ocr, raw_td))
    new_templates = []
    for d in rs_data.get("templates", []):
        src = find_source_file("ADDITIONAL/RESUMEs/RESUME TEMPLATEs/", d["id"], d["title"], all_paths, used_paths)
        if not src:
            raise RuntimeError(f"Missing resume template source for {d['id']}")
        used_paths.add(src)
        new_templates.append(build_doc_object(d["id"], d["title"], "Resume Templates", "resume-template", src, raw_geom, vision_ocr, raw_td))
    rs_data["guides"] = new_guides
    rs_data["templates"] = new_templates
    with open(os.path.join(DOCS_DATA, "additional", "resumes.json"), "w", encoding="utf-8") as f:
        json.dump(rs_data, f, ensure_ascii=False, indent=2)
    add_index["resumes"]["guideCount"] = len(new_guides)
    add_index["resumes"]["templateCount"] = len(new_templates)
    print(f"  Built additional/resumes.json: {len(new_guides)} guides, {len(new_templates)} templates")

    # 3d. Career Prep Modules
    with open(os.path.join(DOCS_DATA, "additional", "career-prep.json")) as f:
        cp_data = json.load(f)
    cp_idx_map = {m["id"]: m for m in add_index["careerModules"]}
    for mod in cp_data["modules"]:
        prefix = f"ADDITIONAL/{mod['folder']}/"
        new_docs = []
        m_pages = 0
        for d in mod["docs"]:
            src = find_source_file(prefix, d["id"], d["title"], all_paths, used_paths)
            if not src:
                raise RuntimeError(f"Missing career-prep source for {mod['id']} / {d['id']} under {prefix}")
            used_paths.add(src)
            doc_obj = build_doc_object(d["id"], d["title"], mod["title"], "career-guide", src, raw_geom, vision_ocr, raw_td)
            new_docs.append(doc_obj)
            m_pages += doc_obj["pageCount"]
        mod["docs"] = new_docs
        mod["totalDocs"] = len(new_docs)
        mod["totalPages"] = m_pages
        if mod["id"] in cp_idx_map:
            cp_idx_map[mod["id"]]["totalDocs"] = len(new_docs)
            cp_idx_map[mod["id"]]["totalPages"] = m_pages
    with open(os.path.join(DOCS_DATA, "additional", "career-prep.json"), "w", encoding="utf-8") as f:
        json.dump(cp_data, f, ensure_ascii=False, indent=2)
    print(f"  Built additional/career-prep.json: {len(cp_data['modules'])} modules")

    with open(os.path.join(DOCS_DATA, "additional", "index.json"), "w", encoding="utf-8") as f:
        json.dump(add_index, f, ensure_ascii=False, indent=2)

    unused = sorted(set(all_paths) - used_paths)
    print(f"\nDONE! Used {len(used_paths)}/{len(all_paths)} source files. Unused: {unused}")


if __name__ == "__main__":
    main()
