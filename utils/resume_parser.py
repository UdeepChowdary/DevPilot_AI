"""
Resume Parser — extracts text and sections from PDF, DOCX, or TXT uploads.
Uses PyMuPDF (layout-aware) for PDF parsing, python-docx for Word docs, and regex for section & bullet detection.
"""

import re
import io
import fitz  # PyMuPDF

try:
    import docx
    DOCX_AVAILABLE = True
except ImportError:
    DOCX_AVAILABLE = False

from utils.constants import ACTION_VERBS  # Single source of truth


_HEADER_SEP = r"\s*(?:&|and|\/|\+|,)\s*"


def _compound_section_pattern(primary: str, secondary: str | None = None) -> re.Pattern:
    """Compile a case-insensitive regex matching single or compound section headers."""
    tail = secondary if secondary is not None else primary
    return re.compile(rf"^{primary}(?:{_HEADER_SEP}{tail})*$", re.IGNORECASE)


_SUMMARY_CORE = (
    r"(?:(?:professional|career|executive|personal)\s+)?"
    r"(?:summary|objective|profile|about(?:\s+me)?|overview|biography)"
)
_EXPERIENCE_MODS = r"(?:work|professional|relevant|employment|internship|industry|software\s+engineering|engineering|practical|career)"
_EXPERIENCE_CORE = (
    rf"(?:{_EXPERIENCE_MODS}(?:{_HEADER_SEP}{_EXPERIENCE_MODS})*\s+)?"
    r"(?:experience|history|background|employment|internships?|work)"
)
_EDUCATION_CORE = (
    r"(?:(?:education|academic|academics|qualifications?|degrees?|educational\s+background|academic\s+background)"
    r"(?:\s*(?:&|and|\/)\s*(?:education|qualifications?|degrees?|training|coursework))?)"
)
_SKILLS_CORE = (
    r"(?:(?:technical|core|key|professional|programming|software)\s+)?"
    r"(?:skills|competencies|technologies|tools|stack|tech\s+stack|frameworks|expertise|proficiencies)"
)
_SKILLS_SECONDARY = rf"(?:{_SKILLS_CORE}|languages|libraries|platforms)"
_PROJECTS_MODS = r"(?:key|featured|personal|academic|technical|selected|major|capstone|engineering|software|research)"
_PROJECTS_CORE = (
    rf"(?:{_PROJECTS_MODS}(?:{_HEADER_SEP}{_PROJECTS_MODS})*\s+)?"
    r"(?:projects|portfolio|open\s+source)"
)
_CERTIFICATIONS_CORE = (
    r"(?:(?:professional|technical)\s+)?"
    r"(?:certifications?|certificates?|licenses?|awards?|achievements?|honors?|recognition)"
)
_CERTIFICATIONS_SECONDARY = rf"(?:{_CERTIFICATIONS_CORE}|courses)"
_EXTRACURRICULAR_CORE = r"(?:(?:extra|co)(?:\s*-\s*|\s+)?curricular(?:s|\s+activities|\s+involvement)?)"
_LEADERSHIP_CORE = (
    rf"(?:leadership|{_EXTRACURRICULAR_CORE}|volunteer(?:\s+experience|\s+work)?|"
    r"positions\s+of\s+responsibility|community\s+involvement)"
)

# Comprehensive section header patterns (supports compound headings like "Certifications & Awards")
SECTION_PATTERNS = {
    "summary": _compound_section_pattern(_SUMMARY_CORE),
    "experience": _compound_section_pattern(_EXPERIENCE_CORE),
    "education": re.compile(rf"^{_EDUCATION_CORE}$", re.IGNORECASE),
    "skills": _compound_section_pattern(_SKILLS_CORE, _SKILLS_SECONDARY),
    "projects": _compound_section_pattern(_PROJECTS_CORE),
    "certifications": _compound_section_pattern(_CERTIFICATIONS_CORE, _CERTIFICATIONS_SECONDARY),
    "leadership": _compound_section_pattern(_LEADERSHIP_CORE),
    "publications": _compound_section_pattern(r"(?:publications?|research\s+papers?|patents?)"),
}

