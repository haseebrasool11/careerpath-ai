import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, GraduationCap, Sparkles } from 'lucide-react';
import { api } from '../api';
import { Button, Card, ErrorBox, Spinner, Tag } from '../components/ui';
import type { Page, Recommendation } from '../types';

export default function Recommendations({
  navigate, openCareer,
}: {
  navigate: (p: Page) => void;
  openCareer: (title: string, dest: Page) => void;
}) {
  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.recommendations()
      .then((r) => setRecs(r.recommendations))
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load recommendations.'));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Your Career Recommendations</h1>
        <ErrorBox message={error} />
        <div className="mt-6 flex gap-3">
          <Button onClick={() => navigate('onboarding')}>Complete Your Profile</Button>
          <Button variant="secondary" onClick={() => navigate('assessment')}>Take Assessment</Button>
        </div>
      </div>
    );
  }
  if (!recs) return <Spinner label="Analyzing your profile and generating recommendations…" />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-3 text-3xl font-bold text-slate-900">
        <Sparkles className="h-8 w-8 text-accent-600" /> Your Top Career Matches
      </h1>
      <p className="mt-2 max-w-3xl text-slate-600">
        Match scores combine your interests (30%), skills (30%), subjects (20%), work
        preferences (10%) and goals (10%). A score shows how well a career fits your
        profile — it is not a guaranteed probability of success.
      </p>

      <div className="mt-8 space-y-6">
        {recs.map((r, idx) => {
          const chart = [
            { name: 'Interests', value: Math.round(r.why.interests) },
            { name: 'Skills', value: Math.round(r.why.skills) },
            { name: 'Subjects', value: Math.round(r.why.subjects) },
            { name: 'Work pref.', value: Math.round(r.why.work_preference) },
            { name: 'Goals', value: Math.round(r.why.goals) },
          ];
          return (
            <Card key={r.career_title}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-accent-600">#{idx + 1} match</p>
                  <h2 className="text-2xl font-bold text-slate-900">{r.career_title}</h2>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">{r.description}</p>
                </div>
                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <span className="text-2xl font-extrabold">{Math.round(r.match_score)}%</span>
                  <span className="text-[11px] font-medium">match</span>
                </div>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">Why this career was recommended</h3>
                  <div className="mt-2 h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chart} layout="vertical" margin={{ left: 8, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                        <YAxis type="category" dataKey="name" width={76} tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(v: number) => [`${v}%`, 'Fit']} />
                        <Bar dataKey="value" fill="#3b66f6" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                    <GraduationCap className="h-4 w-4 text-brand-600" /> {r.education}
                  </p>
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Skills you already have</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.existing_skills.length ? r.existing_skills.map((s) => <Tag key={s} tone="green">{s}</Tag>)
                        : <span className="text-sm text-slate-500">None matched yet — a great place to start learning.</span>}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Skills to build</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.missing_skills.length ? r.missing_skills.map((s) => <Tag key={s} tone="red">{s}</Tag>)
                        : <span className="text-sm text-slate-500">You already cover the core skills.</span>}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Recommended learning path</h3>
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
                      {r.learning_path.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </div>
                  {r.alternatives.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">Related careers</h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {r.alternatives.map((a) => (
                          <button key={a} onClick={() => openCareer(a, 'career')}>
                            <Tag tone="purple">{a}</Tag>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                <Button onClick={() => openCareer(r.career_title, 'career')}>
                  View Career Details <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="secondary" onClick={() => openCareer(r.career_title, 'skillgap')}>Skill Gap</Button>
                <Button variant="secondary" onClick={() => openCareer(r.career_title, 'roadmap')}>Learning Roadmap</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
