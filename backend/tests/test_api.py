import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ["DATABASE_URL"] = "sqlite:///./test_careerpath.db"
os.environ["SECRET_KEY"] = "test-secret"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.models import Base, engine  # noqa: E402

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

from app.main import seed  # noqa: E402
from app.models import SessionLocal  # noqa: E402

_db = SessionLocal()
seed(_db)
_db.close()

client = TestClient(app)
TOKEN = {}


def auth():
    return {"Authorization": f"Bearer {TOKEN['token']}"}


def test_health_and_careers():
    assert client.get("/api/health").json()["status"] == "ok"
    careers = client.get("/api/careers").json()
    assert len(careers) >= 60
    detail = client.get("/api/careers/AI Engineer").json()
    assert detail["title"] == "AI Engineer"


def test_register_login_me():
    r = client.post("/api/auth/register", json={
        "email": "student@example.com", "password": "secret123", "full_name": "Test Student"})
    assert r.status_code == 200, r.text
    TOKEN["token"] = r.json()["token"]
    r = client.post("/api/auth/login", json={"email": "student@example.com", "password": "secret123"})
    assert r.status_code == 200
    TOKEN["token"] = r.json()["token"]
    assert client.get("/api/auth/me", headers=auth()).json()["email"] == "student@example.com"
    bad = client.post("/api/auth/login", json={"email": "student@example.com", "password": "wrong"})
    assert bad.status_code == 401


def test_protected_401_and_admin_forbidden():
    assert client.get("/api/profile").status_code == 401
    assert client.get("/api/admin/users", headers=auth()).status_code == 403


def test_profile_assessment_recommendations():
    profile = {
        "age_range": "18-24", "country": "Pakistan", "education_level": "University",
        "degree": "BS Robotics and AI",
        "subjects": ["Mathematics", "Computer Science", "Physics"],
        "favourite_subjects": ["Computer Science"],
        "technical_skills": ["Python", "Machine Learning"],
        "soft_skills": ["Problem Solving"],
        "interests": ["Artificial Intelligence", "Robotics", "Programming"],
        "work_environment": "Hybrid",
        "career_goals": ["Build AI products"],
        "learning_style": "Projects", "academic_performance": "CGPA 3.64",
    }
    assert client.put("/api/profile", json=profile, headers=auth()).status_code == 200
    answers = {t: 5 for t in ["problem_solving", "creativity", "communication", "mathematics",
                              "programming", "analytical_thinking", "leadership", "research",
                              "design", "teamwork"]}
    r = client.post("/api/assessment", json={"answers": answers}, headers=auth())
    assert r.status_code == 200, r.text

    r = client.post("/api/recommendations", headers=auth())
    assert r.status_code == 200, r.text
    recs = r.json()["recommendations"]
    assert len(recs) == 5
    scores = [x["match_score"] for x in recs]
    assert scores == sorted(scores, reverse=True)
    assert recs[0]["career_title"] in ("AI Engineer", "Robotics Engineer")
    assert "cosine_similarity" in recs[0]["why"]
    assert client.get("/api/recommendations/latest", headers=auth()).status_code == 200


def test_skill_gap_roadmap_chat_dashboard():
    gap = client.get("/api/skill-gap/AI Engineer", headers=auth()).json()
    assert "Python" in gap["possessed"]
    assert gap["missing"]

    r = client.post("/api/roadmap", json={"career_title": "AI Engineer", "months": 3}, headers=auth())
    assert r.status_code == 200, r.text
    assert len(r.json()["tasks"]) == 12
    assert all(isinstance(task["resource"], str) for task in r.json()["tasks"])
    assert all(task["resource"].startswith("http") for task in r.json()["tasks"])
    r = client.patch("/api/roadmap/task", json={"index": 0, "done": True}, headers=auth())
    assert r.json()["progress_percent"] > 0
    assert r.json()["career_title"] == "AI Engineer"
    assert client.get("/api/roadmap/latest", headers=auth()).status_code == 200

    r = client.post("/api/chat", json={"message": "What skills do I need for AI Engineer?"}, headers=auth())
    assert r.status_code == 200, r.text
    assert r.json()["mode"] == "demo"
    assert "AI Engineer" in r.json()["reply"]
    assert "Python" in r.json()["reply"]

    r = client.post("/api/chat", json={"message": "AI Engineer vs Data Scientist"}, headers=auth())
    assert r.status_code == 200, r.text
    assert "AI Engineer" in r.json()["reply"]
    assert "Data Scientist" in r.json()["reply"]

    dash = client.get("/api/dashboard", headers=auth()).json()
    assert dash["profile_completion_percent"] == 100
    assert dash["recommended_careers"]
