from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    regulatory_filename = Column(String, nullable=False)
    policy_filename = Column(String, nullable=False)
    framework = Column(String, default="General")
    status = Column(String, default="pending")  # pending, processing, completed, failed
    compliance_score = Column(Float, nullable=True)
    risk_score = Column(Float, nullable=True)
    total_clauses = Column(Integer, nullable=True)
    compliant_count = Column(Integer, nullable=True)
    partial_count = Column(Integer, nullable=True)
    missing_count = Column(Integer, nullable=True)
    results = Column(JSON, nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="analyses")
    chat_messages = relationship("ChatMessage", back_populates="analysis", cascade="all, delete-orphan")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("analyses.id"), nullable=False)
    role = Column(String, nullable=False)  # user / assistant
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    analysis = relationship("Analysis", back_populates="chat_messages")
