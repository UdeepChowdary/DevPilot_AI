"""
ATS Scorer — scores a resume using TF-IDF, cosine similarity, action verbs, quantification, and heuristics.
No model training required. Fully offline with sklearn + NLTK.
"""

import os
import re
import nltk
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Serverless-safe NLTK bootstrap (uses /tmp/nltk_data on read-only runtimes)
def _ensure_nltk_data() -> None:
    tmp_dir = os.environ.get("NLTK_DATA") or (
        "/tmp/nltk_data" if os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME") else None
    )
    if tmp_dir:
        try:
            os.makedirs(tmp_dir, exist_ok=True)
            if tmp_dir not in nltk.data.path:
                nltk.data.path.insert(0, tmp_dir)
        except OSError:
            tmp_dir = None
    for pkg in ("stopwords", "punkt", "punkt_tab"):
        try:
            nltk.download(pkg, download_dir=tmp_dir, quiet=True)
        except Exception:
            pass

_ensure_nltk_data()

from nltk.corpus import stopwords
from utils.constants import ACTION_VERBS, WEAK_VERBS
from utils.keyword_extractor import (
    _tech_skills_in_text,
    compare_keywords,
    normalize_skill,
)
from utils.resume_parser import extract_bullet_points

_SCOPE_WORDS = {
    "api", "apis", "architecture", "async", "authentication", "backend", "cache",
    "caching", "ci/cd", "cluster", "concurrent", "concurrency", "dashboard",
    "database", "databases", "deploy", "deployed", "deployment", "distributed",
    "endpoint", "endpoints", "engine", "framework", "frontend", "infrastructure",
    "latency", "microservice", "microservices", "model", "models", "monitoring",
    "parser", "pipeline", "pipelines", "queries", "query", "queue", "scale",
    "scalable", "schema", "server", "service", "services", "serving", "system",
    "systems", "testing", "throughput", "users", "workflow", "workflows",
}

STOPWORDS = set(stopwords.words("english"))

EXPECTED_SECTIONS = {"experience", "education", "skills", "projects"}
KNOWN_HEADERS = {
    "EXPERIENCE", "EDUCATION", "SKILLS", "PROJECTS", "CERTIFICATIONS",
    "SUMMARY", "OBJECTIVE", "TECHNICAL SKILLS", "WORK EXPERIENCE",
    "PROFESSIONAL EXPERIENCE", "ACADEMIC BACKGROUND", "ACHIEVEMENTS",
    "PUBLICATIONS", "LEADERSHIP", "EXTRACURRICULAR", "AWARDS",
}

# Precompiled quantification patterns — each pattern is distinct to avoid double-counting.
# Order matters: more specific patterns are listed first.
_QUANT_PATTERNS = [
    re.compile(r"\$\s*\d+[\.,]?\d*", re.IGNORECASE),                                          # $100, $50k
    re.compile(r"\b\d+[\.,]?\d*\s*%", re.IGNORECASE),                                         # 45%, 30.5%
    re.compile(r"\b\d+[\.,]?\d*\s*[xX]\b", re.IGNORECASE),                                    # 3x, 2X
    re.compile(r"\b\d+[\.,]?\d*\s*(?:k|m|million|billion)\b", re.IGNORECASE),                  # 10k, 5M
    re.compile(r"\b\d+\s*\+(?!\d)", re.IGNORECASE),                                           # 100+  (not 100+200)
    re.compile(                                                                                 # 500ms, 2 seconds
        r"\b\d+[\.,]?\d*\s*(?:ms|s|sec|seconds|minutes|hours|days|fps|qps|rps)\b",
        re.IGNORECASE,
    ),
    re.compile(                                                                                 # 10k users
        r"\b\d+[\.,]?\d*\s*(?:users|clients|customers|requests|events|queries|tickets|nodes|services|endpoints|repos)\b",
        re.IGNORECASE,
    ),
    # NOTE: kept separate to avoid double-counting with % pattern above
    re.compile(
        r"(?:reduced|increased|boosted|improved|saved|scaled|decreased|cut)\s+(?:by|to)?\s*\d+(?!\s*%)",
        re.IGNORECASE,
    ),
]

