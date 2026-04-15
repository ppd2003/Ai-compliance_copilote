from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.project import Project, ProjectAnalysis
from app.models.analysis import Analysis

router = APIRouter(prefix="/projects", tags=["projects"])


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    color: Optional[str] = "3D8BFF"
    framework: Optional[str] = "General"


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    framework: Optional[str] = None


def _serialize(p: Project, analysis_count: int = 0) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "description": p.description,
        "color": p.color,
        "framework": p.framework,
        "analysis_count": analysis_count,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


@router.get("/")
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    projects = (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    result = []
    for p in projects:
        count = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == p.id).count()
        result.append(_serialize(p, count))
    return result


@router.post("/")
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not data.name.strip():
        raise HTTPException(status_code=400, detail="Project name cannot be empty")
    p = Project(
        user_id=current_user.id,
        name=data.name.strip(),
        description=data.description or "",
        color=data.color or "3D8BFF",
        framework=data.framework or "General",
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return _serialize(p)


@router.get("/{project_id}")
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    # Get linked analyses
    links = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == project_id).all()
    analysis_ids = [l.analysis_id for l in links]
    analyses = []
    for aid in analysis_ids:
        a = db.query(Analysis).filter(Analysis.id == aid).first()
        if a:
            analyses.append({
                "id": a.id,
                "regulatory_filename": a.regulatory_filename,
                "policy_filename": a.policy_filename,
                "framework": a.framework,
                "status": a.status,
                "compliance_score": a.compliance_score,
                "risk_score": a.risk_score,
                "total_clauses": a.total_clauses,
                "missing_count": a.missing_count,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            })

    result = _serialize(p, len(analyses))
    result["analyses"] = analyses
    return result


@router.put("/{project_id}")
def update_project(
    project_id: int,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    if data.name is not None:
        p.name = data.name.strip()
    if data.description is not None:
        p.description = data.description
    if data.color is not None:
        p.color = data.color
    if data.framework is not None:
        p.framework = data.framework
    p.updated_at = datetime.utcnow()
    db.commit()
    return _serialize(p)


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(p)
    db.commit()
    return {"message": "Deleted"}


@router.post("/{project_id}/analyses/{analysis_id}")
def link_analysis(
    project_id: int,
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    a = db.query(Analysis).filter(Analysis.id == analysis_id, Analysis.user_id == current_user.id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Analysis not found")
    existing = db.query(ProjectAnalysis).filter(
        ProjectAnalysis.project_id == project_id,
        ProjectAnalysis.analysis_id == analysis_id
    ).first()
    if existing:
        return {"message": "Already linked"}
    link = ProjectAnalysis(project_id=project_id, analysis_id=analysis_id)
    db.add(link)
    db.commit()
    return {"message": "Linked"}
