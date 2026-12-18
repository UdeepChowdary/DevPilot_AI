"""Unit tests for skill alias normalization, JD requirement tiers, and keyword comparison."""

from utils.keyword_extractor import normalize_skill, extract_jd_requirements, compare_keywords


def test_skill_aliases_normalize_equivalents():
    assert normalize_skill("k8s") == "kubernetes"
    assert normalize_skill("Postgres") == "postgresql"
    assert normalize_skill("React.js") == "react"
    assert normalize_skill("NodeJS") == "node.js"


def test_compare_keywords_matches_via_aliases():
    resume = "Built microservices with Kubernetes, PostgreSQL, React.js, and NodeJS."
    jd = "Looking for an engineer experienced in k8s, postgres, react, and node.js."
    res = compare_keywords(resume, jd)
    assert "kubernetes" in res["matched"]
    assert "postgresql" in res["matched"]
    assert res["missing"] == []


def test_extract_jd_requirements_splits_required_and_preferred():
    jd = (
        "Required Qualifications:\n"
        "- Strong Python and FastAPI experience\n"
        "- PostgreSQL and Docker\n\n"
        "Preferred / Nice to Have:\n"
        "- Experience with Kubernetes and GraphQL\n"
    )
    tiers = extract_jd_requirements(jd)
    assert tiers["has_explicit_tiers"] is True
    assert "python" in tiers["required_skills"]
    assert "fastapi" in tiers["required_skills"]
    assert "kubernetes" in tiers["preferred_skills"]
    assert "graphql" in tiers["preferred_skills"]


def test_extract_jd_requirements_handles_empty_and_unstructured_jd():
    empty_tiers = extract_jd_requirements("")
    assert empty_tiers["required_skills"] == []
    assert empty_tiers["preferred_skills"] == []
    plain_tiers = extract_jd_requirements("Need Python, Docker, and SQL.")
    assert plain_tiers["has_explicit_tiers"] is False
    assert "python" in plain_tiers["required_skills"]
