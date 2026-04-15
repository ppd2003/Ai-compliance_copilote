"""
ReguLens AI — RAG Service with Real Gemini Integration
=======================================================
How it works:
1. After analysis completes, every clause result (regulatory text, matched policy text,
   similarity score, status, gap description) is stored in the database.
2. When the user sends a chat message, we:
   a) Load ALL clause results from the database (the actual document content)
   b) Build a rich system prompt that gives Gemini the FULL context of the analysis
   c) Send the entire conversation history + new question to Gemini
   d) Gemini answers based on REAL clause text — not hardcoded responses
3. If GEMINI_API_KEY is not set, a smart rule-based fallback answers using
   the actual analysis data (real numbers, real clause titles, not generic text).

To enable real Gemini:
    Add GEMINI_API_KEY=AIzaSy... to backend/.env
    Get a free key at: https://aistudio.google.com/app/apikey
"""

import json
from typing import List, Dict, Optional
from app.core.config import settings


# ── Gemini client (lazy init) ─────────────────────────────────────────────────

_gemini_model = None


def _get_gemini_model():
    """Lazily initialize the Gemini model."""
    global _gemini_model
    if _gemini_model is None:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        _gemini_model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",   # fast + free tier available
            generation_config={
                "temperature": 0.3,           # lower = more factual
                "top_p": 0.8,
                "max_output_tokens": 1024,
            },
            system_instruction=(
                "You are ReguLens AI, an expert regulatory compliance analyst. "
                "You have access to the results of a semantic clause-level comparison "
                "between a regulatory document and an internal policy document. "
                "Answer questions precisely based on the actual analysis data provided. "
                "Always cite specific clause IDs and similarity scores when relevant. "
                "Be concise, professional, and actionable. "
                "Never make up information not present in the analysis context."
            ),
        )
    return _gemini_model


# ── Context builder ───────────────────────────────────────────────────────────

def _build_analysis_context(analysis_results: Dict) -> str:
    """
    Build a comprehensive context string from the REAL analysis data.
    This is what gets sent to Gemini — actual clause text, scores, gaps.
    """
    scores = analysis_results.get("scores", {})
    clauses = analysis_results.get("clauses", [])

    # Summary section
    context = f"""
=== COMPLIANCE ANALYSIS SUMMARY ===
Regulatory Document: {analysis_results.get('regulatory_filename', 'Unknown')}
Policy Document: {analysis_results.get('policy_filename', 'Unknown')}
Framework: {analysis_results.get('framework', 'General')}

Compliance Score: {scores.get('compliance_score', analysis_results.get('compliance_score', 'N/A'))}%
Risk Score: {scores.get('risk_score', analysis_results.get('risk_score', 'N/A'))}/100
Average Similarity: {scores.get('average_similarity', analysis_results.get('average_similarity', 'N/A'))}%

Clause Breakdown:
- Total Clauses Analyzed: {scores.get('total_clauses', analysis_results.get('total_clauses', 0))}
- Fully Compliant: {scores.get('compliant_count', analysis_results.get('compliant_count', 0))}
- Partially Compliant: {scores.get('partial_count', analysis_results.get('partial_count', 0))}
- Not Addressed (Gaps): {scores.get('missing_count', analysis_results.get('missing_count', 0))}
- Flagged for Human Review: {scores.get('human_review_count', analysis_results.get('human_review_count', 0))}
"""

    # Domain breakdown
    domain_breakdown = scores.get("domain_breakdown", analysis_results.get("domain_breakdown", {}))
    if domain_breakdown:
        context += "\n=== RISK DOMAIN BREAKDOWN ===\n"
        for domain, data in domain_breakdown.items():
            total = data.get("total", 0)
            issues = data.get("issues", 0)
            pct = round(((total - issues) / total) * 100) if total > 0 else 100
            context += f"- {domain}: {pct}% compliant ({issues} issues out of {total} clauses)\n"

    # Critical gaps — full clause text
    missing = [c for c in clauses if c.get("status") == "missing"]
    if missing:
        context += f"\n=== CRITICAL GAPS — NOT ADDRESSED ({len(missing)} clauses) ===\n"
        for c in missing[:10]:  # Top 10 gaps with full text
            context += f"""
[{c.get('reg_clause_id', '?')}] {c.get('reg_clause_title', 'Unknown')}
  Risk Level: {c.get('risk_level', 'High')}
  Similarity Score: {c.get('compliance_percentage', 0)}%
  Risk Domains: {', '.join(c.get('risk_domains', [])) or 'General'}
  Regulatory Requirement:
    {c.get('reg_clause_text', '')[:400]}
  Closest Policy Match:
    {c.get('matched_policy_text', 'No match found')[:300]}
  Gap Analysis: {c.get('gap_description', '')}
"""

    # Partial gaps
    partial = [c for c in clauses if c.get("status") == "partial"]
    if partial:
        context += f"\n=== PARTIALLY ADDRESSED ({len(partial)} clauses) ===\n"
        for c in partial[:8]:
            context += f"""
[{c.get('reg_clause_id', '?')}] {c.get('reg_clause_title', 'Unknown')}
  Similarity: {c.get('compliance_percentage', 0)}%
  Regulatory: {c.get('reg_clause_text', '')[:250]}
  Policy Match: {c.get('matched_policy_text', '')[:200]}
  Gap: {c.get('gap_description', '')}
"""

    # Compliant clauses (abbreviated)
    compliant = [c for c in clauses if c.get("status") == "compliant"]
    if compliant:
        context += f"\n=== FULLY COMPLIANT ({len(compliant)} clauses) ===\n"
        for c in compliant[:5]:
            context += f"[{c.get('reg_clause_id', '?')}] {c.get('reg_clause_title', 'Unknown')} — {c.get('compliance_percentage', 0)}%\n"

    # Human review flags
    flagged = [c for c in clauses if c.get("human_review_needed")]
    if flagged:
        context += f"\n=== HUMAN REVIEW REQUIRED ({len(flagged)} clauses) ===\n"
        for c in flagged:
            context += f"[{c.get('reg_clause_id', '?')}] {c.get('reg_clause_title', 'Unknown')} — borderline at {c.get('compliance_percentage', 0)}%\n"

    return context


