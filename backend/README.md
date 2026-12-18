# CareerPath AI - Backend

This is the backend of my CareerPath AI project. It is made in Python with FastAPI. Login, database and career recommendation, everything is in Python. There is no Node.js backend.

## Which library is used where

- **FastAPI + Pydantic** - API routes and checking the request data (`app/main.py`)
- **SQLAlchemy + SQLite** - database tables (`app/models.py`). For production, set `DATABASE_URL` to a PostgreSQL URL.
- **NumPy** - makes vectors from student and career tags (`app/recommender.py`)
- **Scikit-learn** - cosine similarity between those vectors. Final score formula is `match = 0.80 * weighted_score + 20 * cosine_similarity`. Weighted score is interests 30%, skills 30%, subjects 20%, work preference 10%, goals 10%. Assessment answers can give a small boost (max +0.15) to interests.
- **Pandas** - ranking the careers and selecting top matches (`app/recommender.py`)
- **PyJWT** - login token. Passwords are hashed with PBKDF2, plain password is never saved.
- **httpx** - calls the LLM API for the AI counselor, if a key is given.

## Run

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env   # then export the values, or set them in your shell
uvicorn app.main:app --reload --port 8000
```

API docs: http://127.0.0.1:8000/docs - health check: `GET /api/health`.

When the server starts, tables are created and careers + free resources are added in the database automatically. If you set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before first run, an admin user is also created.

If `LLM_API_KEY` is not set, `/api/chat` runs in demo mode. In demo mode answers come from simple rules and the career data, and the response clearly says it is demo mode.

## Main endpoints

- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Profile: `GET/PUT /api/profile`
- Assessment: `POST /api/assessment` (10 traits, answers 1-5)
- Careers: `GET /api/careers`, `GET /api/careers/{title}`
- Recommendations: `POST /api/recommendations`, `GET /api/recommendations/latest`
- Skill gap: `GET /api/skill-gap/{career_title}`
- Roadmap: `POST /api/roadmap` (3/6/12 months), `GET /api/roadmap/latest`, `PATCH /api/roadmap/task`
- Counselor: `POST /api/chat` (max 20 messages per minute per user)
- Dashboard: `GET /api/dashboard`
- Admin (role=admin): `GET /api/admin/users|careers|resources|activity`, `POST /api/admin/resources`

## Tests

```bash
python -m pytest tests/ -q
```

Tests check register/login, profile, assessment, top 5 recommendations, skill gap, roadmap, chat demo mode, dashboard, and that protected routes give 401 and admin routes give 403 to students.

## Limitations

- Counselor is rule-based in demo mode, real AI answers need `LLM_API_KEY`.
- Rate limiting is in memory, so it works for one server instance only.
- I did not add salary or job market numbers, because they change from place to place.
- Forgot password email is not made yet.
