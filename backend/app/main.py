# CareerPath AI ka backend (FastAPI)
# sara backend python mein hai, frontend alag react app hai
# career recommendation wala kaam app/recommender.py mein hai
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
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "*"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


# request body wale models (pydantic se validation hoti hai)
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
    months: int  # sirf 3, 6 ya 12 allowed hain, check endpoint mein hai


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


# login check karne wale helper functions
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


# yahan se API routes shuru hote hain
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
        tasks.append({
            "week": week, "phase": phase,
            "title": f"Week {week}: {skill} ({phase})",
            "topic": skill,
            "exercise": f"Study {skill} basics and complete guided exercises",
            "project": career["projects"][(week - 1) % len(career["projects"])] if phase == "Projects" else "",
            "resource": resources.get(skill.lower(), {"title": "freeCodeCamp", "url": "https://www.freecodecamp.org/"}),
            "milestone": f"Can explain and use {skill} in a small project" if week % 4 == 0 else "",
            "done": False,
        })
    roadmap = LearningRoadmap(user_id=user.id, career_title=career["title"],
                              duration_months=body.months, tasks=tasks)
    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)
    return {"id": roadmap.id, "career_title": roadmap.career_title,
            "duration_months": roadmap.duration_months, "tasks": roadmap.tasks}


@app.get("/api/roadmap/latest")
def latest_roadmap(user: User = Depends(current_user), db: Session = Depends(get_db)):
    roadmap = (db.query(LearningRoadmap).filter_by(user_id=user.id)
               .order_by(LearningRoadmap.id.desc()).first())
    if not roadmap:
        raise HTTPException(404, "No roadmap yet")
    return {"id": roadmap.id, "career_title": roadmap.career_title,
            "duration_months": roadmap.duration_months, "tasks": roadmap.tasks}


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
    return {"tasks": tasks, "progress_percent": round(100 * done_count / len(tasks), 1)}


