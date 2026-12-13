import { useEffect, useState } from 'react';
import { ClipboardList, Map, MessageCircle, Sparkles, UserCog } from 'lucide-react';
import { api } from '../api';
import { Button, Card, ErrorBox, ProgressBar, Spinner, Tag } from '../components/ui';
import type { DashboardData, Page, User } from '../types';

export default function Dashboard({
  user, navigate, openCareer,
}: {
  user: User;
  navigate: (p: Page) => void;
  openCareer: (title: string, dest: Page) => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.dashboard()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load dashboard.'));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Welcome, {user.full_name}</h1>
        <ErrorBox message={error} />
      </div>
    );
  }
  if (!data) return <Spinner label="Loading your dashboard…" />;

  const topCareers = (data.top_careers || []).map((c) =>
    typeof c === 'string' ? { career_title: c, match_score: undefined as number | undefined } : c,
  );
  const activity = (data.recent_activity || []).map((a) =>
    typeof a === 'string' ? { action: a, created_at: undefined as string | undefined } : a,
  );
  const selectedGoal = topCareers[0]?.career_title;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Welcome, {user.full_name}</h1>
      <p className="mt-2 text-slate-600">Your career journey at a glance.</p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold text-slate-500">Profile completion</h2>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{Math.round(data.profile_completion)}%</p>
          <div className="mt-3"><ProgressBar value={data.profile_completion} /></div>
          {data.profile_completion < 100 && (
            <button className="mt-3 text-sm font-medium text-brand-600 hover:underline" onClick={() => navigate('onboarding')}>
              Complete your profile →
            </button>
          )}
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-500">Selected career goal</h2>
          <p className="mt-2 text-xl font-bold text-slate-900">{selectedGoal || 'Not selected yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {selectedGoal ? 'Your current top recommendation.' : 'Take the assessment to get recommendations.'}
          </p>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-500">Roadmap progress</h2>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{Math.round(data.roadmap_progress)}%</p>
          <div className="mt-3"><ProgressBar value={data.roadmap_progress} /></div>
          <button className="mt-3 text-sm font-medium text-brand-600 hover:underline" onClick={() => navigate('roadmap')}>
            View roadmap →
          </button>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Sparkles className="h-5 w-5 text-accent-600" /> Recommended careers
          </h2>
          {topCareers.length ? (
            <ul className="mt-4 space-y-3">
              {topCareers.map((c, i) => (
                <li key={c.career_title} className="flex items-center justify-between gap-3">
                  <button
                    className="text-left font-medium text-slate-800 hover:text-brand-700 hover:underline"
                    onClick={() => openCareer(c.career_title, 'career')}
                  >
                    {i + 1}. {c.career_title}
                  </button>
                  {c.match_score !== undefined && <Tag>{Math.round(c.match_score)}% match</Tag>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <p className="text-sm text-slate-500">No recommendations yet. Complete your profile and assessment first.</p>
              <div className="mt-4 flex gap-3">
                <Button onClick={() => navigate('onboarding')}>Complete Profile</Button>
                <Button variant="secondary" onClick={() => navigate('assessment')}>Take Assessment</Button>
              </div>
            </div>
          )}
          {topCareers.length > 0 && (
            <button className="mt-4 text-sm font-medium text-brand-600 hover:underline" onClick={() => navigate('recommendations')}>
              See full recommendations →
            </button>
          )}
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900">Recent activity</h2>
          {activity.length ? (
            <ul className="mt-4 space-y-3">
              {activity.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-slate-700">{a.action}</span>
                  {a.created_at && (
                    <span className="shrink-0 text-xs text-slate-400">
                      {new Date(a.created_at).toLocaleDateString()}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No activity yet. Your actions will appear here.</p>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: UserCog, label: 'Update Profile', page: 'onboarding' as Page },
          { icon: ClipboardList, label: 'Career Assessment', page: 'assessment' as Page },
          { icon: Map, label: 'Learning Roadmap', page: 'roadmap' as Page },
          { icon: MessageCircle, label: 'AI Counselor', page: 'chat' as Page },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => navigate(item.page)}
            className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-5 text-left font-medium text-slate-800 shadow-card transition hover:border-brand-200 hover:text-brand-700"
          >
            <item.icon className="h-6 w-6 text-brand-600" /> {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