# ── Main chat function ────────────────────────────────────────────────────────

def answer_compliance_question(
    question: str,
    analysis_results: Dict,
    chat_history: List[Dict],
) -> str:
    """
    Answer a compliance question using:
    - Real analysis results (actual clause text, scores, gaps)
    - Full conversation history for context
    - Gemini 1.5 Flash (if API key set) or smart rule-based fallback
    """

    # Build rich context from real analysis data
    analysis_context = _build_analysis_context(analysis_results)

    # Try Gemini first
    if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip():
        try:
            return _call_gemini_with_history(question, analysis_context, chat_history)
        except Exception as e:
            print(f"[RAG] Gemini failed: {e} — using smart fallback")

    # Smart fallback using real analysis data
    return _smart_fallback(question, analysis_results, analysis_context)


def _call_gemini_with_history(
    question: str,
    analysis_context: str,
    chat_history: List[Dict],
) -> str:
    """Send question + full history + real analysis context to Gemini."""
    model = _get_gemini_model()

    # Build conversation history for Gemini
    # First message always includes the full analysis context
    history = []

    if chat_history:
        # Inject context into the first user message
        first_user = chat_history[0]
        history.append({
            "role": "user",
            "parts": [
                f"Here is the complete compliance analysis data:\n\n{analysis_context}\n\n"
                f"My question: {first_user['content']}"
            ]
        })
        # Add the first assistant response
        if len(chat_history) > 1:
            history.append({
                "role": "model",
                "parts": [chat_history[1]['content']]
            })
        # Add remaining turns
        for msg in chat_history[2:]:
            history.append({
                "role": "user" if msg["role"] == "user" else "model",
                "parts": [msg["content"]]
            })

    # Start or continue chat session
    chat = model.start_chat(history=history)

    # Compose the new message
    if not chat_history:
        # First message — include full context
        message = (
            f"Here is the complete compliance analysis data:\n\n{analysis_context}\n\n"
            f"My question: {question}"
        )
    else:
        # Follow-up — just the question (context already in history)
        message = question

    response = chat.send_message(message)
    return response.text.strip()


# ── Smart fallback using real data ────────────────────────────────────────────