# Granular extra section patterns so distinct sections (e.g. Extracurriculars after Leadership)
# are preserved separately in Parsed Content instead of merging into a parent bucket.
_EXTRA_SECTION_PATTERNS = {
    "extracurricular": _compound_section_pattern(
        _EXTRACURRICULAR_CORE,
        rf"(?:{_EXTRACURRICULAR_CORE}|volunteer(?:\s+experience|\s+work)?|community\s+(?:service|involvement))",
    ),
    "volunteering": _compound_section_pattern(
        r"(?:volunteer(?:ing|\s+experience|\s+work)?|community\s+(?:service|involvement))"
    ),
    "coursework": _compound_section_pattern(r"(?:relevant\s+|key\s+)?(?:coursework|courses)"),
    "hackathons": _compound_section_pattern(r"(?:hackathons?|coding\s+competitions?|competitions?)"),
    "profiles": _compound_section_pattern(
        r"(?:(?:coding|online|developer|social|competitive\s+programming)\s+profiles?|competitive\s+programming)"
    ),
    "interests": _compound_section_pattern(r"(?:personal\s+)?(?:interests|hobbies)"),
    "references": re.compile(r"^references(?:\s+available\s+upon\s+request)?$", re.IGNORECASE),
    "declaration": re.compile(r"^declaration$", re.IGNORECASE),
}
_STANDALONE_EXTRA_PATTERNS = {
    "languages": _compound_section_pattern(r"(?:spoken\s+|known\s+)?languages"),
}


MAX_RESUME_SIZE = 10 * 1024 * 1024  # 10 MB limit to protect against OOM / DoS
MAX_PDF_PAGES = 30  # Max 30 pages limit to protect against PDF-based DoS
MAX_DOCX_PARAGRAPHS = 1500  # Max paragraphs to protect against DOCX XML bombs


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Extract raw text from PDF bytes using PyMuPDF.
    Sorts blocks topologically (top-to-bottom, left-to-right) for multi-column resumes.
    Enforces MAX_RESUME_SIZE and MAX_PDF_PAGES limits.
    """
    if len(file_bytes) > MAX_RESUME_SIZE:
        raise ValueError(
            f"Uploaded file exceeds the maximum allowed size of {MAX_RESUME_SIZE // (1024 * 1024)} MB. "
            "Please upload a standard 1-3 page resume."
        )
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    if len(doc) > MAX_PDF_PAGES:
        page_count = len(doc)
        doc.close()
        raise ValueError(
            f"Resume exceeds maximum limit of {MAX_PDF_PAGES} pages ({page_count} pages detected). "
            "Please upload a standard 1-3 page resume."
        )
    pages_text = []
    for page in doc:
        blocks = page.get_text("blocks", sort=True)
        page_lines = []
        for block in blocks:
            block_text = block[4].strip()
            if block_text:
                page_lines.append(block_text)
        pages_text.append("\n".join(page_lines))
    doc.close()
    return "\n\n".join(pages_text)


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from Word .docx file bytes including tables."""
    if len(file_bytes) > MAX_RESUME_SIZE:
        raise ValueError(
            f"Uploaded file exceeds the maximum allowed size of {MAX_RESUME_SIZE // (1024 * 1024)} MB. "
            "Please upload a standard 1-3 page resume."
        )
    if not DOCX_AVAILABLE:
        raise ImportError("python-docx is not installed. Please install it to parse .docx files.")

    doc = docx.Document(io.BytesIO(file_bytes))
    if len(doc.paragraphs) > MAX_DOCX_PARAGRAPHS:
        raise ValueError(
            f"Document exceeds maximum paragraph limit of {MAX_DOCX_PARAGRAPHS}. "
            "Please upload a standard 1-3 page resume."
        )
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]

    # Also extract any table content
    for table in doc.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                paragraphs.append(row_text)

    return "\n".join(paragraphs)


