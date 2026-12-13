"""CareerPath AI backend — Python/FastAPI.

Python is the primary language: the API, authentication, database layer and
the AI recommendation engine (NumPy + Pandas + Scikit-learn, see
app/recommender.py) are all Python. There is no Node.js backend.
"""
import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from .careers_data import CAREERS, FREE_RESOURCES
from .models import (AssessmentResponse, Base, Career, CareerRecommendation,
                     ChatHistory, LearningResource, LearningRoadmap,
                     StudentProfile, User, engine, get_db)
from .recommender import ASSESSMENT_TRAITS, recommend, skill_gap
from .security import create_token, decode_token, hash_password, verify_password


def seed(db: Session):
    for career in CAREERS:
        if not db.query(Career).filter_by(title=career["title"]).first():
            db.add(Career(title=career["title"], category=career["category"], data=career))
    for title, url, skill in FREE_RESOURCES:
        if not db.query(LearningResource).filter_by(title=title).first():
            db.add(LearningResource(title=title, url=url, skill=skill, free=True))
    admin_email, admin_pw = os.getenv("ADMIN_EMAIL"), os.getenv("ADMIN_PASSWORD")
    if admin_email and admin_pw and not db.query(User).filter_by(email=admin_email).first():
        db.add(User(email=admin_email, password_hash=hash_password(admin_pw),
                    full_name="Admin", role="admin"))
    db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    from .models import SessionLocal
    db = SessionLocal()
    try:
        seed(db)
    finally:
        db.close()
    yield


app = FastAPI(title="CareerPath AI API", version="1.0.0", lifespan=lifespan)
cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
allow_all_origins = "*" in cors_origins
app.add_middleware(CORSMiddleware, allow_origins=["*"] if allow_all_origins else cors_origins,
                   allow_credentials=not allow_all_origins, allow_methods=["*"], allow_headers=["*"])


# ---------- schemas ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = ""


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    age_range: str = ""
    country: str = ""
    education_level: str = ""
    degree: str = ""
    subjects: list[str] = []
    favourite_subjects: list[str] = []
    technical_skills: list[str] = []
    soft_skills: list[str] = []
    interests: list[str] = []
    work_environment: str = ""
    career_goals: list[str] = []
    learning_style: str = ""
    academic_performance: str = ""


class AssessmentIn(BaseModel):
    answers: dict[str, int]  # trait -> 1..5


class RoadmapIn(BaseModel):
    career_title: str
    months: int  # validated in endpoint (3|6|12)


class TaskPatchIn(BaseModel):
    index: int
    done: bool


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class ResourceIn(BaseModel):
    title: str
    url: str
    skill: str
    free: bool = True


