import { useEffect, useState, type ReactNode } from 'react';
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

function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`tilt-card ${className}`}
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        event.currentTarget.style.setProperty('--rotate-x', `${y * -8}deg`);
        event.currentTarget.style.setProperty('--rotate-y', `${x * 8}deg`);
        event.currentTarget.style.setProperty('--glow-x', `${(x + 0.5) * 100}%`);
        event.currentTarget.style.setProperty('--glow-y', `${(y + 0.5) * 100}%`);
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.setProperty('--rotate-x', '0deg');
        event.currentTarget.style.setProperty('--rotate-y', '0deg');
      }}
    >
      {children}
    </div>
  );
}

export default function Landing({ navigate, loggedIn }: { navigate: (p: Page) => void; loggedIn: boolean }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('revealed');
      });
    }, { threshold: 0.12 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#f9faff]">
        <div className="hero-grid absolute inset-0 opacity-60" />
        <div className="absolute left-1/2 top-[-260px] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-indigo-200/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm">
              <Sparkles className="h-4 w-4" /> Smart guidance for every learner
            </span>
            <h1 className="mx-auto mt-7 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight text-[#1d1d35] sm:text-6xl lg:mx-0">
              Find the career
              <span className="block text-[#6560dd]">made for you.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-600 lg:mx-0">
              Turn your interests, subjects and skills into a clear career direction—
              with personal recommendations, practical roadmaps and expert-style AI guidance.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Button onClick={() => navigate(loggedIn ? 'dashboard' : 'register')}>
                Start Your Journey <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="secondary" onClick={() => navigate(loggedIn ? 'recommendations' : 'login')}>
                {loggedIn ? 'View My Matches' : 'Sign in'}
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-500 lg:justify-start">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Free for students</span>
              <span className="flex items-center gap-2"><Brain className="h-4 w-4 text-indigo-500" /> Explainable AI</span>
              <span className="flex items-center gap-2"><Map className="h-4 w-4 text-violet-500" /> Personal roadmap</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -left-8 top-16 h-24 w-24 rounded-full bg-violet-200/70 blur-2xl animate-pulse-soft" />
            <div className="absolute -right-8 bottom-10 h-28 w-28 rounded-full bg-blue-200/80 blur-2xl animate-pulse-soft" />
            <div className="relative rounded-[28px] border border-white/80 bg-white/90 p-3 shadow-[0_30px_80px_rgba(66,56,140,0.16)] backdrop-blur animate-float">
              <div className="rounded-[22px] bg-[#f7f8fd] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Your journey</p>
                    <p className="mt-1 font-display text-xl font-extrabold text-slate-900">Your career journey</p>
                  </div>
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-400 p-[2px]">
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-sm font-bold text-indigo-600">ST</div>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-indigo-100 bg-white p-4">
                    <p className="text-xs text-slate-500">Profile progress</p>
                    <p className="mt-2 text-2xl font-extrabold text-slate-900">82%</p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full w-[82%] rounded-full bg-indigo-500" />
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#27264d] p-4 text-white">
                    <p className="text-xs text-indigo-200">Top match</p>
                    <p className="mt-2 text-lg font-bold">AI Engineer</p>
                    <p className="mt-1 text-xs text-slate-300">94% profile fit</p>
                  </div>
                </div>
                <div className="mt-3 rounded-2xl border border-slate-100 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900">Weekly roadmap</p>
                    <span className="text-xs font-bold text-indigo-600">Week 6</span>
                  </div>
                  {['Python fundamentals', 'Machine learning basics', 'First AI project'].map((task, index) => (
                    <div key={task} className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                      <div className={`flex h-5 w-5 items-center justify-center rounded-full border ${index < 2 ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 bg-white'}`}>
                        {index < 2 && <ShieldCheck className="h-3 w-3" />}
                      </div>
                      <span className={`text-sm ${index < 2 ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{task}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rolling career showcase */}
      <section className="overflow-hidden border-y border-slate-100 bg-white py-14" data-reveal>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-500">Explore possibilities</p>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">One profile. Many futures.</h2>
            </div>
            <p className="hidden max-w-md text-right text-sm leading-6 text-slate-500 md:block">
              Discover directions across technology, science, business, design and healthcare.
            </p>
          </div>
        </div>
        <div className="career-marquee mt-9">
          <div className="career-marquee-track">
            {[...categories, ...categories].map((career, index) => (
              <div key={`${career.name}-${index}`} className="career-marquee-card">
                <career.icon className="h-5 w-5 text-indigo-600" />
                <span>{career.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
          <div className="orbit-stage">
            {[
              { icon: Brain, label: 'AI Engineer', position: 'orbit-card-one' },
              { icon: Database, label: 'Data Scientist', position: 'orbit-card-two' },
              { icon: Code2, label: 'Software Engineer', position: 'orbit-card-three' },
              { icon: Palette, label: 'UX Designer', position: 'orbit-card-four' },
            ].map((item) => (
              <TiltCard key={item.label} className={`orbit-card ${item.position}`}>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-900">{item.label}</p>
                <p className="mt-1 text-xs text-slate-500">Career path ready</p>
              </TiltCard>
            ))}
            <div className="orbit-core">
              <Sparkles className="h-7 w-7" />
              <span>Career match</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:px-6" data-reveal>
        <h2 className="text-center text-3xl font-bold text-slate-900">How It Works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, index) => (
            <TiltCard key={s.title}>
              <Card className="h-full text-center" >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-600">
                  <s.icon className="h-6 w-6" />
                </div>
                <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-indigo-400">Step 0{index + 1}</p>
                <h3 className="mt-2 font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{s.text}</p>
              </Card>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white py-20" data-reveal>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Platform Features</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {features.map((f) => (
              <TiltCard key={f.title}>
                <Card className="flex h-full gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                    <f.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{f.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{f.text}</p>
                  </div>
                </Card>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="careers" className="mx-auto max-w-6xl px-4 py-20 sm:px-6" data-reveal>
        <h2 className="text-center text-3xl font-bold text-slate-900">Career Categories</h2>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <TiltCard key={c.name}>
              <Card className="flex h-full flex-col items-center gap-3 py-7 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50">
                  <c.icon className="h-6 w-6 text-indigo-600" />
                </div>
                <span className="text-sm font-semibold text-slate-700">{c.name}</span>
              </Card>
            </TiltCard>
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
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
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