# Phone regex — requires 10+ consecutive digit characters to avoid matching GPA, years, etc.
_PHONE_RE = re.compile(r"\+?[\d][\d\s\-\(\)\.]{9,}\d")


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _tokenize(text: str) -> list[str]:
    tokens = re.findall(r"\b[a-zA-Z]+\b", text.lower())
    return [t for t in tokens if t not in STOPWORDS and len(t) > 2]


def _count_quantifications(text: str) -> int:
    """
    Count distinct occurrences of meaningful quantified metrics.
    Uses non-overlapping matches and deduplicates by span to avoid double-counting
    bullets that match multiple patterns (e.g. 'reduced by 45%').
    """
    matched_spans: set[tuple[int, int]] = set()
    for pattern in _QUANT_PATTERNS:
        for m in pattern.finditer(text):
            span = (m.start(), m.end())
            # Only count if this span doesn't significantly overlap an already-counted one
            overlaps = any(
                abs(span[0] - s[0]) < 5  # within 5 chars = same metric
                for s in matched_spans
            )
            if not overlaps:
                matched_spans.add(span)
    return len(matched_spans)


def _count_action_verbs(text: str) -> int:
    tokens = set(re.findall(r"\b[a-zA-Z]+\b", text.lower()))
    return len(tokens & ACTION_VERBS)


def _count_weak_verbs(text: str) -> int:
    tokens = set(re.findall(r"\b[a-zA-Z]+\b", text.lower()))
    return len(tokens & WEAK_VERBS)


def _word_count(text: str) -> int:
    return len(text.split())


# ─── Scoring Components ───────────────────────────────────────────────────────

def _score_keyword_match(resume_text: str, jd_text: str | None) -> dict:
    """
    TF-IDF cosine similarity between resume and job description.
    If no JD provided, estimates keyword density and vocabulary breadth (Max 30 pts).
    """
    if jd_text and len(jd_text.strip()) > 50:
        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        try:
            tfidf_matrix = vectorizer.fit_transform([resume_text, jd_text])
            similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
            # Similarity of 0.25+ is considered a strong match in TF-IDF
            score = round(min(similarity * 100 * 2.0, 30))
        except Exception:
            score = 18
        return {"score": score, "max": 30, "label": "Keyword Alignment (vs JD)"}
    else:
        # Without JD: score based on tech & vocabulary richness scaled to 30.
        # Normalize by word count bracket to avoid penalizing short but dense resumes.
        tokens = _tokenize(resume_text)
        wc = max(len(tokens), 1)
        unique_ratio = len(set(tokens)) / wc
        # Target ratio: 0.4–0.6 for a well-written tech resume
        normalized = min(unique_ratio / 0.45, 1.0)
        score = round(max(normalized * 25, 10))
        score = min(score, 30)
        return {"score": score, "max": 30, "label": "Keyword & Vocabulary Richness"}


def _score_impact(resume_text: str) -> dict:
    """Score based on action verbs and quantified achievements (Max 25 pts)."""
    action_count = _count_action_verbs(resume_text)
    quant_count = _count_quantifications(resume_text)
    weak_count = _count_weak_verbs(resume_text)

    # Action verbs: up to 15 points (target: 8+ verbs)
    action_score = min(action_count / 8, 1.0) * 15
    # Quantification: up to 10 points (target: 4+ metrics)
    quant_score = min(quant_count / 4, 1.0) * 10
    # Penalty for weak verbs (up to 5 pts)
    weak_penalty = min(weak_count * 1.0, 5)

    score = round(max(action_score + quant_score - weak_penalty, 0))
    score = min(score, 25)
    return {
        "score": score,
        "max": 25,
        "label": "Impact & Action Verbs",
        "action_verbs": action_count,
        "quantifications": quant_count,
        "weak_verbs": weak_count,
    }


