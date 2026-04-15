import csv
import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.analysis import Analysis

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/{analysis_id}/csv")
def export_csv(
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

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis not completed")

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow(["Compliance Analysis Report"])
    writer.writerow(["Regulatory Document", analysis.regulatory_filename])
    writer.writerow(["Policy Document", analysis.policy_filename])
    writer.writerow(["Framework", analysis.framework])
    writer.writerow(["Compliance Score", f"{analysis.compliance_score}%"])
    writer.writerow(["Risk Score", f"{analysis.risk_score}/100"])
    writer.writerow([])
    writer.writerow(["Clause ID", "Regulatory Clause", "Matched Policy Clause", "Similarity %", "Status", "Risk Level", "Gap Description"])

    results = (analysis.results or {}).get("clauses", [])
    for r in results:
        writer.writerow([
            r.get("reg_clause_id", ""),
            r.get("reg_clause_title", ""),
            r.get("matched_policy_title", "N/A"),
            r.get("compliance_percentage", 0),
            r.get("status_label", ""),
            r.get("risk_level", ""),
            r.get("gap_description", ""),
        ])

    output.seek(0)
    filename = f"compliance_report_{analysis_id}.csv"

    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/{analysis_id}/summary")
def get_summary(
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

    results = (analysis.results or {}).get("clauses", [])
    high_risk = [r for r in results if r.get("risk_level") == "High"]
    medium_risk = [r for r in results if r.get("risk_level") == "Medium"]

    return {
        "compliance_score": analysis.compliance_score,
        "risk_score": analysis.risk_score,
        "total_clauses": analysis.total_clauses,
        "compliant_count": analysis.compliant_count,
        "partial_count": analysis.partial_count,
        "missing_count": analysis.missing_count,
        "high_risk_clauses": high_risk[:5],
        "medium_risk_clauses": medium_risk[:5],
    }