def _smart_fallback(question: str, analysis_results: Dict, context: str) -> str:
    """
    Rule-based fallback that uses REAL analysis data — not generic hardcoded text.
    Extracts actual clause titles, scores, and counts from the results.
    """
    q = question.lower()
    clauses = analysis_results.get("clauses", [])

    missing = [c for c in clauses if c.get("status") == "missing"]
    partial = [c for c in clauses if c.get("status") == "partial"]
    compliant = [c for c in clauses if c.get("status") == "compliant"]
    flagged = [c for c in clauses if c.get("human_review_needed")]

    compliance_score = analysis_results.get("compliance_score", 0)
    risk_score = analysis_results.get("risk_score", 0)
    total = analysis_results.get("total_clauses", 0)

    # What are the biggest/highest risk gaps?
    if any(w in q for w in ["highest", "biggest", "worst", "critical", "priority", "urgent", "risk"]):
        if not missing:
            return f"Great news — no critical gaps were found in this analysis. Your compliance score is {compliance_score}%."
        lines = [f"The {len(missing)} highest-risk gaps (Not Addressed) are:\n"]
        for i, c in enumerate(missing[:5], 1):
            domains = ", ".join(c.get("risk_domains", [])) or "General"
            lines.append(
                f"{i}. [{c['reg_clause_id']}] **{c['reg_clause_title']}** "
                f"(similarity: {c['compliance_percentage']}%, domains: {domains})\n"
                f"   → {c.get('gap_description', '')}\n"
            )
        if len(missing) > 5:
            lines.append(f"...and {len(missing) - 5} more gaps. Check the Clauses tab for the full list.")
        return "".join(lines)

    # What should I fix first / prioritize?
    elif any(w in q for w in ["fix", "priorit", "start", "first", "begin", "action", "recommend", "improve"]):
        response = f"Based on your analysis (compliance: {compliance_score}%, risk: {risk_score}/100), here is the recommended remediation order:\n\n"
        if missing:
            response += f"**IMMEDIATE — {len(missing)} Not Addressed clauses:**\n"
            for c in missing[:4]:
                recs = c.get("recommendations", [])
                response += f"• [{c['reg_clause_id']}] {c['reg_clause_title']}\n"
                if recs:
                    response += f"  Action: {recs[0]}\n"
        if partial:
            response += f"\n**NEXT — {len(partial)} Partially Compliant clauses:**\n"
            for c in partial[:3]:
                response += f"• [{c['reg_clause_id']}] {c['reg_clause_title']} ({c['compliance_percentage']}% match)\n"
        if flagged:
            response += f"\n**ALSO — {len(flagged)} clauses flagged for human review** (borderline confidence — validate manually before decisions).\n"
        return response

    # How is compliance score calculated?
    elif any(w in q for w in ["calculat", "score", "how", "formula", "method"]):
        return (
            f"The compliance score is calculated as:\n\n"
            f"Score = (Fully Compliant × 1.0 + Partially Compliant × 0.5) ÷ Total Clauses × 100\n\n"
            f"Your analysis:\n"
            f"• {len(compliant)} Fully Compliant × 1.0 = {len(compliant):.1f} points\n"
            f"• {len(partial)} Partially Compliant × 0.5 = {len(partial) * 0.5:.1f} points\n"
            f"• {len(missing)} Not Addressed × 0.0 = 0 points\n"
            f"• Total = {len(compliant) + len(partial) * 0.5:.1f} ÷ {total} × 100 = **{compliance_score}%**\n\n"
            f"Risk score uses a weighted formula: (Missing × 2 + Partial × 1) ÷ (Total × 2) × 100 = **{risk_score}/100**"
        )

    # Partial clauses
    elif any(w in q for w in ["partial", "partial", "incomplete", "partly"]):
        if not partial:
            return "There are no partially compliant clauses in this analysis."
        lines = [f"There are {len(partial)} partially compliant clauses:\n"]
        for c in partial[:6]:
            lines.append(
                f"• [{c['reg_clause_id']}] {c['reg_clause_title']} — {c['compliance_percentage']}% match\n"
                f"  {c.get('gap_description', '')}\n"
            )
        return "".join(lines)

    # Human review
    elif any(w in q for w in ["human", "review", "flag", "borderline", "manual"]):
        if not flagged:
            return "No clauses were flagged for human review in this analysis. All classifications are above the confidence threshold."
        lines = [f"{len(flagged)} clauses were flagged for human review (borderline similarity scores):\n"]
        for c in flagged:
            lines.append(f"• [{c['reg_clause_id']}] {c['reg_clause_title']} — {c['compliance_percentage']}% similarity\n")
        lines.append("\nThese require manual validation before making policy decisions, as they are close to a classification boundary.")
        return "".join(lines)

    # Summary / overview
    elif any(w in q for w in ["summar", "overview", "overall", "tell me about", "explain the"]):
        return (
            f"Here is the analysis summary:\n\n"
            f"**Compliance Score: {compliance_score}%** | **Risk Score: {risk_score}/100**\n\n"
            f"Out of {total} regulatory clauses analyzed:\n"
            f"• ✅ {len(compliant)} Fully Compliant — well-covered in your policy\n"
            f"• ⚠️ {len(partial)} Partially Compliant — addressed but not explicitly enough\n"
            f"• ❌ {len(missing)} Not Addressed — critical gaps requiring new policy sections\n"
            f"• 👁 {len(flagged)} flagged for human review (borderline confidence)\n\n"
            + (f"Top priority gap: [{missing[0]['reg_clause_id']}] {missing[0]['reg_clause_title']}" if missing else "No critical gaps found.")
        )

    # Specific clause lookup
    elif any(c.get("reg_clause_title", "").lower() in q or c.get("reg_clause_id", "").lower() in q for c in clauses):
        for c in clauses:
            if c.get("reg_clause_title", "").lower() in q or c.get("reg_clause_id", "").lower() in q:
                return (
                    f"**[{c['reg_clause_id']}] {c['reg_clause_title']}**\n\n"
                    f"Status: {c.get('status_label', c['status'])}\n"
                    f"Similarity: {c.get('compliance_percentage', 0)}%\n"
                    f"Risk Level: {c.get('risk_level', 'N/A')}\n\n"
                    f"Regulatory Requirement:\n{c.get('reg_clause_text', '')[:400]}\n\n"
                    f"Matched Policy Section:\n{c.get('matched_policy_text', 'No match found')[:300]}\n\n"
                    f"Gap Analysis: {c.get('gap_description', '')}\n\n"
                    f"Recommendations:\n" + "\n".join(f"• {r}" for r in c.get("recommendations", []))
                )

    # Default: give a useful analysis-grounded answer
    else:
        top_gaps = ", ".join(f"[{c['reg_clause_id']}] {c['reg_clause_title']}" for c in missing[:3])
        return (
            f"Based on your compliance analysis:\n\n"
            f"Your policy achieves a **{compliance_score}% compliance score** against the regulatory document, "
            f"with a risk score of **{risk_score}/100**.\n\n"
            f"The main areas needing attention are: {top_gaps or 'none identified'}.\n\n"
            f"You can ask me about:\n"
            f"• Specific gaps (e.g. 'What is the MFA gap?')\n"
            f"• Prioritization (e.g. 'What should I fix first?')\n"
            f"• Scoring (e.g. 'How is the compliance score calculated?')\n"
            f"• Partial clauses, human review flags, or any specific clause ID"
        )


