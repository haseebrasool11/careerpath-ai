# CareerPath AI — Intelligent Career Guidance Platform

An AI-powered web application that helps students discover suitable career paths based on their education, interests, skills, favourite subjects and goals. It provides explainable career recommendations, skill gap analysis, personalized learning roadmaps and an AI career counselor.

Built by **Haseeb Rasool** — BS Robotics and Artificial Intelligence, University of Lahore. This project grew out of research on youth unemployment, skill gaps and the lack of career guidance.

## Architecture

**Python is the primary language.** The complete backend and AI recommendation engine are Python.

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, REST APIs, Pydantic validation |
| AI / ML | Pandas, NumPy, Scikit-learn (cosine similarity), weighted explainable scoring |
| Database | SQLite (SQLAlchemy ORM), PostgreSQL-ready via `DATABASE_URL` |
| Auth | JWT, PBKDF2 password hashing, role-based admin routes |
| Frontend | React, TypeScript, Tailwind CSS, Recharts, Lucide icons |

## How recommendations work

Each student profile and each career is turned into a weighted feature vector with **NumPy**. **Scikit-learn** cosine similarity measures how closely the student matches each career, blended with an explainable weighted score:

- Interests match: 30%
- Skills match: 30%
- Academic subjects match: 20%
- Work preferences: 10%
- Career goals: 10%

`match = 0.80 × weighted_score + 20 × cosine_similarity`

**Pandas** handles the career dataset and ranking. Every recommendation explains why it was suggested, which skills the student already has, and which are missing. The match score is a guidance indicator, not a probability of success.

More than 60 careers are included across artificial intelligence, data, software, infrastructure, engineering, healthcare, education, finance, law, design, aviation, hospitality, media, social services and research.

## Features

- Landing page, registration/login, student onboarding
- Interactive career assessment (10 traits, with review step)
- Top-5 explainable career recommendations with charts
- Career detail pages, skill gap analyzer with visual chart
- Personalized 3 / 6 / 12-month learning roadmaps with progress tracking
- AI career counselor chat (demo mode without an API key; LLM mode with `LLM_API_KEY`)
- Student dashboard and role-protected admin dashboard

## Run locally

Backend (terminal 1):

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

API docs: http://127.0.0.1:8000/docs

Frontend (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Tests

```bash
cd backend
python -m pytest tests/ -q
```

## Configuration

Copy `backend/.env.example` to `.env`. Never commit secrets. Set a strong `SECRET_KEY` in production. The AI counselor uses demo mode unless `LLM_API_KEY` is configured on the server.

## Deployment

- Free frontend hosting: deploy `frontend/` as a Vite project on Vercel Hobby.
- Free API hosting: deploy `backend/` as a FastAPI project on Vercel Hobby.
- Free database: use a Neon PostgreSQL free project and set its connection string as
  `DATABASE_URL` on the backend deployment. Set `SECRET_KEY` and `CORS_ORIGINS`
  (`*` for the first deployment, or the exact frontend origin afterwards) there too.
- Set `VITE_API_URL` in the frontend project to the deployed backend origin, then
  redeploy the frontend. Never put database credentials or `LLM_API_KEY` in frontend
  variables.
- Free hosting plans have quotas and may sleep or throttle services; check each
  provider's current limits. No paid plan or payment card is required for this setup.
