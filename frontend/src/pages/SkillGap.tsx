import { useEffect, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from '../api';
import { Button, Card, ErrorBox, Spinner, Tag } from '../components/ui';
import type { Page, SkillGap as SkillGapData } from '../types';

export default function SkillGap({
  title, navigate, openCareer,
}: {
  title: string;
  navigate: (p: Page) => void;
  openCareer: (title: string, dest: Page) => void;
}) {
  const [gap, setGap] = useState<SkillGapData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setGap(null); setError('');
    api.skillGap(title)
      .then(setGap)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load skill gap.'));
  }, [title]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Skill Gap — {title}</h1>
        <ErrorBox message={error} />
        <div className="mt-6"><Button onClick={() => navigate('onboarding')}>Update Your Skills</Button></div>
      </div>
    );
  }
  if (!gap) return <Spinner label="Comparing your skills…" />;

  const chart = [
    { name: 'Already have', value: gap.possessed.length, color: '#10b981' },
    { name: 'Improve', value: gap.improve.length, color: '#f59e0b' },
    { name: 'Missing', value: gap.missing.length, color: '#ef4444' },
  ].filter((d) => d.value > 0);
  const total = gap.possessed.length + gap.improve.length + gap.missing.length;

  const priorities = (gap.priorities || []).map((p) =>
    typeof p === 'string' ? { skill: p, priority: '' } : p,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Skill Gap Analyzer</h1>
      <p className="mt-2 text-slate-600">
        Your current skills compared with what a <strong>{title}</strong> needs.
        {total > 0 && ` You already cover ${gap.possessed.length} of ${total} tracked skills.`}
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-slate-900">Coverage overview</h2>
          {chart.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {chart.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No skill data available for this career yet.</p>
          )}
          <ul className="space-y-1.5 text-sm">
            {[
              { name: 'Already have', value: gap.possessed.length, color: 'bg-emerald-500' },
              { name: 'Needs improvement', value: gap.improve.length, color: 'bg-amber-500' },
              { name: 'Missing', value: gap.missing.length, color: 'bg-red-500' },
            ].map((row) => (
              <li key={row.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className={`h-3 w-3 rounded-full ${row.color}`} /> {row.name}
                </span>
                <strong className="text-slate-800">{row.value}</strong>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="font-semibold text-emerald-700">Skills you already have</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {gap.possessed.length ? gap.possessed.map((s) => <Tag key={s} tone="green">{s}</Tag>)
                : <span className="text-sm text-slate-500">None yet — every expert started somewhere.</span>}
            </div>
          </Card>
          <Card>
            <h2 className="font-semibold text-amber-700">Skills to improve</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {gap.improve.length ? gap.improve.map((s) => <Tag key={s} tone="slate">{s}</Tag>)
                : <span className="text-sm text-slate-500">Nothing flagged for improvement.</span>}
            </div>
          </Card>
          <Card>
            <h2 className="font-semibold text-red-700">Missing skills</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {gap.missing.length ? gap.missing.map((s) => <Tag key={s} tone="red">{s}</Tag>)
                : <span className="text-sm text-slate-500">No missing core skills. Excellent!</span>}
            </div>
          </Card>
        </div>
      </div>

      {priorities.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-semibold text-slate-900">Suggested learning priorities</h2>
          <ol className="mt-3 space-y-2">
            {priorities.map((p, i) => (
              <li key={`${p.skill}-${i}`} className="flex items-center justify-between gap-4 text-sm">
                <span className="text-slate-700">{i + 1}. {p.skill}</span>
                {p.priority && <Tag tone="purple">{p.priority}</Tag>}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-slate-500">
            Start with the highest-priority missing skill, practice it in a small project,
            then move to the next. Your roadmap turns this into weekly steps.
          </p>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => openCareer(title, 'roadmap')}>Build My Learning Roadmap</Button>
        <Button variant="secondary" onClick={() => navigate('recommendations')}>Back to Recommendations</Button>
      </div>
    </div>
  );
}