def _score_sections(detected_sections: set[str]) -> dict:
    """Score based on presence of key expected resume sections (Max 20 pts)."""
    found = EXPECTED_SECTIONS & detected_sections
    score = round((len(found) / len(EXPECTED_SECTIONS)) * 20)
    return {
        "score": score,
        "max": 20,
        "label": "Section Completeness",
        "found": list(found),
        "missing": list(EXPECTED_SECTIONS - found),
    }


def _score_length(text: str) -> dict:
    """Score based on resume length for 1-2 pages (Max 15 pts)."""
    wc = _word_count(text)
    if 350 <= wc <= 850:
        score = 15
    elif 250 <= wc < 350 or 850 < wc <= 1100:
        score = 10
    elif 150 <= wc < 250 or 1100 < wc <= 1400:
        score = 6
    else:
        score = 3
    return {"score": score, "max": 15, "label": "Length & Conciseness", "word_count": wc}


def _score_formatting(text: str) -> dict:
    """Score formatting quality heuristics (Max 10 pts)."""
    score = 0
    # Bullet points present (3 pts)
    if re.search(r"[•\-\*\u2022\u25cf\u25e6\u25aa\u25ab\u2192]", text):
        score += 3

    # Contact info: email (2 pts) and phone / LinkedIn (2 pts)
    if re.search(r"[\w\.\-]+@[\w\.\-]+\.\w+", text):
        score += 2

    # Phone: require 10+ consecutive digit characters (avoids GPA/year false positives)
    if _PHONE_RE.search(text) or "linkedin.com" in text.lower():
        score += 2

    # ALL CAPS check: ignore recognized standard headers (3 pts)
    excessive_caps = 0
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.isupper() and len(stripped) > 5:
            clean = re.sub(r"[^A-Z\s]", "", stripped).strip()
            if clean not in KNOWN_HEADERS:
                excessive_caps += 1

    if excessive_caps <= 3:
        score += 3

    return {"score": min(score, 10), "max": 10, "label": "Formatting & Contact Info"}


# ─── Deep Evidence & Bullet Diagnostics ──────────────────────────────────────

def verify_skill_evidence(
    sections: dict[str, str],
    extracted_skills: list[str] | None = None,
) -> dict:
    """
    Verify which skills listed in the Skills section are backed by real
    Experience, Projects, or Summary evidence vs. claimed-only.
    """
    safe_sections = sections if isinstance(sections, dict) else {}
    skills_text = "\n".join(
        str(safe_sections.get(k, "") or "")
        for k in ("skills", "technical skills")
    )
    evidence_text = "\n".join(
        str(safe_sections.get(k, "") or "")
        for k in ("experience", "work experience", "professional experience", "projects", "summary", "achievements")
    )

    skills_listed = set(_tech_skills_in_text(skills_text))
    evidence_skills = set(_tech_skills_in_text(evidence_text))

    if extracted_skills is not None:
        target_skills = {normalize_skill(s) for s in extracted_skills if s and normalize_skill(s)}
    else:
        target_skills = skills_listed if skills_listed else evidence_skills

    proven_skills = sorted(s for s in target_skills if s in evidence_skills)
    claimed_only_skills = sorted(s for s in target_skills if s not in evidence_skills)
    evidence_ratio = round(len(proven_skills) / len(target_skills), 2) if target_skills else 0.0

    return {
        "proven_skills": proven_skills,
        "claimed_only_skills": claimed_only_skills,
        "evidence_ratio": evidence_ratio,
    }


