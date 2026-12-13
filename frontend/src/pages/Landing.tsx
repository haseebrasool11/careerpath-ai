import { useState } from 'react';
import {
  Compass, Sparkles, ClipboardList, BarChart3, Map, MessageCircle,
  ChevronDown, ArrowRight, Brain, Code2, ShieldCheck, Cloud, Bot,
  Palette, Briefcase, FlaskConical, Database,
} from 'lucide-react';
import { Button, Card } from '../components/ui';
import type { Page } from '../types';

const features = [
  { icon: Sparkles, title: 'AI Career Recommendations', text: 'Get your top five career matches with an explainable score based on your interests, skills, subjects and goals.' },
  { icon: BarChart3, title: 'Skill Gap Analysis', text: 'See exactly which skills you already have, which need improvement, and which are missing for your target career.' },
  { icon: Map, title: 'Personalized Roadmaps', text: '3, 6 or 12-month learning plans with weekly objectives, practical exercises, projects and free resources.' },
  { icon: MessageCircle, title: 'AI Career Counselor', text: 'Ask questions any time — compare careers, plan your first programming language, or prepare for an AI career.' },
];

const categories = [
  { icon: Brain, name: 'Artificial Intelligence' },
  { icon: Database, name: 'Data Science' },
  { icon: Code2, name: 'Software Development' },
  { icon: ShieldCheck, name: 'Cybersecurity' },
  { icon: Cloud, name: 'Cloud Computing' },
  { icon: Bot, name: 'Robotics' },
  { icon: Palette, name: 'Design' },
  { icon: Briefcase, name: 'Business & Product' },
  { icon: FlaskConical, name: 'Research' },
];

const steps = [
  { icon: ClipboardList, title: '1. Tell us about yourself', text: 'Complete a short onboarding: education, subjects, skills, interests and goals.' },
  { icon: Compass, title: '2. Take the assessment', text: 'Answer 10 questions about how you like to work and think.' },
  { icon: Sparkles, title: '3. Get your matches', text: 'Receive five explainable career recommendations with skill gaps and a learning roadmap.' },
];

const faqs = [
  { q: 'Is CareerPath AI free to use?', a: 'Yes. CareerPath AI is built for students and the core guidance features are free.' },
  { q: 'How is my match score calculated?', a: 'We use a transparent weighted model: interests 30%, skills 30%, academic subjects 20%, work preferences 10% and career goals 10%. The score shows fit, not a guaranteed probability of success.' },
  { q: 'Is the assessment a scientific personality test?', a: 'No. It is a guidance tool to understand your preferences. It is not scientifically definitive and should be used alongside advice from teachers and mentors.' },
  { q: 'Can I change my career goal later?', a: 'Yes. Update your profile any time and generate fresh recommendations and roadmaps.' },
];

export default function Landing({ navigate, loggedIn }: { navigate: (p: Page) => void; loggedIn: boolean }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  return (
    <div>
      {/* Hero */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-1.5 text-sm font-medium text-brand-700">
            <Sparkles className="h-4 w-4" /> AI-powered guidance for students
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Discover Your Future with AI
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            CareerPath AI analyzes your education, interests, skills and goals to recommend
            suitable career paths — with skill gap analysis, personalized learning roadmaps
            and an AI career counselor.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate(loggedIn ? 'dashboard' : 'register')}>
              Get Started <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="secondary" onClick={() => navigate(loggedIn ? 'recommendations' : 'login')}>
              {loggedIn ? 'View My Recommendations' : 'I already have an account'}
            </Button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-slate-900">How It Works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <Card key={s.title} className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <s.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{s.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Platform Features</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {features.map((f) => (
              <Card key={f.title} className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                  <f.icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{f.text}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-slate-900">Career Categories</h2>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Card key={c.name} className="flex flex-col items-center gap-3 py-6 text-center">
              <c.icon className="h-7 w-7 text-brand-600" />
              <span className="text-sm font-medium text-slate-700">{c.name}</span>
            </Card>
          ))}
        </div>
      </section>

      {/* Testimonials (sample) */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">What Students Say</h2>
          <p className="mt-2 text-center text-sm text-slate-500">Sample testimonials for illustration only.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { name: 'Sample Student A', role: 'University student (sample)', text: 'The skill gap chart showed me exactly what to learn next instead of guessing.' },
              { name: 'Sample Student B', role: 'College student (sample)', text: 'I was confused between data science and software engineering. The comparison made it clear.' },
              { name: 'Sample Student C', role: 'Fresh graduate (sample)', text: 'The 6-month roadmap turned a big goal into small weekly steps I could actually finish.' },
            ].map((t) => (
              <Card key={t.name}>
                <p className="text-sm leading-relaxed text-slate-600">“{t.text}”</p>
                <p className="mt-4 font-semibold text-slate-900">{t.name}</p>
                <p className="text-xs text-slate-500">{t.role}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-slate-900">Frequently Asked Questions</h2>
        <div className="mt-8 space-y-3">
          {faqs.map((f, i) => (
            <div key={f.q} className="rounded-2xl border border-slate-100 bg-white shadow-card">
              <button
                className="flex w-full items-center justify-between px-6 py-4 text-left font-medium text-slate-800"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                {f.q}
                <ChevronDown className={`h-5 w-5 text-slate-400 transition ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && <p className="px-6 pb-5 text-sm leading-relaxed text-slate-600">{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-slate-900 py-10 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 text-center sm:px-6">
          <div className="flex items-center gap-2 font-bold text-white">
            <Compass className="h-5 w-5 text-brand-300" /> CareerPath AI
          </div>
          <p className="max-w-md text-sm">
            Helping students discover suitable career paths with explainable AI guidance.
            Recommendations show fit, not guaranteed outcomes.
          </p>
          <p className="text-xs text-slate-500">© {new Date().getFullYear()} CareerPath AI. Built for students.</p>
        </div>
      </footer>
    </div>
  );
}
