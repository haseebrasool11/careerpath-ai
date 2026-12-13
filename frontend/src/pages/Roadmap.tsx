import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ExternalLink } from 'lucide-react';
import { api } from '../api';
import { Button, Card, ErrorBox, ProgressBar, Spinner } from '../components/ui';
import type { Roadmap as RoadmapData } from '../types';

export default function Roadmap({ initialCareer }: { initialCareer: string }) {
  const [career, setCareer] = useState(initialCareer);
  const [careers, setCareers] = useState<string[]>([]);
  const [months, setMonths] = useState(6);
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const normalizeRoadmap = (roadmap: RoadmapData): RoadmapData => ({
    ...roadmap,
    tasks: (roadmap.tasks || []).map((task) => ({
      ...task,
      resource:
        typeof task.resource === 'string'
          ? task.resource
          : typeof (task.resource as unknown) === 'object' && task.resource !== null
            ? String(((task.resource as unknown) as { url?: string }).url || '')
            : '',
    })),
  });

  useEffect(() => {
    const load = async () => {
      await api.careers()
        .then((list) => setCareers(list.map((c) => c.title)))
        .catch(() => setCareers([]));

      let hasRoadmap = false;
      await api.latestRoadmap()
        .then((r) => {
          if (r?.tasks?.length) {
            hasRoadmap = true;
            setRoadmap(normalizeRoadmap(r));
            setCareer(r.career_title);
            setMonths(r.duration_months);
          }
        })
        .catch(() => { /* no roadmap yet is fine */ });

      if (!initialCareer && !hasRoadmap) {
        await api.latestRecommendations()
          .then((r) => setCareer(r.recommendations[0]?.career_title || ''))
          .catch(() => { /* recommendations are optional */ });
      }
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => { if (initialCareer) setCareer(initialCareer); }, [initialCareer]);

  const generate = async () => {
    if (!career) { setError('Please choose a career first.'); return; }
    setGenerating(true); setError('');
    try {
      setRoadmap(normalizeRoadmap(await api.createRoadmap(career, months)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const toggle = async (index: number, done: boolean) => {
    if (!roadmap) return;
    const prev = roadmap;
    setRoadmap({ ...roadmap, tasks: roadmap.tasks.map((t, i) => (i === index ? { ...t, done } : t)) });
    try {
      const updated = await api.patchTask(index, done);
      if (updated?.tasks) setRoadmap(normalizeRoadmap(updated));
    } catch (e) {
      setRoadmap(prev);
      setError(e instanceof Error ? e.message : 'Could not save progress.');
    }
  };

  if (loading) return <Spinner label="Loading your roadmap…" />;

  const doneCount = roadmap?.tasks.filter((t) => t.done).length ?? 0;
  const progress = roadmap?.tasks.length ? Math.round((doneCount / roadmap.tasks.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Personalized Learning Roadmap</h1>
      <p className="mt-2 text-slate-600">Weekly objectives, exercises, projects and free resources — check tasks off as you complete them.</p>

      <Card className="mt-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Target career</span>
            {careers.length ? (
              <select
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500"
                value={career}
                onChange={(e) => setCareer(e.target.value)}
              >
                <option value="">Select a career…</option>
                {careers.map((c) => <option key={c}>{c}</option>)}
              </select>
            ) : (
              <input
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500"
                value={career}
                onChange={(e) => setCareer(e.target.value)}
                placeholder="e.g. AI Engineer"
              />
            )}
          </label>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Duration</span>
            <div className="flex gap-2">
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    months === m ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-50'
                  }`}
                >
                  {m} months
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-5">
          <Button disabled={generating} onClick={generate}>
            {generating ? 'Generating…' : roadmap ? 'Generate New Roadmap' : 'Generate Roadmap'}
          </Button>
        </div>
      </Card>

      {error && <div className="mt-6"><ErrorBox message={error} /></div>}

      {roadmap && (
        <>
          <Card className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">
                {roadmap.career_title} — {roadmap.duration_months}-month plan
              </h2>
              <span className="text-sm font-medium text-slate-600">
                {doneCount} / {roadmap.tasks.length} tasks · {progress}%
              </span>
            </div>
            <div className="mt-3"><ProgressBar value={progress} /></div>
            {progress === 100 && (
              <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                Roadmap complete — excellent work! Consider generating the next level plan.
              </p>
            )}
          </Card>

          <div className="mt-6 space-y-4">
            {roadmap.tasks.map((task, i) => (
              <Card key={`${task.week}-${i}`} className={task.done ? 'opacity-75' : ''}>
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => toggle(i, !task.done)}
                    className="mt-0.5 shrink-0 text-brand-600"
                    aria-label={task.done ? 'Mark as not done' : 'Mark as done'}
                  >
                    {task.done ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <Circle className="h-6 w-6 text-slate-300" />}
                  </button>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Week {task.week}</p>
                    <h3 className={`font-semibold text-slate-900 ${task.done ? 'line-through' : ''}`}>{task.title}</h3>
                    <dl className="mt-2 space-y-1 text-sm text-slate-600">
                      {task.topic && <div><dt className="inline font-medium text-slate-800">Topic: </dt><dd className="inline">{task.topic}</dd></div>}
                      {task.exercise && <div><dt className="inline font-medium text-slate-800">Exercise: </dt><dd className="inline">{task.exercise}</dd></div>}
                      {task.project && <div><dt className="inline font-medium text-slate-800">Project: </dt><dd className="inline">{task.project}</dd></div>}
                      {task.resource && (
                        <div>
                          <dt className="inline font-medium text-slate-800">Resource: </dt>
                          <dd className="inline">
                            {task.resource.startsWith('http') ? (
                              <a href={task.resource} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 hover:underline">
                                {task.resource} <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : task.resource}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {!roadmap && !error && (
        <p className="mt-8 text-center text-slate-500">
          No roadmap yet. Choose a career and duration above to generate your plan.
        </p>
      )}
    </div>
  );
}