def extract_text_from_txt(file_bytes: bytes) -> str:
    """Decode plain text file bytes with encoding fallbacks."""
    if len(file_bytes) > MAX_RESUME_SIZE:
        raise ValueError(
            f"Uploaded file exceeds the maximum allowed size of {MAX_RESUME_SIZE // (1024 * 1024)} MB. "
            "Please upload a standard 1-3 page resume."
        )
    for encoding in ("utf-8", "latin-1", "utf-16", "cp1252"):
        try:
            return file_bytes.decode(encoding)
        except (UnicodeDecodeError, LookupError):
            continue
    return file_bytes.decode("utf-8", errors="replace")


def extract_text(uploaded_file) -> str:
    """
    Given a Streamlit UploadedFile, return extracted plain text.
    Supports .pdf, .docx, and .txt files. Enforces MAX_RESUME_SIZE guard.
    """
    if hasattr(uploaded_file, "seek"):
        uploaded_file.seek(0)
    file_bytes = uploaded_file.read(MAX_RESUME_SIZE + 1)
    if len(file_bytes) > MAX_RESUME_SIZE:
        raise ValueError(
            f"Uploaded file exceeds the maximum allowed size of {MAX_RESUME_SIZE // (1024 * 1024)} MB. "
            "Please upload a standard 1-3 page resume."
        )
    name = uploaded_file.name.lower()

    if name.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif name.endswith(".docx"):
        return extract_text_from_docx(file_bytes)
    elif name.endswith(".txt"):
        return extract_text_from_txt(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {uploaded_file.name}. Please upload PDF, DOCX, or TXT.")


_BULLET_LINE_RE = re.compile(
    r"^\s*(?:[•\-\*\u2022\u25cf\u25e6\u25aa\u25ab\u25b8\u25ba\u2192>]+\s+|\d+[\.\)]\s+)"
)


_AWARDS_ONLY_RE = _compound_section_pattern(r"(?:awards?|achievements?|honors?|recognition)")


_UNICODE_DASHES_RE = re.compile(r"[\u2010-\u2015\u2212]")


def _match_section_name(
    candidate: str,
    existing_sections: dict[str, list[str]] | None = None,
    inline_colon: bool = False,
) -> str | None:
    """Return matching section key if candidate text is a valid section heading."""
    normalized = _UNICODE_DASHES_RE.sub("-", candidate)
    clean = re.sub(r"^[\W_]+|[\W_]+$", "", normalized).strip()
    if not (2 <= len(clean) <= 65 and len(clean.split()) <= 7 and not clean.endswith(".")):
        return None

    for extra_name, extra_pat in _EXTRA_SECTION_PATTERNS.items():
        if extra_pat.match(clean):
            return extra_name

    if not inline_colon:
        for st_name, st_pat in _STANDALONE_EXTRA_PATTERNS.items():
            if st_pat.match(clean):
                return st_name

    for section_name, pattern in SECTION_PATTERNS.items():
        if pattern.match(clean):
            if (
                section_name == "certifications"
                and existing_sections
                and any(l.strip() for l in existing_sections.get("certifications", []))
                and _AWARDS_ONLY_RE.match(clean)
            ):
                return "achievements"
            return section_name
    return None


def detect_sections(text: str) -> dict[str, str]:
    """
    Split resume text into sections based on common header keywords.
    Uses strict header matching (supporting compound headings like 'Certifications & Awards',
    separate extracurricular/coursework/interests/profiles sections, and inline colon headers)
    while ignoring bullet lines and mid-sentence prose.
    Returns a dict mapping section name -> section text.
    """
    lines = text.splitlines()
    sections: dict[str, list[str]] = {"other": []}
    current_section = "other"

    for line in lines:
        stripped = re.sub(r"\s+", " ", line.replace("\xa0", " ")).strip()
        if not stripped:
            # Preserve blank lines so section content retains paragraph spacing
            sections.setdefault(current_section, []).append("")
            continue

        matched = False
        if not _BULLET_LINE_RE.match(line):
            sec_match = _match_section_name(stripped, existing_sections=sections, inline_colon=False)
            if sec_match:
                current_section = sec_match
                sections.setdefault(sec_match, [])
                matched = True
            elif ":" in stripped:
                prefix, remainder = stripped.split(":", 1)
                sec_match = _match_section_name(prefix, existing_sections=sections, inline_colon=True)
                if sec_match:
                    current_section = sec_match
                    sections.setdefault(sec_match, [])
                    if remainder.strip():
                        sections[sec_match].append(remainder.strip())
                    matched = True

        if not matched:
            sections.setdefault(current_section, []).append(line)

    # Join each section's lines back into a string, strip leading/trailing whitespace
    return {k: "\n".join(v).strip() for k, v in sections.items() if any(l.strip() for l in v)}


def extract_bullet_points(text: str) -> list[str]:
    """
    Extract bullet point lines from resume text.
    Detects bullet symbols (•, -, *, ▪, ▫, –, —, >), numbered bullets (1., 2.),
    and action-oriented accomplishment lines.
    Filters out job titles, skill colon lists, education headers, and contact lines.
    """
    lines = text.splitlines()
    extracted_bullets = []

    # Symbol-prefixed bullets
    bullet_symbol_re = re.compile(
        r"^\s*[•\-\*\u2022\u25cf\u25e6\u25aa\u25ab\u25b8\u25ba\u2192\u2013\u2014>]+\s*(.+)$"
    )
    # Numbered bullets: 1. or 1)
    numbered_bullet_re = re.compile(r"^\s*\d+[\.\)]\s+(.+)$")
    # Date ranges common in job title headers (e.g. 2021 - 2024, Jan 2022 - Present)
    date_range_re = re.compile(
        r"(\b(19\d\d|20\d\d)\s*[-–—]\s*(19\d\d|20\d\d|present|current)\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}\b)",
        re.IGNORECASE,
    )

    for line in lines:
        stripped = line.strip()
        if not stripped or len(stripped) < 12:  # lowered from 15 to catch short but valid bullets
            continue

        # Ignore lines that are clearly headings, contact info, or colon skill labels
        clean_no_punct = re.sub(r"^[\W_]+|[\W_]+$", "", stripped)
        if len(stripped) < 40 and any(p.match(clean_no_punct) for p in SECTION_PATTERNS.values()):
            continue
        if "@" in stripped or "linkedin.com" in stripped or "github.com" in stripped or "portfolio" in stripped.lower():
            continue
        # Ignore skill list headers like "Languages: Python, Go..." or "Tools & Frameworks: React, Docker"
        if re.match(r"^(languages|frameworks|tools|databases|libraries|technologies|stack|skills)\s*:", stripped, re.I):
            continue

        match_sym = bullet_symbol_re.match(stripped)
        if match_sym:
            b_text = match_sym.group(1).strip()
            if len(b_text) >= 12:
                extracted_bullets.append(b_text)
            continue

        match_num = numbered_bullet_re.match(stripped)
        if match_num:
            b_text = match_num.group(1).strip()
            if len(b_text) >= 12:
                extracted_bullets.append(b_text)
            continue

        # For un-prefixed lines: must NOT be a job title line with dates or company 'at'
        if date_range_re.search(stripped):
            continue
        if re.search(r"\b(at|@)\s+[A-Z][\w\s]{1,60}(?:\([0-9\s\-–—Present]+\))?$", stripped):
            continue

        # Check if the first word is a recognized action verb
        first_word = re.split(r"[\s\W]+", stripped)[0].lower()
        if first_word in ACTION_VERBS and len(stripped) >= 20:
            extracted_bullets.append(stripped)

    # Deduplicate while preserving order
    deduped = list(dict.fromkeys(extracted_bullets))
    return [b for b in deduped if len(b) >= 12]
