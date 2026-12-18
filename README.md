# CareerPath AI

Hi, I am Haseeb Rasool. I am studying BS Robotics and Artificial Intelligence at University of Lahore.

I made this project because many students do not know which career is good for them. They choose a field without knowing their own interests and skills. In this app, a student fills his profile, gives a small assessment, and then the app suggests careers that match him. It also shows which skills he already has, which skills are missing, and a learning roadmap for 3, 6 or 12 months.

## How it is built

Python is the main language of this project. The full backend and the recommendation logic are in Python. Frontend is only for the screens.

| Part | Technology |
|---|---|
| Backend | Python, FastAPI, Pydantic |
| Recommendation | NumPy, Pandas, Scikit-learn (cosine similarity) |
| Database | SQLite (SQLAlchemy). PostgreSQL can be used with `DATABASE_URL` |
| Login | JWT token, password hashing with PBKDF2 |
| Frontend | React, TypeScript, Tailwind CSS, Recharts |

## How recommendations work

First I made a simple weighted score, so a student can understand why a career is suggested:

- Interests match: 30%
- Skills match: 30%
- Subjects match: 20%
- Work preference: 10%
- Career goals: 10%

Then I also used cosine similarity from scikit-learn. Student profile and career both become vectors with NumPy, and similarity tells how close they are. Final score is:

`match = 0.80 × weighted_score + 20 × cosine_similarity`

Pandas is used for ranking the careers and picking the top 5. Every recommendation also gives reasons, like which skills you already have and which are missing.

One thing to remember: this score is only for guidance. It is not a guarantee of success.

Right now there are 70 careers in the app. Some examples are AI Engineer, Machine Learning Engineer, Data Scientist, Software Engineer, Robotics Engineer, Cybersecurity Analyst, Doctor, Lawyer and Teacher.

## Features

- Register / login and student profile (onboarding)
- Career assessment with 10 questions
- Top 5 career recommendations with charts and reasons
- Career detail page and skill gap checker
- 3 / 6 / 12 month learning roadmap with progress tracking
- AI career counselor chat (demo mode without API key, real LLM mode with `LLM_API_KEY`)
- Student dashboard and admin dashboard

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

Copy `backend/.env.example` to `.env` and put your own values. Never commit secrets. Set a strong `SECRET_KEY` in production. The AI counselor runs in demo mode if `LLM_API_KEY` is not set.

## Deployment

- Frontend: Vercel (`npm run build`)
- Backend: Render (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`)
- Database: SQLite for local, PostgreSQL in production with `DATABASE_URL`
