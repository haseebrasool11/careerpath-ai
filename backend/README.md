# CareerPath AI — Backend (Python / FastAPI)

Python is the primary language of CareerPath AI. The backend, authentication,
database layer and AI recommendation engine are all Python. There is no
Node.js backend.

## Where each library is used

- **FastAPI + Pydantic** — REST API and request validation (`app/main.py`).
- **SQLAlchemy + SQLite** — database models (`app/models.py`); set
  `DATABASE_URL` to a PostgreSQL URL in production.
- **NumPy** — weighted feature vectors for student/career tag matching
  (`app/recommender.py: cosine_match`).
- **Scikit-learn** — `cosine_similarity` from `sklearn.metrics.pairwise`,
  blended into the explainable score:
  `match = 0.80 * weighted_score + 20 * cosine_similarity`, where the
  weighted score is interests 30%, skills 30%, subjects 20%, work
  preference 10%, goals 10% (assessment traits can boost interests by up
  to +0.15). The score is a guidance indicator, not a success probability.
- **Pandas** — career dataset handling and ranking of recommendations
  (`app/recommender.py: recommend`).
- **PyJWT** — JWT authentication (HS256). Passwords are hashed with
  PBKDF2-HMAC-SHA256 (Python stdlib).
- **httpx** — optional OpenAI-compatible LLM call for the AI counselor.

## Run

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env   # then export the values, or set them in your shell
uvicorn app.main:app --reload --port 8000
```

API docs: http://127.0.0.1:8000/docs — health check: `GET /api/health`.

Tables are created and more than 60 careers + free resources are seeded on
startup. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` before first run to create
an admin user. Without `LLM_API_KEY`, `/api/chat` runs in clearly-labelled
demo mode (rule-based counselor using the student's profile and top career).

## Main endpoints

- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Profile: `GET/PUT /api/profile`
- Assessment: `POST /api/assessment` (10 traits, answers 1–5)
- Careers: `GET /api/careers`, `GET /api/careers/{title}`
- Recommendations: `POST /api/recommendations`, `GET /api/recommendations/latest`
- Skill gap: `GET /api/skill-gap/{career_title}`
- Roadmap: `POST /api/roadmap` (3/6/12 months), `GET /api/roadmap/latest`,
  `PATCH /api/roadmap/task`
- Counselor: `POST /api/chat` (rate-limited, 20/min/user)
- Dashboard: `GET /api/dashboard`
- Admin (role=admin): `GET /api/admin/users|careers|resources|activity`,
  `POST /api/admin/resources`

## Tests

```bash
python -m pytest tests/ -q
```

Covers registration/login, profile, assessment, top-5 recommendations
(sorted, with cosine similarity in the explanation), skill gap, roadmap
generation + task toggle, chat demo mode, dashboard, 401 on protected
routes and 403 for students on admin routes.

## Limitations

- Demo counselor is rule-based unless `LLM_API_KEY` is configured.
- Rate limiting is in-memory (single instance); use Redis in production.
- No salary or job-market statistics are included, by design.
- Forgot-password email flow is not implemented in the backend yet.

## Free deployment option

Deploy this directory as a FastAPI project on Vercel Hobby. The `app/main.py`
FastAPI app and this directory's `requirements.txt` are detected by Vercel.
Set `DATABASE_URL` to a Neon PostgreSQL connection string, `SECRET_KEY` to a
random secret, and `CORS_ORIGINS` to the frontend origin. Free plans have
provider quotas and are not intended for high-traffic production workloads.
