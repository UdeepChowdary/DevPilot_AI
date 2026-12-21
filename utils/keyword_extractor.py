"""
Keyword Extractor — extracts and compares keywords using RAKE + spaCy + comprehensive tech taxonomy.
No model training required. Fully offline with smart token preservation.
"""

import os
import re
import nltk
from rake_nltk import Rake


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

# Try loading spaCy model; fall back gracefully if not installed
try:
    import spacy
    _nlp = spacy.load("en_core_web_sm")
    SPACY_AVAILABLE = True
except Exception:
    SPACY_AVAILABLE = False
    _nlp = None

# Whitelist of valid 1-2 character tech skills and abbreviations
SHORT_TECH_WHITELIST = {
    "c", "r", "go", "ai", "ml", "ci", "cd", "ui", "ux", "qa", "db", "os", "js", "ts",
    "c++", "c#", ".net", "git", "sql", "aws", "gcp", "npm", "pip", "k8s", "iam",
}

# Comprehensive software engineering tech taxonomy
TECH_SKILLS = {
    # Languages
    "python", "java", "javascript", "typescript", "c++", "c#", "c", "go", "golang", "rust",
    "kotlin", "swift", "ruby", "php", "scala", "r", "dart", "html", "html5", "css", "css3", "sass", "sql",

    # Frontend Frameworks & Libraries
    "react", "react.js", "react native", "next.js", "vue", "vue.js", "nuxt.js", "angular", "svelte", "sveltekit",
    "tailwind", "tailwind css", "bootstrap", "material-ui", "shadcn", "redux", "zustand", "mobx",
    "webpack", "vite", "babel",

    # Backend & Frameworks
    "node.js", "nodejs", "express", "express.js", "expressjs", "nestjs", "django", "flask", "fastapi", "spring", "spring boot",
    ".net", "asp.net", "ruby on rails", "laravel", "gin", "fiber", "actix", "graphql", "rest", "rest api", "restful api",
    "grpc", "websocket", "microservices", "serverless",

    # Frontend extensions
    "reactjs", "vuejs", "nextjs", "nuxtjs", "tailwindcss",

    # Databases & Caching
    "postgresql", "postgres", "mysql", "sqlite", "mongodb", "redis", "elasticsearch",
    "dynamodb", "cassandra", "supabase", "firebase", "firestore", "prisma", "drizzle", "sqlalchemy",

    # DevOps, Cloud & Infrastructure
    "aws", "amazon web services", "gcp", "google cloud", "google cloud platform", "azure", "docker", "kubernetes", "k8s",
    "terraform", "ansible", "ci/cd", "cicd", "continuous integration", "github actions", "gitlab ci", "jenkins",
    "linux", "bash", "shell scripting", "nginx", "apache", "prometheus", "grafana", "datadog",

    # Data Science & AI / ML
    "machine learning", "ml", "deep learning", "dl", "nlp", "natural language processing", "computer vision",
    "pytorch", "tensorflow", "keras", "scikit-learn", "sklearn", "pandas", "numpy", "scipy", "matplotlib", "seaborn",
    "opencv", "hugging face", "transformers", "llm", "large language models", "llms", "rag", "langchain", "llamaindex",
    "spark", "apache spark", "hadoop", "kafka", "apache kafka", "airflow",

    # Methodologies & Tools
    "git", "github", "gitlab", "jira", "confluence", "agile", "scrum", "kanban", "tdd", "unit testing",
    "jest", "pytest", "cypress", "playwright", "figma", "postman", "system design", "data structures",
    "algorithms", "object-oriented programming", "oop", "clean architecture",
}

# Canonical skill alias graph mapping common variants to canonical skill names
SKILL_ALIASES: dict[str, str] = {
    "k8s": "kubernetes",
    "postgres": "postgresql",
    "js": "javascript",
    "ts": "typescript",
    "py": "python",
    "react.js": "react",
    "reactjs": "react",
    "vue.js": "vue",
    "vuejs": "vue",
    "next": "next.js",
    "nextjs": "next.js",
    "nuxt": "nuxt.js",
    "nuxtjs": "nuxt.js",
    "node": "node.js",
    "nodejs": "node.js",
    "express.js": "express",
    "expressjs": "express",
    "golang": "go",
    "amazon web services": "aws",
    "google cloud": "gcp",
    "google cloud platform": "gcp",
    "restful api": "rest",
    "rest api": "rest",
    "restful": "rest",
    "cicd": "ci/cd",
    "continuous integration": "ci/cd",
    "github actions": "ci/cd",
    "gitlab ci": "ci/cd",
    "ml": "machine learning",
    "dl": "deep learning",
    "nlp": "natural language processing",
    "large language models": "llm",
    "llms": "llm",
    "tailwind css": "tailwind",
    "tailwindcss": "tailwind",
    "apache spark": "spark",
    "apache kafka": "kafka",
    "object-oriented programming": "oop",
    "sklearn": "scikit-learn",
}