# ── Chat route uses this function ─────────────────────────────────────────────

def generate_clause_explanation(rc: Dict, mc: Optional[Dict], status: str) -> str:
    """Generate an AI explanation for a specific clause during analysis."""
    if not settings.GEMINI_API_KEY or not settings.GEMINI_API_KEY.strip():
        # Return a structured fallback based on real clause data
        if status == "compliant":
            return f"This clause is well-covered in your policy with high semantic similarity."
        elif status == "partial":
            return (
                f"Partial coverage found. Your policy addresses some aspects of '{rc.get('title', '')}' "
                f"but key implementation details or explicit requirements may be missing."
            )
        else:
            return (
                f"No adequate policy coverage found for '{rc.get('title', '')}'. "
                f"This regulatory requirement needs an explicit policy section."
            )

    try:
        model = _get_gemini_model()
        prompt = (
            f"Regulatory clause: {rc.get('title', '')}\n"
            f"{rc.get('text', '')[:400]}\n\n"
            f"{'Matched policy clause: ' + mc.get('title', '') if mc else 'No matching policy clause found.'}\n"
            f"{mc.get('text', '')[:300] if mc else ''}\n\n"
            f"Compliance status: {status}\n\n"
            f"In 3-4 sentences: explain the compliance gap and give 3 specific recommendations."
        )
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"[RAG] Clause explanation failed: {e}")
        return f"Gap identified for '{rc.get('title', '')}'. Review the matched clause and update policy accordingly."
