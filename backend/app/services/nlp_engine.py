"""
Enhanced NLP Engine — Clause-level semantic matching with:
- SentenceTransformers all-MiniLM-L6-v2
- FAISS inner-product (cosine) search on normalized embeddings
- Keyword-boosted scoring for regulatory domain accuracy
- Confidence-based human-in-the-loop flagging
- Risk domain detection
"""
import re
import numpy as np
from typing import List, Dict
from app.core.config import settings

_model = None
_faiss_module = None

REGULATORY_KEYWORDS = {
    "authentication": ["mfa", "multi-factor", "two-factor", "2fa", "password", "biometric", "otp"],
    "encryption": ["aes", "tls", "ssl", "encrypt", "cipher", "cryptograph", "256"],
    "data_protection": ["personal data", "pii", "privacy", "data subject", "consent", "gdpr"],
    "incident": ["breach", "incident", "response", "notify", "report", "6 hours", "24 hours"],
    "audit": ["audit", "log", "trail", "record", "traceability", "evidence", "documentation"],
    "access_control": ["rbac", "privilege", "role", "permission", "authorization", "least privilege"],
    "business_continuity": ["bcp", "rto", "rpo", "disaster", "recovery", "backup", "continuity"],
    "vendor": ["third-party", "vendor", "supplier", "outsource", "contract", "due diligence"],
    "retention": ["retention", "archive", "storage", "delete", "destroy", "purge", "5 years"],
    "monitoring": ["monitor", "surveillance", "siem", "alert", "detect", "anomal", "real-time"],
}

DOMAIN_LABELS = {
    "authentication": "Access & Authentication",
    "encryption": "Encryption & Data Security",
    "data_protection": "Data Protection & Privacy",
    "incident": "Incident Response",
    "audit": "Audit & Traceability",
    "access_control": "Access Control",
    "business_continuity": "Business Continuity",
    "vendor": "Vendor Management",
    "retention": "Data Retention",
    "monitoring": "Security Monitoring",
}


def get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model


def get_faiss():
    global _faiss_module
    if _faiss_module is None:
        import faiss as f
        _faiss_module = f
    return _faiss_module


def _keyword_boost(reg_text: str, policy_text: str) -> float:
    """Domain-aware keyword boost. Returns 0.0–0.08."""
    reg_lower = reg_text.lower()
    pol_lower = policy_text.lower()
    matched = sum(
        1 for kws in REGULATORY_KEYWORDS.values()
        if any(k in reg_lower for k in kws) and any(k in pol_lower for k in kws)
    )
    return min(matched * 0.02, 0.08)


def _detect_risk_domains(text: str) -> List[str]:
    text_lower = text.lower()
    return [
        DOMAIN_LABELS[domain]
        for domain, kws in REGULATORY_KEYWORDS.items()
        if any(k in text_lower for k in kws)
    ][:3]


def encode_clauses(clauses: List[Dict]) -> np.ndarray:
    model = get_model()
    texts = [c["text"] for c in clauses]
    emb = model.encode(texts, show_progress_bar=False, normalize_embeddings=True)
    return emb.astype("float32")


def build_index(embeddings: np.ndarray):
    faiss = get_faiss()
    index = faiss.IndexFlatIP(embeddings.shape[1])
    index.add(embeddings)
    return index