class CareerIn(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    category: str = "Other"
    description: str = ""
    responsibilities: list[str] = []
    technical_skills: list[str] = []
    soft_skills: list[str] = []
    education: str = ""
    interests: list[str] = []
    subjects: list[str] = []
    work_environments: list[str] = []
    goals: list[str] = []
    entry_path: list[str] = []
    intermediate_path: list[str] = []
    advanced_path: list[str] = []
    projects: list[str] = []
    alternatives: list[str] = []


# ---------- auth helpers ----------
def current_user(authorization: str | None = Header(default=None),
                 db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing bearer token")
    try:
        payload = decode_token(authorization[7:])
    except Exception:
        raise HTTPException(401, "Invalid or expired token")
    user = db.get(User, int(payload["sub"]))
    if not user or not user.is_active:
        raise HTTPException(401, "User not found or inactive")
    return user


def admin_user(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Admin access required")
    return user


def user_out(user: User) -> dict:
    return {"id": user.id, "email": user.email, "full_name": user.full_name,
            "role": user.role, "created_at": str(user.created_at)}


def profile_dict(profile: StudentProfile | None) -> dict:
    if not profile:
        return {}
    return {k: getattr(profile, k) for k in
            ["age_range", "country", "education_level", "degree", "subjects",
             "favourite_subjects", "technical_skills", "soft_skills", "interests",
             "work_environment", "career_goals", "learning_style", "academic_performance"]}


def careers_list(db: Session) -> list:
    rows = db.query(Career).all()
    return [r.data for r in rows] if rows else CAREERS


def find_career(db: Session, title: str) -> dict:
    for career in careers_list(db):
        if career["title"].lower() == title.lower():
            return career
    raise HTTPException(404, "Career not found")


def roadmap_out(roadmap: LearningRoadmap) -> dict:
    tasks = []
    for task in roadmap.tasks or []:
        normalized = dict(task)
        resource = normalized.get("resource")
        if isinstance(resource, dict):
            normalized["resource"] = resource.get("url") or ""
        elif not isinstance(resource, str):
            normalized["resource"] = ""
        tasks.append(normalized)
    return {"id": roadmap.id, "career_title": roadmap.career_title,
            "duration_months": roadmap.duration_months, "tasks": tasks}


# ---------- routes ----------
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CareerPath AI backend (Python/FastAPI)"}


@app.post("/api/auth/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter_by(email=body.email).first():
        raise HTTPException(400, "Email already registered")
    user = User(email=body.email, password_hash=hash_password(body.password),
                full_name=body.full_name, role="student")
    db.add(user)
    db.commit()
    db.refresh(user)
    tok = create_token(user.id, user.role)
    return {"access_token": tok, "token": tok, "token_type": "bearer", "user": user_out(user)}


@app.post("/api/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=body.email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    tok = create_token(user.id, user.role)
    return {"access_token": tok, "token": tok, "token_type": "bearer", "user": user_out(user)}


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@app.get("/api/profile")
def get_profile(user: User = Depends(current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    return profile_dict(profile)


@app.put("/api/profile")
def put_profile(body: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    if not profile:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)
    for key, value in body.model_dump().items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile_dict(profile)


@app.post("/api/assessment")
def assessment(body: AssessmentIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    scores = {}
    for trait in ASSESSMENT_TRAITS:
        value = body.answers.get(trait)
        if value is None or not (1 <= int(value) <= 5):
            raise HTTPException(422, f"Answer for '{trait}' must be 1-5")
        scores[trait] = int(value)
    row = AssessmentResponse(user_id=user.id, answers=body.answers, scores=scores)
    db.add(row)
    db.commit()
    return {"scores": scores,
            "note": "This assessment is guidance only, not a scientific personality diagnosis."}


@app.get("/api/careers")
def list_careers(db: Session = Depends(get_db)):
    return careers_list(db)


@app.get("/api/careers/{title}")
def career_detail(title: str, db: Session = Depends(get_db)):
    return find_career(db, title)


@app.post("/api/recommendations")
def make_recommendations(user: User = Depends(current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    if not profile:
        raise HTTPException(400, "Complete your profile first")
    latest = (db.query(AssessmentResponse).filter_by(user_id=user.id)
              .order_by(AssessmentResponse.id.desc()).first())
    results = recommend(profile_dict(profile), careers_list(db),
                        latest.scores if latest else None, top_n=5)
    for r in results:
        db.add(CareerRecommendation(user_id=user.id, career_title=r["career_title"],
                                    match_score=float(r["match_score"]), explanation=r))
    db.commit()
    return {"recommendations": results}


@app.get("/api/recommendations/latest")
def latest_recommendations(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = (db.query(CareerRecommendation).filter_by(user_id=user.id)
            .order_by(CareerRecommendation.id.desc()).limit(5).all())
    return {"recommendations": [r.explanation for r in reversed(rows)]}


@app.get("/api/skill-gap/{career_title}")
def get_skill_gap(career_title: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    if not profile:
        raise HTTPException(400, "Complete your profile first")
    return skill_gap(profile_dict(profile), find_career(db, career_title))


@app.post("/api/roadmap")
def make_roadmap(body: RoadmapIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.months not in (3, 6, 12):
        raise HTTPException(422, "months must be 3, 6 or 12")
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    if not profile:
        raise HTTPException(400, "Complete your profile first")
    career = find_career(db, body.career_title)
    gap = skill_gap(profile_dict(profile), career)
    skills_to_learn = gap["missing"] or career["technical_skills"]
    resources = {r.skill.lower(): {"title": r.title, "url": r.url}
                 for r in db.query(LearningResource).all()}
    weeks = body.months * 4
    tasks = []
    for week in range(1, weeks + 1):
        skill = skills_to_learn[(week - 1) % len(skills_to_learn)]
        phase = "Foundations" if week <= weeks // 3 else ("Practice" if week <= 2 * weeks // 3 else "Projects")
        resource = resources.get(
            skill.lower(),
            {"title": "freeCodeCamp", "url": "https://www.freecodecamp.org/"},
        )
        tasks.append({
            "week": week, "phase": phase,
            "title": f"Week {week}: {skill} ({phase})",
            "topic": skill,
            "exercise": f"Study {skill} basics and complete guided exercises",
            "project": career["projects"][(week - 1) % len(career["projects"])] if phase == "Projects" else "",
            "resource": resource["url"],
            "milestone": f"Can explain and use {skill} in a small project" if week % 4 == 0 else "",
            "done": False,
        })
    roadmap = LearningRoadmap(user_id=user.id, career_title=career["title"],
                              duration_months=body.months, tasks=tasks)
    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)
    return roadmap_out(roadmap)


@app.get("/api/roadmap/latest")
def latest_roadmap(user: User = Depends(current_user), db: Session = Depends(get_db)):
    roadmap = (db.query(LearningRoadmap).filter_by(user_id=user.id)
               .order_by(LearningRoadmap.id.desc()).first())
    if not roadmap:
        raise HTTPException(404, "No roadmap yet")
    return roadmap_out(roadmap)


@app.patch("/api/roadmap/task")
def patch_task(body: TaskPatchIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    roadmap = (db.query(LearningRoadmap).filter_by(user_id=user.id)
               .order_by(LearningRoadmap.id.desc()).first())
    if not roadmap:
        raise HTTPException(404, "No roadmap yet")
    tasks = list(roadmap.tasks)
    if not (0 <= body.index < len(tasks)):
        raise HTTPException(422, "Task index out of range")
    tasks[body.index] = {**tasks[body.index], "done": body.done}
    roadmap.tasks = tasks
    db.commit()
    done_count = sum(1 for t in tasks if t.get("done"))
    output = roadmap_out(roadmap)
    output["progress_percent"] = round(100 * done_count / len(tasks), 1)
    return output


# ---------- AI counselor chat ----------
_chat_hits: dict[int, deque] = defaultdict(deque)


def rate_limited(user_id: int, limit: int = 20, window: int = 60) -> bool:
    now = time.time()
    hits = _chat_hits[user_id]
    while hits and hits[0] < now - window:
        hits.popleft()
    if len(hits) >= limit:
        return True
    hits.append(now)
    return False


def demo_counselor(message: str, profile: dict, top_career: str | None, careers: list) -> str:
    text = message.lower()
    mentioned = [career for career in careers if career["title"].lower() in text]

    if ("difference" in text or " vs " in f" {text} " or "compare" in text) and len(mentioned) >= 2:
        comparisons = []
        for career in mentioned[:2]:
            comparisons.append(
                f"{career['title']} — {career['description']} "
                f"Key skills: {', '.join(career['technical_skills'])}. "
                f"Education: {career['education']}."
            )
        return "\n\n".join(comparisons)

    if mentioned:
        career = mentioned[0]
        skills = ", ".join(career["technical_skills"])
        entry = "; ".join(career["entry_path"])
        if any(word in text for word in ("roadmap", "prepare", "learn", "start", "path", "steps")):
            intermediate = "; ".join(career["intermediate_path"])
            return (f"{career['title']} learning roadmap:\n"
                    f"1. Start: {entry}\n"
                    f"2. Build practice: {'; '.join(career['projects'])}\n"
                    f"3. Improve: {intermediate}")
        if any(word in text for word in ("skill", "skills", "need", "learn")):
            return (f"To become a {career['title']}, focus on: {skills}. "
                    f"Begin with: {entry}.")
        if any(word in text for word in ("subject", "education", "university", "degree")):
            subjects = ", ".join(career["subjects"])
            return (f"For {career['title']}, useful subjects include {subjects}. "
                    f"Typical education: {career['education']}.")
        return (f"{career['title']}: {career['description']} Core skills: {skills}. "
                f"Education: {career['education']}. Start with: {entry}.")

    if "vs" in text or "difference" in text or "compare" in text:
        return ("Tell me the two career names you want to compare, for example "
                "'AI Engineer vs Data Scientist', and I will compare their work, skills and education.")
    if "language" in text and "first" in text:
        return ("For AI, data science and backend work, Python is usually the best first language. "
                "For web development, begin with HTML, CSS and JavaScript. "
                "Choose based on the career you want and build one small project.")
    if "subject" in text or "university" in text or "degree" in text:
        subjects = profile.get("subjects") or profile.get("favourite_subjects") or []
        profile_subjects = ", ".join(subjects) if subjects else "Mathematics and Computer Science"
        return (f"Useful university subjects vary by career, but strong choices include {profile_subjects}, "
                "Mathematics, Statistics, Computer Science and English. "
                "Tell me the career name for a more specific subject guide.")
    if "skill" in text:
        if top_career:
            career = next((c for c in careers if c["title"].lower() == top_career.lower()), None)
            if career:
                return (f"For {top_career}, your priority skills are "
                        f"{', '.join(career['technical_skills'])}. "
                        f"Start with: {'; '.join(career['entry_path'])}.")
        return ("Build skills in this order: one programming language deeply, mathematics and "
                "statistics basics, field-specific tools, then 2-3 portfolio projects.")
    if any(word in text for word in ("roadmap", "prepare", "plan", "how can i")):
        if top_career:
            career = next((c for c in careers if c["title"].lower() == top_career.lower()), None)
            if career:
                return (f"For {top_career}, follow this plan:\n"
                        f"1. {career['entry_path'][0]}\n"
                        f"2. {'; '.join(career['intermediate_path'])}\n"
                        f"3. Build: {'; '.join(career['projects'])}")
        return ("Start with the fundamentals, then practise with a guided exercise, and finish with "
                "a portfolio project. Tell me your target career for a personalised roadmap.")
    if any(word in text for word in ("career", "interest")):
        if top_career:
            return (f"Your current top recommendation is {top_career}. "
                    "Ask about its skills, education or learning roadmap, or open Career Recommendations "
                    "to compare all matches.")
        interests = ", ".join(profile.get("interests") or []) or "your interests"
        return (f"I can help explore careers based on {interests}. Complete your profile and assessment "
                "so I can recommend a suitable career.")
    if text.strip() in ("hi", "hello", "hey", "salam", "assalamualaikum"):
        return ("Hello! Ask me about a specific career, skills you need, subject choices, or an "
                "AI Engineer-style learning roadmap.")
    if top_career:
        return (f"Based on your profile, your current top match is {top_career}. Ask me about its "
                f"skills, learning path or alternatives, or generate your roadmap from the dashboard.")
    interests = ", ".join(profile.get("interests") or []) or "your interests"
    return (f"I can help you explore careers around {interests}. Complete your profile and "
            "assessment, then generate recommendations for personalised guidance.")


@app.post("/api/chat")
async def chat(body: ChatIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if rate_limited(user.id):
        raise HTTPException(429, "Too many messages, please wait a minute")
    profile = profile_dict(db.query(StudentProfile).filter_by(user_id=user.id).first())
    latest = (db.query(CareerRecommendation).filter_by(user_id=user.id)
              .order_by(CareerRecommendation.match_score.desc()).first())
    top_career = latest.career_title if latest else None
    db.add(ChatHistory(user_id=user.id, role="user", message=body.message))

    api_key = os.getenv("LLM_API_KEY")
    if api_key:
        try:
            base = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1")
            model = os.getenv("LLM_MODEL", "gpt-4o-mini")
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    f"{base}/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={"model": model, "messages": [
                        {"role": "system", "content":
                         "You are CareerPath AI, a career counselor for students. "
                         f"Student profile: {profile}. Top recommended career: {top_career}. "
                         "Never invent salary statistics or guarantee success."},
                        {"role": "user", "content": body.message}]})
                resp.raise_for_status()
                reply = resp.json()["choices"][0]["message"]["content"]
            db.add(ChatHistory(user_id=user.id, role="assistant", message=reply))
            db.commit()
            return {"reply": reply, "mode": "llm"}
        except Exception:
            pass  # fall back to demo mode below

    reply = demo_counselor(body.message, profile, top_career, careers_list(db))
    db.add(ChatHistory(user_id=user.id, role="assistant", message=reply))
    db.commit()
    return {"reply": reply, "mode": "demo",
            "note": "Demo mode: rule-based guidance from the CareerPath dataset. "
                    "Set LLM_API_KEY on the server for full AI counseling."}


@app.get("/api/dashboard")
def dashboard(user: User = Depends(current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    data = profile_dict(profile)
    fields = ["age_range", "country", "education_level", "degree", "subjects",
              "favourite_subjects", "technical_skills", "soft_skills", "interests",
              "work_environment", "career_goals", "learning_style"]
    completion = round(100 * sum(1 for f in fields if data.get(f)) / len(fields)) if profile else 0
    recs = (db.query(CareerRecommendation).filter_by(user_id=user.id)
            .order_by(CareerRecommendation.id.desc()).limit(5).all())
    roadmap = (db.query(LearningRoadmap).filter_by(user_id=user.id)
               .order_by(LearningRoadmap.id.desc()).first())
    roadmap_progress = 0
    if roadmap and roadmap.tasks:
        roadmap_progress = round(100 * sum(1 for t in roadmap.tasks if t.get("done")) / len(roadmap.tasks), 1)
    chats = db.query(ChatHistory).filter_by(user_id=user.id).count()
    return {
        "welcome": f"Welcome, {user.full_name or user.email}",
        "profile_completion_percent": completion,
        "profile_completion": completion,
        "recommended_careers": [r.explanation for r in reversed(recs)],
        "top_careers": [{"career_title": r.career_title, "match_score": r.match_score} for r in reversed(recs)],
        "selected_career_goal": roadmap.career_title if roadmap else (recs[0].career_title if recs else None),
        "roadmap_progress_percent": roadmap_progress,
        "roadmap_progress": roadmap_progress,
        "completed_tasks": sum(1 for t in roadmap.tasks if t.get("done")) if roadmap else 0,
        "recent_activity": ([f"{chats} chat messages with the AI counselor"] if chats else [])
                           + (["Assessment completed"] if db.query(AssessmentResponse).filter_by(user_id=user.id).count() else [])
                           + ([f"Roadmap for {roadmap.career_title} in progress"] if roadmap else []),
    }


# ---------- admin ----------
@app.get("/api/admin/users")
def admin_users(_: User = Depends(admin_user), db: Session = Depends(get_db)):
    return [user_out(u) for u in db.query(User).all()]


@app.get("/api/admin/careers")
def admin_careers(_: User = Depends(admin_user), db: Session = Depends(get_db)):
    return careers_list(db)


@app.get("/api/admin/resources")
def admin_resources(_: User = Depends(admin_user), db: Session = Depends(get_db)):
    return [{"id": r.id, "title": r.title, "url": r.url, "skill": r.skill, "free": r.free}
            for r in db.query(LearningResource).all()]


@app.post("/api/admin/resources")
def admin_add_resource(body: ResourceIn, _: User = Depends(admin_user), db: Session = Depends(get_db)):
    row = LearningResource(title=body.title, url=body.url, skill=body.skill, free=body.free)
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "title": row.title, "url": row.url, "skill": row.skill, "free": row.free}


@app.post("/api/admin/careers")
def admin_add_career(body: CareerIn, _: User = Depends(admin_user), db: Session = Depends(get_db)):
    title = body.title.strip()
    if not title:
        raise HTTPException(422, "Career title is required")
    existing = db.query(Career).filter(Career.title.ilike(title)).first()
    if existing:
        raise HTTPException(400, "Career already exists")
    data = body.model_dump()
    data["title"] = title
    data.setdefault("overview", data["description"])
    data.setdefault("beginner_path", data["entry_path"])
    row = Career(title=title, category=body.category, data=data)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.data


@app.get("/api/admin/activity")
def admin_activity(_: User = Depends(admin_user), db: Session = Depends(get_db)):
    return {"users": db.query(User).count(),
            "profiles": db.query(StudentProfile).count(),
            "assessments": db.query(AssessmentResponse).count(),
            "recommendations": db.query(CareerRecommendation).count(),
            "roadmaps": db.query(LearningRoadmap).count(),
            "chat_messages": db.query(ChatHistory).count(),
            "careers": db.query(Career).count(),
            "resources": db.query(LearningResource).count()}
