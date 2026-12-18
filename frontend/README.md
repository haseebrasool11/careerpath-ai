# CareerPath AI - Frontend

This is the frontend of my CareerPath AI project. I made it with React, TypeScript, Vite and Tailwind CSS. Backend is separate, it is in Python (FastAPI).

## What is in it

- Landing page (hero, how it works, features, career categories, FAQ)
- Register / login pages (JWT token is saved in localStorage)
- Student onboarding form for subjects, skills, interests and goals
- 10 question career assessment with a review step
- Top 5 career recommendations with charts showing why a career matched
- Career detail page, skill gap page with chart, and 3/6/12 month roadmaps
- AI counselor chat page (shows Demo mode badge when backend is in demo mode)
- Student dashboard and admin dashboard

## Run locally

```bash
cd frontend
npm install
cp .env.example .env   # adjust VITE_API_URL if the backend runs elsewhere
npm run dev            # http://localhost:5173
```

Backend must be running separately. By default frontend calls `http://127.0.0.1:8000`. If your backend is on another address, change `VITE_API_URL` in `.env`.

## Build

```bash
npm run build          # type-checks and outputs dist/
npm run preview        # preview the production build
```

## Deployment (Vercel)

1. Import the repository in Vercel and set root directory to `frontend`.
2. Framework preset: Vite. Build command: `npm run build`. Output: `dist`.
3. Add environment variable `VITE_API_URL` with your deployed backend URL.

## Notes

- If backend is not running, pages show an error message. I did not put fake data.
- Match score only shows profile fit, it is not a guarantee of success.
- Testimonials on the landing page are sample content, they are labelled as sample.
