from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.analysis import Analysis, ChatMessage
from app.services.rag_service import answer_compliance_question

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    analysis_id: int
    message: str


@router.post("/")
def send_message(
    data: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify analysis belongs to user
    analysis = db.query(Analysis).filter(
        Analysis.id == data.analysis_id,
        Analysis.user_id == current_user.id,
    ).first()

    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis not completed yet")

    # Get full conversation history
    history = db.query(ChatMessage).filter(
        ChatMessage.analysis_id == data.analysis_id
    ).order_by(ChatMessage.created_at).all()

    history_dicts = [{"role": m.role, "content": m.content} for m in history]

    # Save user message first
    user_msg = ChatMessage(
        analysis_id=data.analysis_id,
        role="user",
        content=data.message,
    )
    db.add(user_msg)

    # Build FULL analysis context — includes all clause data (real document content)
    # analysis.results contains: { clauses: [...], scores: {...}, domain_breakdown: {...} }
    stored_results = analysis.results or {}
    clauses = stored_results.get("clauses", [])
    scores = stored_results.get("scores", {})

    full_context = {
        # Top-level scores
        "compliance_score": analysis.compliance_score,
        "risk_score": analysis.risk_score,
        "total_clauses": analysis.total_clauses,
        "compliant_count": analysis.compliant_count,
        "partial_count": analysis.partial_count,
        "missing_count": analysis.missing_count,
        "human_review_count": stored_results.get("human_review_count", 0),
        "average_similarity": stored_results.get("average_similarity", 0),
        "domain_breakdown": stored_results.get("domain_breakdown", {}),

        # Document filenames for context
        "regulatory_filename": analysis.regulatory_filename,
        "policy_filename": analysis.policy_filename,
        "framework": analysis.framework,

        # THE KEY PART: all clause data with real document text
        # Each clause has: reg_clause_id, reg_clause_title, reg_clause_text,
        #                  matched_policy_title, matched_policy_text,
        #                  similarity_score, compliance_percentage,
        #                  status, status_label, risk_level,
        #                  risk_domains, gap_description, recommendations
        "clauses": clauses,

        # Scores sub-dict for _build_analysis_context
        "scores": {
            "compliance_score": analysis.compliance_score,
            "risk_score": analysis.risk_score,
            "total_clauses": analysis.total_clauses,
            "compliant_count": analysis.compliant_count,
            "partial_count": analysis.partial_count,
            "missing_count": analysis.missing_count,
            "human_review_count": stored_results.get("human_review_count", 0),
            "average_similarity": stored_results.get("average_similarity", 0),
            "domain_breakdown": stored_results.get("domain_breakdown", {}),
        },
    }

    # Call RAG service with real data + conversation history
    response_text = answer_compliance_question(
        question=data.message,
        analysis_results=full_context,
        chat_history=history_dicts,
    )

    # Save assistant response
    assistant_msg = ChatMessage(
        analysis_id=data.analysis_id,
        role="assistant",
        content=response_text,
    )
    db.add(assistant_msg)
    db.commit()

    return {
        "message": response_text,
        "role": "assistant",
    }


@router.get("/{analysis_id}/history")
def get_chat_history(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    analysis = db.query(Analysis).filter(
        Analysis.id == analysis_id,
        Analysis.user_id == current_user.id,
    ).first()

    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    messages = db.query(ChatMessage).filter(
        ChatMessage.analysis_id == analysis_id
    ).order_by(ChatMessage.created_at).all()

    return [
        {
            "role": m.role,
            "content": m.content,
            "created_at": m.created_at.isoformat(),
        }
        for m in messages
    ]
