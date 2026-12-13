import { useEffect, useState } from 'react';
import { api } from '../api';
import { Button, Card, ErrorBox, Spinner, Tag } from '../components/ui';
import type { Career, Page } from '../types';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Bullets({ items }: { items?: string[] }) {
  if (!items?.length) return <p className="text-sm text-slate-500">Not specified.</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600">
      {items.map((i) => <li key={i}>{i}</li>)}
    </ul>
  );
}

function Tags({ items, tone }: { items?: string[]; tone: 'blue' | 'purple' }) {
  if (!items?.length) return <p className="text-sm text-slate-500">Not specified.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => <Tag key={i} tone={tone}>{i}</Tag>)}
    </div>
  );
}

export default function CareerDetail({
  title, navigate, openCareer,
}: {
  title: string;
  navigate: (p: Page) => void;
  openCareer: (title: string, dest: Page) => void;
}) {
  const [career, setCareer] = useState<Career | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setCareer(null); setError('');
    api.career(title)
      .then(setCareer)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load career.'));
  }, [title]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorBox message={error} />
        <div className="mt-6"><Button onClick={() => navigate('recommendations')}>Back to Recommendations</Button></div>
      </div>
    );
  }
  if (!career) return <Spinner label={`Loading ${title}…`} />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <button className="text-sm font-medium text-brand-600 hover:underline" onClick={() => navigate('recommendations')}>
        ← Back to recommendations
      </button>
      <h1 className="mt-3 text-3xl font-bold text-slate-900">{career.title}</h1>
      {career.category && <div className="mt-2"><Tag tone="purple">{career.category}</Tag></div>}
      <p className="mt-4 leading-relaxed text-slate-600">{career.overview || career.description}</p>

      <Card className="mt-8 space-y-7">
        <Section title="Daily responsibilities"><Bullets items={career.responsibilities} /></Section>
        <div className="grid gap-7 sm:grid-cols-2">
          <Section title="Required technical skills"><Tags items={career.technical_skills} tone="blue" /></Section>
          <Section title="Required soft skills"><Tags items={career.soft_skills} tone="purple" /></Section>
        </div>
        <Section title="Educational requirements">
          <p className="text-sm leading-relaxed text-slate-600">{career.education || 'Not specified.'}</p>
        </Section>
        <div className="grid gap-7 md:grid-cols-3">
          <Section title="Beginner entry path"><Bullets items={career.beginner_path} /></Section>
          <Section title="Intermediate skills"><Bullets items={career.intermediate_skills} /></Section>
          <Section title="Advanced skills"><Bullets items={career.advanced_skills} /></Section>
        </div>
        <Section title="Relevant projects"><Bullets items={career.projects} /></Section>
        {career.alternatives && career.alternatives.length > 0 && (
          <Section title="Career alternatives">
            <div className="flex flex-wrap gap-1.5">
              {career.alternatives.map((a) => (
                <button key={a} onClick={() => openCareer(a, 'career')}><Tag tone="purple">{a}</Tag></button>
              ))}
            </div>
          </Section>
        )}
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => openCareer(career.title, 'skillgap')}>Analyze My Skill Gap</Button>
        <Button variant="secondary" onClick={() => openCareer(career.title, 'roadmap')}>Generate Learning Roadmap</Button>
      </div>
    </div>
  );
}