def audit_resume_bullets(
    bullets: list[str],
    target_skills: list[str] | None = None,
) -> list[dict]:
    """
    Audit each bullet point across 4 engineering impact criteria:
    Action Verb (25), Tech Specificity (25), Scope/Method (20), Quantified Metric (30).
    """
    if not bullets:
        return []

    target_set = {normalize_skill(s) for s in (target_skills or []) if s and normalize_skill(s)}
    audits: list[dict] = []

    for bullet in bullets:
        clean_b = re.sub(r"^[•\-\*\u2022\u25cf\u25e6\u25aa\u25ab\u2192>\s]+", "", str(bullet or "")).strip()
        if not clean_b:
            continue

        words = clean_b.split()
        first_word = re.split(r"[\s\W]+", clean_b)[0].lower() if clean_b else ""
        lower_b = clean_b.lower()
        has_weak_opener = (
            first_word in WEAK_VERBS
            or lower_b.startswith(("worked on", "helped with", "assisted with", "responsible for"))
        )
        has_action_verb = (first_word in ACTION_VERBS) and not has_weak_opener

        bullet_tech = _tech_skills_in_text(clean_b)
        matched_skills = sorted(s for s in bullet_tech if not target_set or s in target_set)
        has_tech = len(bullet_tech) > 0

        has_scope = len(words) >= 8 and (
            any(w.lower().strip(".,;:()") in _SCOPE_WORDS for w in words) or len(words) >= 12
        )
        has_metric = _count_quantifications(clean_b) > 0

        action_pts = 25 if has_action_verb else (0 if has_weak_opener else 10)
        tech_pts = 25 if has_tech else 0
        scope_pts = 20 if has_scope else (10 if len(words) >= 6 else 0)
        metric_pts = 30 if has_metric else 0
        score = min(max(action_pts + tech_pts + scope_pts + metric_pts, 0), 100)

        if score >= 75:
            grade = "Strong"
        elif score >= 45:
            grade = "Moderate"
        else:
            grade = "Weak"

        hints: list[str] = []
        if has_weak_opener:
            hints.append(f"Replace weak opener '{first_word or 'phrase'}' with a strong action verb")
        elif not has_action_verb:
            hints.append("Start bullet with a strong action verb (e.g., Engineered, Architected)")
        if not has_metric:
            hints.append("Add a quantified outcome (%, ms, users, $)")
        if not has_tech:
            hints.append("Name the specific technologies, frameworks, or systems used")
        if not has_scope:
            hints.append("Clarify architectural scope or method (8+ words)")
        fix_hint = "; ".join(hints[:2]) if hints else "Strong XYZ impact bullet — ATS ready"

        audits.append({
            "bullet": bullet,
            "score": score,
            "grade": grade,
            "has_action_verb": has_action_verb,
            "has_tech": has_tech,
            "has_scope": has_scope,
            "has_metric": has_metric,
            "matched_skills": matched_skills,
            "fix_hint": fix_hint,
        })

    return audits


# ─── Main Public Function ─────────────────────────────────────────────────────

