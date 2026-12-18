# ye file career match score nikalti hai
# simple weighted formula rakha hai taake student ko samajh aaye ke score kyun mila:
# interests 30%, skills 30%, subjects 20%, work preference 10%, goals 10%
# phir cosine similarity (sklearn) ke sath blend kar diya hai:
# match = 0.80 * weighted_score + 20 * cosine_similarity
# note: ye score sirf guidance ke liye hai, success ki guarantee nahi hai

import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity

WEIGHTS = {"interests": 0.30, "skills": 0.30, "subjects": 0.20,
           "work_preference": 0.10, "goals": 0.10}

# assessment ke konsay traits kis career category ko support karte hain
TRAIT_CATEGORY_MAP = {
    "Artificial Intelligence": ["problem_solving", "mathematics", "programming", "analytical_thinking", "research"],
    "Data": ["mathematics", "analytical_thinking", "research", "problem_solving"],
    "Software Development": ["problem_solving", "programming", "teamwork"],
    "Security": ["analytical_thinking", "problem_solving"],
    "Infrastructure": ["problem_solving", "analytical_thinking"],
    "Robotics": ["problem_solving", "mathematics", "programming", "creativity"],
    "Design": ["creativity", "design", "communication"],
    "Business": ["communication", "leadership", "analytical_thinking", "teamwork"],
    "Research": ["research", "mathematics", "analytical_thinking"],
}

ASSESSMENT_TRAITS = ["problem_solving", "creativity", "communication", "mathematics",
                     "programming", "analytical_thinking", "leadership", "research",
                     "design", "teamwork"]


def _norm(values):
    return {str(v).strip().lower() for v in (values or []) if str(v).strip()}


def _ratio(student_values, career_values):
    career_set = _norm(career_values)
    if not career_set:
        return 0.0
    return len(_norm(student_values) & career_set) / len(career_set)


def _tag_weights(profile: dict, career: dict):
    # student aur career dono ke tags ko weight diya hai
    # interests aur skills ka weight zyada hai, goals ka kam
    student = {}
    for tag in profile.get("interests") or []:
        student[tag.strip().lower()] = student.get(tag.strip().lower(), 0) + 3.0
    for tag in profile.get("technical_skills") or []:
        student[tag.strip().lower()] = student.get(tag.strip().lower(), 0) + 3.0
    for tag in list(profile.get("subjects") or []) + list(profile.get("favourite_subjects") or []):
        student[tag.strip().lower()] = student.get(tag.strip().lower(), 0) + 2.0
    for tag in profile.get("career_goals") or []:
        student[tag.strip().lower()] = student.get(tag.strip().lower(), 0) + 1.0
    if profile.get("work_environment"):
        student[profile["work_environment"].strip().lower()] = 1.0

    job = {}
    for tag in career["interests"]:
        job[tag.lower()] = job.get(tag.lower(), 0) + 3.0
    for tag in career["technical_skills"]:
        job[tag.lower()] = job.get(tag.lower(), 0) + 3.0
    for tag in career["subjects"]:
        job[tag.lower()] = job.get(tag.lower(), 0) + 2.0
    for tag in career["goals"]:
        job[tag.lower()] = job.get(tag.lower(), 0) + 1.0
    for tag in career["work_environments"]:
        job[tag.lower()] = job.get(tag.lower(), 0) + 1.0
    return student, job


def cosine_match(profile: dict, career: dict) -> float:
    # numpy se vectors bana kar cosine similarity nikali hai (0 se 1 tak)
    student, job = _tag_weights(profile, career)
    vocabulary = sorted(set(student) | set(job))
    if not vocabulary:
        return 0.0
    student_vec = np.array([[student.get(tag, 0.0) for tag in vocabulary]], dtype=float)
    career_vec = np.array([[job.get(tag, 0.0) for tag in vocabulary]], dtype=float)
    if not student_vec.any() or not career_vec.any():
        return 0.0
    return float(cosine_similarity(student_vec, career_vec)[0][0])


