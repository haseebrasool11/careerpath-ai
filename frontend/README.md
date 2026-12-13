# CareerPath AI — Frontend

React + TypeScript + Vite + Tailwind CSS frontend for CareerPath AI, an AI-powered
career guidance platform for students.

## Features

- Landing page (hero, How It Works, features, career categories, sample testimonials, FAQ)
- Register / login / forgot-password interface (JWT stored in localStorage)
- Student onboarding with chip multi-selects for subjects, skills, interests and goals
- 10-question career assessment with review step
- Top-5 career recommendations with Recharts "why" breakdown
- Career detail pages, skill gap analyzer (chart), 3/6/12-month roadmaps with
  task checkboxes persisted through the API
- AI career counselor chat (shows a Demo mode badge when the backend runs in demo mode)
- Student dashboard and admin dashboard (admin role only)

## Run locally

```bash
cd frontend
npm install
cp .env.example .env   # adjust VITE_API_URL if the backend runs elsewhere
npm run dev            # http://localhost:5173
```

The backend (FastAPI) must be running separately. By default the frontend calls
`http://127.0.0.1:8000`. Set `VITE_API_URL` in `.env` to change it.

## Build

```bash
npm run build          # type-checks and outputs dist/
npm run preview        # preview the production build
```

## Deployment (Vercel)

1. Import the repository in Vercel and set the root directory to `frontend`.
2. Framework preset: Vite. Build command: `npm run build`. Output: `dist`.
3. Add environment variable `VITE_API_URL` pointing at the deployed backend URL.

## Notes

- If the backend is unreachable, pages show a clear error message instead of fake data.
- Match scores show profile fit, not a guaranteed probability of success.
- Testimonials on the landing page are clearly labelled sample content.