# Precompile all skill patterns at module load time for O(1) lookup per call
_SKILL_PATTERNS: list[tuple[str, re.Pattern]] = []
for _skill in TECH_SKILLS:
    if " " in _skill or "." in _skill or "+" in _skill or "#" in _skill or "/" in _skill:
        _SKILL_PATTERNS.append(
            (_skill, re.compile(
                rf"(?:^|[\s,;/\(\)\[\]]){re.escape(_skill)}(?:$|[\s,;/\(\)\[\]\.])",
                re.IGNORECASE,
            ))
        )
    else:
        _SKILL_PATTERNS.append(
            (_skill, re.compile(rf"\b{re.escape(_skill)}\b", re.IGNORECASE))
        )


def _clean_token(term: str) -> str:
    """Normalize term for comparison."""
    return term.strip().lower()


def normalize_skill(term: str) -> str:
    """Map a skill string or alias to its canonical skill identifier."""
    cleaned = _clean_token(term)
    if not cleaned:
        return ""
    return SKILL_ALIASES.get(cleaned, cleaned)


def _rake_keywords(text: str, max_keywords: int = 25) -> list[str]:
    """Extract top phrases using RAKE algorithm (thread-safe, local instance)."""
    rake = Rake(min_length=1, max_length=3)
    rake.extract_keywords_from_text(text)
    ranked = rake.get_ranked_phrases()
    cleaned = []
    for phrase in ranked:
        norm = _clean_token(phrase)
        if norm.isdigit():
            continue
        if norm in SHORT_TECH_WHITELIST or len(norm) > 2:
            cleaned.append(norm)
        if len(cleaned) >= max_keywords:
            break
    return cleaned


def _spacy_entities(text: str) -> list[str]:
    """Extract named entities and noun chunks using spaCy (if available)."""
    if not SPACY_AVAILABLE or _nlp is None:
        return []
    doc = _nlp(text[:50000])  # limit for performance
    entities = [ent.text.lower().strip() for ent in doc.ents
                if ent.label_ in ("ORG", "PRODUCT", "WORK_OF_ART", "GPE", "LANGUAGE", "LAW")]
    noun_chunks = [chunk.text.lower().strip() for chunk in doc.noun_chunks
                   if 1 <= len(chunk.text.split()) <= 3]
    return list(set(entities + noun_chunks))


def _tech_skills_in_text(text: str) -> list[str]:
    """
    Find known tech skills mentioned in the text using precompiled patterns
    and return deduplicated canonical skill names.
    """
    if not text:
        return []
    found: list[str] = []
    seen: set[str] = set()
    for skill, pattern in _SKILL_PATTERNS:
        if pattern.search(text):
            canonical = normalize_skill(skill)
            if canonical and canonical not in seen:
                seen.add(canonical)
                found.append(canonical)
    return found


def extract_keywords(text: str, max_keywords: int = 35) -> list[str]:
    """
    Extract top keywords from a block of text.
    Combines known tech skills + RAKE phrases + spaCy entities.
    Returns a deduplicated, canonicalized list.
    """
    if not text or not text.strip():
        return []
    tech_kws  = _tech_skills_in_text(text)
    rake_kws  = _rake_keywords(text, max_keywords)
    spacy_kws = _spacy_entities(text)

    # Tech skills take highest priority, then RAKE, then spaCy
    combined = []
    seen = set()
    for kw in tech_kws + rake_kws + spacy_kws:
        norm = normalize_skill(kw)
        if not norm or norm in seen or norm.isdigit():
            continue
        if len(norm) > 2 or norm in SHORT_TECH_WHITELIST:
            seen.add(norm)
            combined.append(norm)

    return sorted(combined[:max_keywords])


_REQUIRED_HEADER_RE = re.compile(
    r"\b(?:required|must[- ]have|minimum\s+qualifications?|basic\s+qualifications?|"
    r"essential\s+(?:skills?|qualifications?)|core\s+requirements?|what\s+you\s+bring)\b",
    re.IGNORECASE,
)
_PREFERRED_HEADER_RE = re.compile(
    r"\b(?:preferred|nice[- ]to[- ]have|good[- ]to[- ]have|bonus|plus|desired|optional)\b",
    re.IGNORECASE,
)


