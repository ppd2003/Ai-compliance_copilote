import os
import shutil
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.analysis import Analysis

router = APIRouter(prefix="/analysis", tags=["analysis"])


def run_analysis_task(analysis_id: int, reg_path: str, policy_path: str, db_url: str):
    """Background analysis: extract → chunk → embed → compare → score."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from app.models.analysis import Analysis as AM
    from app.services.preprocessing import extract_text_from_pdf, split_into_clauses
    from app.services.nlp_engine import compare_documents, calculate_scores

    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    DB = sessionmaker(bind=engine)
    db = DB()

    try:
        a = db.query(AM).filter(AM.id == analysis_id).first()
        if not a:
            return

        a.status = "processing"
        db.commit()

        reg_text = extract_text_from_pdf(reg_path)
        pol_text = extract_text_from_pdf(policy_path)

        reg_clauses = split_into_clauses(reg_text)
        pol_clauses = split_into_clauses(pol_text)

        if len(reg_clauses) < 1 or len(pol_clauses) < 1:
            raise ValueError("Could not extract sufficient content from PDFs. Ensure files are valid text PDFs.")

        results = compare_documents(reg_clauses, pol_clauses)
        scores = calculate_scores(results)

        a.status = "completed"
        a.compliance_score = scores["compliance_score"]
        a.risk_score = scores["risk_score"]
        a.total_clauses = scores["total_clauses"]
        a.compliant_count = scores["compliant_count"]
        a.partial_count = scores["partial_count"]
        a.missing_count = scores["missing_count"]
        a.results = {
            "clauses": results,
            "scores": scores,
            "domain_breakdown": scores.get("domain_breakdown", {}),
            "human_review_count": scores.get("human_review_count", 0),
            "average_similarity": scores.get("average_similarity", 0),
        }
        a.completed_at = datetime.utcnow()
        db.commit()

    except Exception as e:
        a = db.query(AM).filter(AM.id == analysis_id).first()
        if a:
            a.status = "failed"
            a.error_message = str(e)
            db.commit()
    finally:
        db.close()


@router.post("/upload")
async def upload_and_analyze(
    background_tasks: BackgroundTasks,
    regulatory_doc: UploadFile = File(...),
    policy_doc: UploadFile = File(...),
    framework: Optional[str] = Form("General"),
    similarity_threshold: Optional[float] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    for f in [regulatory_doc, policy_doc]:
        if not f.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail=f"{f.filename} must be a PDF")

    upload_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(upload_dir, exist_ok=True)

    # Sanitize filenames
    reg_safe = "".join(c for c in regulatory_doc.filename if c.isalnum() or c in "._- ")
    pol_safe = "".join(c for c in policy_doc.filename if c.isalnum() or c in "._- ")

    reg_path = os.path.join(upload_dir, f"reg_{reg_safe}")
    pol_path = os.path.join(upload_dir, f"pol_{pol_safe}")

    with open(reg_path, "wb") as f:
        shutil.copyfileobj(regulatory_doc.file, f)
    with open(pol_path, "wb") as f:
        shutil.copyfileobj(policy_doc.file, f)

    analysis = Analysis(
        user_id=current_user.id,
        regulatory_filename=regulatory_doc.filename,
        policy_filename=policy_doc.filename,
        framework=framework or "General",
        status="pending",
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    background_tasks.add_task(
        run_analysis_task, analysis.id, reg_path, pol_path, settings.DATABASE_URL
    )

    return {"analysis_id": analysis.id, "status": "pending"}


# IMPORTANT: /history must be registered BEFORE /{analysis_id} to avoid route conflict
@router.get("/history")
def get_history(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(Analysis)
        .filter(Analysis.user_id == current_user.id)
        .order_by(Analysis.created_at.desc())
        .offset(skip).limit(limit).all()
    )
    return [_serialize_list(a) for a in items]


@router.get("/{analysis_id}")
def get_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    a = db.query(Analysis).filter(
        Analysis.id == analysis_id, Analysis.user_id == current_user.id
    ).first()
    if not a:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return _serialize_full(a)


@router.delete("/{analysis_id}")
def delete_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    a = db.query(Analysis).filter(
        Analysis.id == analysis_id, Analysis.user_id == current_user.id
    ).first()
    if not a:
        raise HTTPException(status_code=404, detail="Not found")
    db.delete(a)
    db.commit()
    return {"message": "Deleted"}


def _serialize_list(a: Analysis) -> dict:
    return {
        "id": a.id,
        "regulatory_filename": a.regulatory_filename,
        "policy_filename": a.policy_filename,
        "framework": a.framework,
        "status": a.status,
        "compliance_score": a.compliance_score,
        "risk_score": a.risk_score,
        "total_clauses": a.total_clauses,
        "compliant_count": a.compliant_count,
        "partial_count": a.partial_count,
        "missing_count": a.missing_count,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


def _serialize_full(a: Analysis) -> dict:
    d = _serialize_list(a)
    results = a.results or {}
    d.update({
        "results": results,
        "domain_breakdown": results.get("domain_breakdown", {}),
        "human_review_count": results.get("human_review_count", 0),
        "average_similarity": results.get("average_similarity", 0),
        "error_message": a.error_message,
        "completed_at": a.completed_at.isoformat() if a.completed_at else None,
    })
    return d