def score_career(profile: dict, career: dict, assessment_scores: dict | None = None) -> dict:
    interests = _ratio(profile.get("interests"), career["interests"])
    boost = 0.0
    if assessment_scores:
        traits = TRAIT_CATEGORY_MAP.get(career["category"], [])
        vals = [assessment_scores[t] for t in traits if t in assessment_scores]
        if vals:
            # trait average 3 se upar ho to thora boost milta hai, max +0.15
            boost = max(0.0, (sum(vals) / len(vals) - 3) / 2) * 0.15
    interests = min(1.0, interests + boost)

    student_skills = _norm(profile.get("technical_skills"))
    required = career["technical_skills"]
    existing = [s for s in required if s.lower() in student_skills]
    missing = [s for s in required if s.lower() not in student_skills]
    skills = len(existing) / len(required) if required else 0.0

    subjects = _ratio(list(profile.get("subjects") or []) + list(profile.get("favourite_subjects") or []),
                      career["subjects"])
    work = 1.0 if (profile.get("work_environment") or "").strip().lower() in _norm(career["work_environments"]) else 0.0
    goals = _ratio(profile.get("career_goals"), career["goals"])

    factors = {"interests": interests, "skills": skills, "subjects": subjects,
               "work_preference": work, "goals": goals}
    weighted_score = 100 * sum(WEIGHTS[k] * v for k, v in factors.items())
    similarity = cosine_match(profile, career)
    # final score: 80% weighted score + 20% cosine similarity
    score = round(0.80 * weighted_score + 20 * similarity, 1)

    reasons = []
    if factors["interests"] >= 0.5:
        reasons.append("Your interests strongly match this field")
    elif factors["interests"] > 0:
        reasons.append("Some of your interests match this field")
    if existing:
        reasons.append(f"You already have {len(existing)} of {len(required)} core skills: {', '.join(existing)}")
    if factors["subjects"] >= 0.5:
        reasons.append("Your academic subjects align well with this career")
    if work:
        reasons.append("Your preferred work environment fits this career")
    if factors["goals"] > 0:
        reasons.append("This career supports your stated goals")
    if not reasons:
        reasons.append("A possible direction to explore based on your profile")

    return {
        "career_title": career["title"],
        "category": career["category"],
        "description": career["description"],
        "match_score": score,
        "why": {**{k: round(v, 3) for k, v in factors.items()}, "factors": {k: round(v, 3) for k, v in factors.items()},
                "weights": WEIGHTS, "cosine_similarity": round(similarity, 3),
                "weighted_score": round(weighted_score, 1),
                "formula": "match = 0.80 * weighted_score + 20 * cosine_similarity",
                "reasons": reasons,
                "note": "Match score is a guidance indicator, not a probability of success."},
        "existing_skills": existing,
        "missing_skills": missing,
        "education": career["education"],
        "learning_path": career["entry_path"] + career["intermediate_path"],
        "alternatives": career["alternatives"],
    }


def recommend(profile: dict, careers: list, assessment_scores: dict | None = None, top_n: int = 5) -> list:
    # sab careers ko score karke pandas se top wale sort kar liye hain
    dataset = pd.DataFrame(careers)
    scored = [score_career(profile, career, assessment_scores)
              for career in dataset.to_dict("records")]
    frame = pd.DataFrame(scored)
    if frame.empty:
        return []
    frame = frame.sort_values("match_score", ascending=False).head(top_n)
    return frame.to_dict("records")


def skill_gap(profile: dict, career: dict) -> dict:
    student = _norm(profile.get("technical_skills")) | _norm(profile.get("soft_skills"))
    possessed, improve, missing = [], [], []
    for skill in career["technical_skills"]:
        (possessed if skill.lower() in student else missing).append(skill)
    for skill in career["soft_skills"]:
        (possessed if skill.lower() in student else improve).append(skill)
    priority = [{"skill": s, "priority": "high" if i < 2 else "medium",
                 "recommendation": f"Learn {s} through a free course and a small project"}
                for i, s in enumerate(missing)]
    total = len(career["technical_skills"]) + len(career["soft_skills"])
    return {"career_title": career["title"], "possessed": possessed,
            "improve": improve, "missing": missing, "priority": priority,
            "readiness_percent": round(100 * len(possessed) / total, 1) if total else 0}
