# database tables yahan hain (SQLAlchemy)
# local mein sqlite chalta hai, production mein DATABASE_URL se postgres lag sakta hai
import os
from datetime import datetime, timezone

from sqlalchemy import (Boolean, Column, DateTime, Float, ForeignKey, Integer,
                        JSON, String, Text, create_engine)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./careerpath.db")
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, default="")
    role = Column(String, default="student")  # student | admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    profile = relationship("StudentProfile", back_populates="user", uselist=False)


class StudentProfile(Base):
    __tablename__ = "student_profiles"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    age_range = Column(String, default="")
    country = Column(String, default="")
    education_level = Column(String, default="")
    degree = Column(String, default="")
    subjects = Column(JSON, default=list)
    favourite_subjects = Column(JSON, default=list)
    technical_skills = Column(JSON, default=list)
    soft_skills = Column(JSON, default=list)
    interests = Column(JSON, default=list)
    work_environment = Column(String, default="")
    career_goals = Column(JSON, default=list)
    learning_style = Column(String, default="")
    academic_performance = Column(String, default="")
    user = relationship("User", back_populates="profile")


class AssessmentResponse(Base):
    __tablename__ = "assessment_responses"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    answers = Column(JSON, default=dict)
    scores = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Career(Base):
    __tablename__ = "careers"
    id = Column(Integer, primary_key=True)
    title = Column(String, unique=True, index=True)
    category = Column(String, default="")
    data = Column(JSON, default=dict)  # pura career record json mein save hota hai


class CareerRecommendation(Base):
    __tablename__ = "career_recommendations"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    career_title = Column(String)
    match_score = Column(Float)
    explanation = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class LearningRoadmap(Base):
    __tablename__ = "learning_roadmaps"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    career_title = Column(String)
    duration_months = Column(Integer)
    tasks = Column(JSON, default=list)  # [{week,title,topic,exercise,project,resource,done}]
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ChatHistory(Base):
    __tablename__ = "chat_history"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    role = Column(String)  # user | assistant
    message = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class LearningResource(Base):
    __tablename__ = "learning_resources"
    id = Column(Integer, primary_key=True)
    title = Column(String)
    url = Column(String)
    skill = Column(String, index=True)
    free = Column(Boolean, default=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