# AI counselor chat (api key na ho to demo mode chalta hai)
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
    text = message.lower().strip()
    by_title = {c["title"].lower(): c for c in careers}
    aliases = {"ai": "AI Engineer", "artificial intelligence": "AI Engineer",
               "machine learning": "Machine Learning Engineer", "ml": "Machine Learning Engineer",
               "data scientist": "Data Scientist", "data analyst": "Data Analyst",
               "data": "Data Analyst", "software": "Software Engineer",
               "full stack": "Full Stack Developer", "web": "Full Stack Developer",
               "cyber": "Cybersecurity Analyst", "security": "Cybersecurity Analyst",
               "cloud": "Cloud Engineer", "robot": "Robotics Engineer", "robotics": "Robotics Engineer",
               "design": "UI/UX Designer", "ui": "UI/UX Designer", "ux": "UI/UX Designer",
               "product manager": "Product Manager", "business": "Business Analyst",
               "research": "Research Scientist", "doctor": "Doctor (MBBS)", "mbbs": "Doctor (MBBS)",
               "dentist": "Dentist", "pharmacist": "Pharmacist", "nurse": "Nurse", "lawyer": "Lawyer",
               "teacher": "Teacher", "pilot": "Pilot", "chef": "Chef / Culinary Artist",
               "accountant": "Accountant", "architect": "Architect", "civil engineer": "Civil Engineer",
               "mechanical": "Mechanical Engineer", "electrical": "Electrical Engineer",
               "marketing": "Marketing Manager", "journalist": "Journalist", "css": "Civil Servant (CSS Officer)",
               "army": "Military Officer", "police": "Police Officer", "farmer": "Agriculture Scientist",
               "veterinary": "Veterinarian", "entrepreneur": "Entrepreneur", "businessman": "Entrepreneur"}
    mentioned = [c for title, c in by_title.items() if title in text]
    if not mentioned:
        import re as _re
        for alias, title in sorted(aliases.items(), key=lambda kv: -len(kv[0])):
            if _re.search(r"\b" + _re.escape(alias) + r"\b", text) and title.lower() in by_title:
                mentioned = [by_title[title.lower()]]; break

    def describe(c):
        return (f"{c['title']}: {c['description']} Core skills: {', '.join(c['technical_skills'])}. "
                f"Education: {c['education']}. Start with: {'; '.join(c['entry_path'])}. "
                f"Alternatives: {', '.join(c['alternatives'])}.")

    if text.split() and text.split()[0].strip("!.,") in ["hello", "hi", "salam", "assalam"]:
        return ("Hello! I am your CareerPath AI counselor. Ask me which career suits you, "
                "what skills a career needs, or how to prepare for it.")
    if "thank" in text or "shukriya" in text:
        return "You are welcome. Keep learning step by step and build projects to prove your skills."
    if "salary" in text or "pay" in text or "paisa" in text:
        return ("I do not invent salary figures. Pay depends on country, company and your proven skills. "
                "Focus on skills and projects first; check current job listings in your city for real ranges.")
    if ("vs" in text or "difference" in text or "farq" in text) and len(mentioned) >= 1:
        others = [c for c in careers if c not in mentioned]
        second = mentioned[1] if len(mentioned) > 1 else None
        if second is None:
            import re as _re
            for alias, title in sorted(aliases.items(), key=lambda kv: -len(kv[0])):
                if _re.search(r"\b" + _re.escape(alias) + r"\b", text) and title.lower() in by_title and by_title[title.lower()] not in mentioned:
                    second = by_title[title.lower()]; break
        if second:
            a, b = mentioned[0], second
            return (f"{a['title']} vs {b['title']}: "
                    f"{a['title']}: {a['description']} Skills: {', '.join(a['technical_skills'])}. "
                    f"{b['title']}: {b['description']} Skills: {', '.join(b['technical_skills'])}. "
                    "Choose by the daily work you enjoy more, not by the title.")
    if mentioned and any(w in text for w in ["skill", "learn", "seekh", "prepare", "tayari", "start", "roadmap", "path"]):
        c = mentioned[0]
        return (f"To become a {c['title']}, learn in this order: {'; '.join(c['entry_path'])}. "
                f"Then: {'; '.join(c['intermediate_path'])}. Core skills: {', '.join(c['technical_skills'])}. "
                "Open the Roadmap page and I will generate a weekly plan for you.")
    if mentioned:
        return describe(mentioned[0])
    if "roadmap" in text or "plan" in text:
        target = top_career or "AI Engineer"
        return (f"For {target}, use the Roadmap page: choose the career, pick 3, 6 or 12 months, "
                "and follow the weekly topics, exercises and projects. Tick tasks off as you finish them.")
    if "subject" in text or "university" in text or "degree" in text:
        return ("For AI and computing careers, the most useful university subjects are programming, "
                "data structures, mathematics/statistics, databases and machine learning. "
                "For robotics add electronics, control systems and mechanics basics.")
    if "language" in text or "programming" in text:
        return ("Learn Python first for AI, data and backend work. For websites, start with HTML, CSS "
                "and JavaScript, then React. Master one language deeply before jumping to the next.")
    if "project" in text:
        return ("Build projects that solve a real problem: a career guidance system, object detection, "
                "a marks prediction API, or a small business website. Put code on GitHub with a clear README.")
    if "interview" in text or "job" in text:
        return ("For jobs and interviews: keep your CV truthful and project-focused, be able to explain "
                "every project on it, practice the basics of your field, and show GitHub code as proof.")
    if "confus" in text or "which career" in text or "suits" in text or "choose" in text:
        if top_career:
            return (f"Based on your profile and assessment, your current top match is {top_career}. "
                    "Open Recommendations to see your top 5 with reasons, then check the skill gap for your favourite.")
        return ("Complete your profile and the assessment first, then open Recommendations — "
                "the engine will rank careers by your interests, skills, subjects and goals.")
    if "skill" in text:
        return ("Build skills in this order: one programming language deeply, mathematics and statistics "
                "basics, then field tools, and always finish small projects for your portfolio.")
    if top_career:
        return (f"Based on your profile, your current top match is {top_career}. Ask me about its skills, "
                "learning path or alternatives, or ask how it compares with another career.")
    interests = ", ".join(profile.get("interests") or []) or "your interests"
    return (f"I can help you explore careers around {interests}. Try asking: 'What skills do I need for "
            "AI Engineer?', 'AI Engineer vs Data Scientist', or 'Which subjects are important?'")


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
            pass  # llm fail ho jaye to neeche demo mode chal jayega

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


# admin wale routes, sirf role=admin ke liye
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