def extract_jd_requirements(jd_text: str) -> dict:
    """
    Parse a job description into Required vs. Preferred skill tiers using
    heading/cue detection and canonical skill normalization.
    """
    if not jd_text or not jd_text.strip():
        return {
            "required_skills": [],
            "preferred_skills": [],
            "all_skills": [],
            "has_explicit_tiers": False,
        }

    current_tier = "required"
    has_explicit_tiers = False
    required_set: set[str] = set()
    preferred_set: set[str] = set()

    for raw_line in jd_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue

        is_pref_cue = bool(_PREFERRED_HEADER_RE.search(line))
        is_req_cue = bool(_REQUIRED_HEADER_RE.search(line))
        # A line looks like a section header if it ends with ':', starts with '#',
        # is short (<= 8 words), or is wrapped in markdown bold.
        looks_like_header = (
            line.endswith(":")
            or line.startswith("#")
            or line.startswith("**")
            or len(line.split()) <= 8
        )

        line_tier = current_tier
        if is_pref_cue and not is_req_cue:
            has_explicit_tiers = True
            if looks_like_header:
                current_tier = "preferred"
            line_tier = "preferred"
        elif is_req_cue and not is_pref_cue:
            has_explicit_tiers = True
            if looks_like_header:
                current_tier = "required"
            line_tier = "required"

        skills_on_line = _tech_skills_in_text(line)
        if line_tier == "preferred":
            preferred_set.update(skills_on_line)
        else:
            required_set.update(skills_on_line)

    # Required takes precedence if a skill appears in both sections
    preferred_set -= required_set
    required_skills = sorted(required_set)
    preferred_skills = sorted(preferred_set)
    all_skills = sorted(required_set | preferred_set)

    return {
        "required_skills": required_skills,
        "preferred_skills": preferred_skills,
        "all_skills": all_skills,
        "has_explicit_tiers": has_explicit_tiers,
    }


def compare_keywords(resume_text: str, jd_text: str) -> dict:
    """
    Compare resume keywords against a job description with canonical alias
    normalization and Required vs. Preferred JD tier breakdown.
    """
    resume_tech = set(_tech_skills_in_text(resume_text))
    resume_kws = resume_tech | set(extract_keywords(resume_text, 50))
    jd_tech = set(_tech_skills_in_text(jd_text))
    jd_kws = jd_tech if jd_tech else set(extract_keywords(jd_text, 50))
    resume_lower = (resume_text or "").lower()

    matched = []
    missing = []

    def _matches_in_text(term: str, target: str) -> bool:
        if " " in term:
            return term in target
        if re.search(r"[\+\#\./]", term):
            return bool(re.search(rf"(?:^|[\s,;/\(\)\[\]]){re.escape(term)}(?:$|[\s,;/\(\)\[\]\.])", target))
        return bool(re.search(rf"\b{re.escape(term)}\b", target))

    for kw in jd_kws:
        if kw in resume_kws or _matches_in_text(kw, resume_lower):
            matched.append(kw)
        else:
            missing.append(kw)

    matched = sorted(set(matched))
    missing = sorted(set(missing))
    resume_only = sorted(resume_kws - set(matched) - set(missing))

    total_jd = max(len(jd_kws), 1)
    match_rate = round(len(matched) / total_jd, 2) if jd_kws else 0.0

    tiers = extract_jd_requirements(jd_text)
    matched_required = sorted(
        s for s in tiers["required_skills"]
        if s in resume_kws or _matches_in_text(s, resume_lower)
    )
    missing_required = sorted(s for s in tiers["required_skills"] if s not in matched_required)
    matched_preferred = sorted(
        s for s in tiers["preferred_skills"]
        if s in resume_kws or _matches_in_text(s, resume_lower)
    )
    missing_preferred = sorted(s for s in tiers["preferred_skills"] if s not in matched_preferred)
    req_rate = (
        round(len(matched_required) / len(tiers["required_skills"]), 2)
        if tiers["required_skills"] else 0.0
    )

    return {
        "matched": matched,
        "missing": missing,
        "resume_only": resume_only,
        "jd_keywords": sorted(jd_kws),
        "resume_keywords": sorted(resume_kws),
        "match_rate": match_rate,
        "jd_tiers": {
            "matched_required": matched_required,
            "missing_required": missing_required,
            "matched_preferred": matched_preferred,
            "missing_preferred": missing_preferred,
            "required_match_rate": req_rate,
            "has_explicit_tiers": tiers["has_explicit_tiers"],
        },
    }