def compare_documents(
    reg_clauses: List[Dict],
    policy_clauses: List[Dict],
    fully_threshold: float = None,
    partial_threshold: float = None,
) -> List[Dict]:
    ft = fully_threshold or settings.FULLY_COMPLIANT_THRESHOLD
    pt = partial_threshold or settings.PARTIALLY_COMPLIANT_THRESHOLD

    reg_emb = encode_clauses(reg_clauses)
    pol_emb = encode_clauses(policy_clauses)
    index = build_index(pol_emb)

    results = []
    for i, rc in enumerate(reg_clauses):
        k = min(3, len(policy_clauses))
        scores, idxs = index.search(reg_emb[i: i + 1], k=k)
        raw = float(scores[0][0])
        top_idx = int(idxs[0][0])
        mc = policy_clauses[top_idx] if top_idx >= 0 else None

        boost = _keyword_boost(rc["text"], mc["text"]) if mc else 0.0
        final = min(raw + boost, 1.0)

        if final >= ft:
            status, label, risk = "compliant", "Fully Compliant", "Low"
        elif final >= pt:
            status, label, risk = "partial", "Partially Compliant", "Medium"
        else:
            status, label, risk = "missing", "Not Addressed", "High"

        # Borderline cases need human review
        human_review = (pt <= final < pt + 0.08) or (ft <= final < ft + 0.05)
        domains = _detect_risk_domains(rc["text"])

        results.append({
            "reg_clause_id": rc["id"],
            "reg_clause_title": rc["title"],
            "reg_clause_text": rc["text"][:600],
            "matched_policy_id": mc["id"] if mc else None,
            "matched_policy_title": mc["title"] if mc else None,
            "matched_policy_text": mc["text"][:400] if mc else None,
            "similarity_score": round(final, 4),
            "raw_similarity": round(raw, 4),
            "compliance_percentage": round(final * 100, 1),
            "status": status,
            "status_label": label,
            "risk_level": risk,
            "risk_domains": domains,
            "human_review_needed": human_review,
            "gap_description": _gap_desc(rc, mc, status, final, domains),
            "recommendations": _recommendations(status, domains, rc),
        })
    return results


def calculate_scores(results: List[Dict]) -> Dict:
    total = len(results)
    if total == 0:
        return {"compliance_score": 0, "risk_score": 100, "total_clauses": 0,
                "compliant_count": 0, "partial_count": 0, "missing_count": 0,
                "average_similarity": 0, "human_review_count": 0, "domain_breakdown": {}}

    compliant = [r for r in results if r["status"] == "compliant"]
    partial = [r for r in results if r["status"] == "partial"]
    missing = [r for r in results if r["status"] == "missing"]
    human = [r for r in results if r.get("human_review_needed")]

    compliance_score = round(((len(compliant) + len(partial) * 0.5) / total) * 100, 1)
    risk_score = round(((len(missing) * 2 + len(partial)) / (total * 2)) * 100, 1)
    avg_sim = round(float(np.mean([r["similarity_score"] for r in results])) * 100, 1)

    domain_counts: Dict = {}
    for r in results:
        for d in r.get("risk_domains", []):
            if d not in domain_counts:
                domain_counts[d] = {"total": 0, "issues": 0}
            domain_counts[d]["total"] += 1
            if r["status"] != "compliant":
                domain_counts[d]["issues"] += 1

    return {
        "compliance_score": compliance_score,
        "risk_score": risk_score,
        "average_similarity": avg_sim,
        "total_clauses": total,
        "compliant_count": len(compliant),
        "partial_count": len(partial),
        "missing_count": len(missing),
        "human_review_count": len(human),
        "domain_breakdown": domain_counts,
    }


def _gap_desc(rc, mc, status, score, domains):
    ds = ", ".join(domains) if domains else "regulatory compliance"
    pct = round(score * 100, 1)
    if status == "compliant":
        return f"Well-covered in policy (similarity {pct}%). Strong alignment on {ds}."
    elif status == "partial":
        return (
            f"Partial coverage ({pct}%). Policy addresses some elements of '{rc['title']}' "
            f"but lacks specificity on {ds}. Obligations may be implied rather than explicit."
        )
    else:
        return (
            f"Critical gap — no adequate policy coverage ({pct}%). "
            f"Regulatory requirement '{rc['title']}' covering {ds} "
            f"has no matching clause. Immediate remediation required."
        )


def _recommendations(status, domains, rc):
    if status == "compliant":
        return ["Continue monitoring for regulatory updates in this area."]
    elif status == "partial":
        return [
            f"Strengthen policy language to explicitly address all elements of '{rc['title']}'.",
            "Add specific implementation timelines and responsible owners.",
            "Include measurable compliance criteria and review checkpoints.",
        ]
    else:
        return [
            f"Create a dedicated policy section covering '{rc['title']}'.",
            "Assign ownership, define implementation deadline, and document controls.",
            "Reference specific regulatory clause numbers in updated policy.",
            "Schedule gap remediation review with compliance team within 30 days.",
        ]