def score_resume(resume_text: str, jd_text: str | None, detected_sections: dict) -> dict:
    """
    Run all scoring components and return a structured ATS result normalized to 100.
    """
    safe_sections = detected_sections if isinstance(detected_sections, dict) else {}
    section_keys = set(safe_sections.keys())

    skill_verification = verify_skill_evidence(safe_sections)
    bullets = extract_bullet_points(resume_text or "")
    has_jd = bool(jd_text and jd_text.strip())
    jd_comp = compare_keywords(resume_text or "", jd_text) if has_jd else None
    jd_tiers = jd_comp["jd_tiers"] if jd_comp else {
        "matched_required": [],
        "missing_required": [],
        "matched_preferred": [],
        "missing_preferred": [],
        "required_match_rate": 0.0,
        "has_explicit_tiers": False,
    }
    bullet_audits = audit_resume_bullets(
        bullets,
        target_skills=jd_comp["jd_keywords"] if jd_comp else None,
    )

    if jd_text and len(jd_text.strip()) > 50:
        exp_proj = "\n".join(
            str(safe_sections.get(k, "") or "")
            for k in ("experience", "work experience", "professional experience", "projects")
        ).strip()
        weighted_resume = f"{resume_text}\n{exp_proj}" if exp_proj else resume_text
        kw = _score_keyword_match(weighted_resume, jd_text)
        req_total = len(jd_tiers["matched_required"]) + len(jd_tiers["missing_required"])
        pref_total = len(jd_tiers["matched_preferred"]) + len(jd_tiers["missing_preferred"])
        if req_total > 0:
            req_rate = jd_tiers["required_match_rate"]
            pref_rate = (len(jd_tiers["matched_preferred"]) / pref_total) if pref_total else req_rate
            tier_score = ((2.0 * req_rate + 1.0 * pref_rate) / 3.0) * 30.0
            kw["score"] = min(max(round(0.45 * kw["score"] + 0.55 * tier_score), 0), 30)
    else:
        kw = _score_keyword_match(resume_text, jd_text)

    imp = _score_impact(resume_text)
    if bullet_audits:
        avg_bullet_pct = sum(b["score"] for b in bullet_audits) / len(bullet_audits)
        bullet_pts = (avg_bullet_pct / 100.0) * 25.0
        imp["score"] = min(max(round(0.5 * imp["score"] + 0.5 * bullet_pts), 0), 25)

    sec = _score_sections(section_keys)
    if skill_verification["proven_skills"] or skill_verification["claimed_only_skills"]:
        section_pts = (sec["score"] / 20.0) * 14.0
        evidence_pts = skill_verification["evidence_ratio"] * 6.0
        sec["score"] = min(max(round(section_pts + evidence_pts), 0), 20)
        sec["label"] = "Sections & Skill Evidence"

    leng = _score_length(resume_text)
    fmt  = _score_formatting(resume_text)

    total = kw["score"] + imp["score"] + sec["score"] + leng["score"] + fmt["score"]
    total = min(max(total, 0), 100)

    # Human-readable strengths & weaknesses
    strengths, weaknesses = [], []

    # Action verbs
    if imp["action_verbs"] >= 6:
        strengths.append(f"Strong use of {imp['action_verbs']} action verbs (Built, Optimized, Spearheaded, etc.)")
    else:
        weaknesses.append("Too few action verbs — begin bullets with strong verbs like Engineered, Spearheaded, Accelerated")

    # Quantifications
    if imp["quantifications"] >= 3:
        strengths.append(f"{imp['quantifications']} quantified achievements detected (%, $, scale, metrics)")
    else:
        weaknesses.append("Add measurable metrics to your bullets (e.g. reduced latency by 35%, scaled to 10k users)")

    # Weak verbs
    if imp["weak_verbs"] > 0:
        weaknesses.append(f"Found {imp['weak_verbs']} passive/weak verbs (helped, assisted, worked on) — replace with direct impact words")

    # Skill verification evidence
    if skill_verification["claimed_only_skills"]:
        sample_claimed = ", ".join(skill_verification["claimed_only_skills"][:4])
        weaknesses.append(
            f"Skills listed without Experience/Project proof ({len(skill_verification['claimed_only_skills'])}): {sample_claimed}"
        )
    elif skill_verification["proven_skills"]:
        strengths.append(
            f"All {len(skill_verification['proven_skills'])} listed technical skills are backed by Experience/Project evidence"
        )

    # Sections
    if sec["missing"]:
        weaknesses.append(f"Missing core sections: {', '.join(sec['missing']).title()}")
    else:
        strengths.append("All key sections present (Experience, Education, Skills, Projects)")

    # Length
    wc = leng["word_count"]
    if 350 <= wc <= 850:
        strengths.append(f"Ideal resume length ({wc} words)")
    elif wc < 350:
        weaknesses.append(f"Resume is on the shorter side ({wc} words) — elaborate on project impacts and technical stack")
    else:
        weaknesses.append(f"Resume is long ({wc} words) — aim for a concise 1-page format (under 850 words)")

    # Job description alignment
    if jd_text and len(jd_text.strip()) > 50:
        if jd_tiers["missing_required"]:
            weaknesses.append(
                f"Missing {len(jd_tiers['missing_required'])} required JD skill(s): {', '.join(jd_tiers['missing_required'][:4])}"
            )
        elif kw["score"] >= 20:
            strengths.append("High keyword alignment with target Job Description")
        else:
            weaknesses.append("Moderate keyword alignment — mirror key tools and technologies mentioned in the JD")

    return {
        "total": total,
        "breakdown": [kw, imp, sec, leng, fmt],
        "strengths": strengths,
        "weaknesses": weaknesses,
        "bullet_audits": bullet_audits,
        "skill_verification": skill_verification,
        "jd_tiers": jd_tiers,
    }
