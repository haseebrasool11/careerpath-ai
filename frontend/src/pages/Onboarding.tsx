import { useEffect, useState } from 'react';
import { api } from '../api';
import { Button, Card, ChipSelect, ErrorBox, Field, Spinner, inputCls } from '../components/ui';
import type { Page, Profile } from '../types';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'Statistics', 'Economics', 'Business Studies', 'Art & Design', 'Psychology', 'History'];
const TECH = ['Python', 'JavaScript', 'Java', 'C++', 'HTML/CSS', 'React', 'SQL', 'Machine Learning', 'Data Analysis', 'Excel', 'UI Design', 'Networking', 'Cloud Basics', 'Robotics'];
const SOFT = ['Communication', 'Teamwork', 'Leadership', 'Problem Solving', 'Creativity', 'Time Management', 'Public Speaking', 'Research'];
const INTERESTS = ['Artificial Intelligence', 'Data', 'Software Development', 'Cybersecurity', 'Cloud Computing', 'Robotics', 'Design', 'Business', 'Research', 'Education', 'Healthcare Technology', 'Gaming'];
const GOALS = ['Get a job', 'Start a business', 'Research / Higher studies', 'Freelancing', 'Work abroad', 'Build products', 'Help society'];

const empty: Profile = {
  age_range: '', country: '', education_level: '', degree: '',
  subjects: [], favourite_subjects: [], technical_skills: [], soft_skills: [],
  interests: [], work_environment: '', career_goals: [], learning_style: '',
  academic_performance: '',
};

export default function Onboarding({ navigate }: { navigate: (p: Page) => void }) {
  const [profile, setProfile] = useState<Profile>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.getProfile()
      .then((p) => setProfile({ ...empty, ...p }))
      .catch((e) => { if (e?.status !== 404) setError(e instanceof Error ? e.message : 'Could not load profile.'); })
      .finally(() => setLoading(false));
  }, []);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) =>
    setProfile((p) => ({ ...p, [key]: value }));

  const save = async (next: Page) => {
    setSaving(true); setError(''); setSaved(false);
    try {
      await api.putProfile(profile);
      setSaved(true);
      navigate(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading your profile…" />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Tell us about yourself</h1>
      <p className="mt-2 text-slate-600">
        This information powers your career recommendations. Academic performance is optional.
      </p>
      <Card className="mt-8 space-y-6">
        {error && <ErrorBox message={error} />}
        {saved && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">Profile saved.</p>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Age range">
            <select className={inputCls} value={profile.age_range} onChange={(e) => set('age_range', e.target.value)}>
              <option value="">Select…</option>
              {['Under 16', '16-18', '19-21', '22-25', '26+'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="Country">
            <input className={inputCls} value={profile.country} onChange={(e) => set('country', e.target.value)} placeholder="e.g. Pakistan" />
          </Field>
          <Field label="Current education level">
            <select className={inputCls} value={profile.education_level} onChange={(e) => set('education_level', e.target.value)}>
              <option value="">Select…</option>
              {['High School', 'College', 'University (Bachelor)', 'University (Master)', 'Fresh Graduate', 'Other'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="Degree / study program">
            <input className={inputCls} value={profile.degree} onChange={(e) => set('degree', e.target.value)} placeholder="e.g. BS Robotics & AI" />
          </Field>
          <Field label="Academic performance (optional)">
            <input className={inputCls} value={profile.academic_performance} onChange={(e) => set('academic_performance', e.target.value)} placeholder="e.g. CGPA 3.6 or 85%" />
          </Field>
          <Field label="Preferred work environment">
            <select className={inputCls} value={profile.work_environment} onChange={(e) => set('work_environment', e.target.value)}>
              <option value="">Select…</option>
              {['Office', 'Remote', 'Hybrid', 'Laboratory / Research', 'Field work', 'Startup', 'No preference'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="Preferred learning style">
            <select className={inputCls} value={profile.learning_style} onChange={(e) => set('learning_style', e.target.value)}>
              <option value="">Select…</option>
              {['Video courses', 'Reading / Documentation', 'Hands-on projects', 'Classroom / Mentored', 'Self-paced practice'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
        </div>
        <ChipSelect label="Academic subjects" options={SUBJECTS} value={profile.subjects} onChange={(v) => set('subjects', v)} />
        <ChipSelect label="Favourite subjects" options={SUBJECTS} value={profile.favourite_subjects} onChange={(v) => set('favourite_subjects', v)} />
        <ChipSelect label="Technical skills" options={TECH} value={profile.technical_skills} onChange={(v) => set('technical_skills', v)} />
        <ChipSelect label="Soft skills" options={SOFT} value={profile.soft_skills} onChange={(v) => set('soft_skills', v)} />
        <ChipSelect label="Personal interests" options={INTERESTS} value={profile.interests} onChange={(v) => set('interests', v)} />
        <ChipSelect label="Career goals" options={GOALS} value={profile.career_goals} onChange={(v) => set('career_goals', v)} />
        <div className="flex flex-wrap gap-3 pt-2">
          <Button disabled={saving} onClick={() => save('assessment')}>
            {saving ? 'Saving…' : 'Save & Continue to Assessment'}
          </Button>
          <Button variant="secondary" disabled={saving} onClick={() => save('dashboard')}>
            Save & Go to Dashboard
          </Button>
        </div>
      </Card>
    </div>
  );
}
