import { useState } from 'react';
import { Info } from 'lucide-react';
import { api } from '../api';
import { Button, Card, ErrorBox, Spinner } from '../components/ui';
import type { Page } from '../types';

const QUESTIONS: { trait: string; label: string; question: string; options: string[] }[] = [
  { trait: 'problem_solving', label: 'Problem-solving', question: 'When you face a difficult problem, you usually…', options: ['Avoid it', 'Wait for help', 'Try a few ideas', 'Break it into parts and solve step by step', 'Love it — hard problems excite me'] },
  { trait: 'creativity', label: 'Creativity', question: 'How often do you come up with original ideas?', options: ['Rarely', 'Sometimes', 'Often', 'Very often', 'All the time — I constantly create'] },
  { trait: 'communication', label: 'Communication', question: 'Explaining your ideas to others is…', options: ['Very hard for me', 'Hard', 'Manageable', 'Easy', 'One of my strengths'] },
  { trait: 'mathematics', label: 'Mathematics', question: 'How do you feel about mathematics?', options: ['I dislike it', 'It is difficult', 'It is okay', 'I enjoy it', 'I love maths and numbers'] },
  { trait: 'programming', label: 'Programming', question: 'Your interest in programming / coding is…', options: ['None', 'A little', 'Moderate', 'High', 'Very high — I code regularly'] },
  { trait: 'analytical_thinking', label: 'Analytical thinking', question: 'Working with data and finding patterns sounds…', options: ['Boring', 'Not for me', 'Interesting', 'Enjoyable', 'Exactly what I want to do'] },
  { trait: 'leadership', label: 'Leadership', question: 'In a team project, you prefer to…', options: ['Follow instructions', 'Help quietly', 'Share ideas', 'Coordinate tasks', 'Lead the team'] },
  { trait: 'research', label: 'Research', question: 'Deep research on one topic for a long time is…', options: ['Not for me', 'Tiring', 'Okay sometimes', 'Interesting', 'Something I love'] },
  { trait: 'design', label: 'Design', question: 'Designing how things look and feel is…', options: ['Not interesting', 'Slightly interesting', 'Moderately interesting', 'Very interesting', 'My passion'] },
  { trait: 'teamwork', label: 'Teamwork', question: 'Working in a team compared to working alone…', options: ['I strongly prefer alone', 'I prefer alone', 'No preference', 'I prefer a team', 'I thrive in teams'] },
];

export default function Assessment({ navigate }: { navigate: (p: Page) => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [step, setStep] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scores, setScores] = useState<Record<string, number> | null>(null);

  const q = QUESTIONS[step];
  const answered = Object.keys(answers).length;

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const res = await api.submitAssessment(answers);
      setScores(res.scores);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not submit assessment.');
    } finally {
      setBusy(false);
    }
  };

  if (busy) return <Spinner label="Submitting your assessment…" />;

  if (scores) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">Assessment complete</h1>
        <p className="mt-2 text-slate-600">Your preference scores (1–5) are saved and will shape your recommendations.</p>
        <Card className="mt-8">
          <ul className="space-y-3">
            {QUESTIONS.map((item) => (
              <li key={item.trait} className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-slate-700">{item.label}</span>
                <span className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={`h-2.5 w-7 rounded-full ${(scores[item.trait] ?? answers[item.trait] ?? 0) >= n ? 'bg-brand-600' : 'bg-slate-200'}`} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button onClick={() => navigate('recommendations')}>See My Career Recommendations</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Career Assessment</h1>
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800">
        <Info className="mt-0.5 h-5 w-5 shrink-0" />
        <p>This short questionnaire helps understand your preferences. It is a guidance tool, not a scientifically definitive personality test.</p>
      </div>
      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      {!reviewing ? (
        <Card className="mt-8">
          <p className="text-sm font-medium text-slate-500">Question {step + 1} of {QUESTIONS.length} · {q.label}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-brand-600 transition-all" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
          </div>
          <h2 className="mt-6 text-lg font-semibold text-slate-900">{q.question}</h2>
          <div className="mt-5 space-y-2.5">
            {q.options.map((opt, i) => (
              <button
                key={opt}
                onClick={() => setAnswers((a) => ({ ...a, [q.trait]: i + 1 }))}
                className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition ${
                  answers[q.trait] === i + 1
                    ? 'border-brand-600 bg-brand-50 font-medium text-brand-800'
                    : 'border-slate-200 hover:border-brand-300 hover:bg-brand-50/50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          <div className="mt-7 flex justify-between">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
            {step < QUESTIONS.length - 1 ? (
              <Button disabled={!answers[q.trait]} onClick={() => setStep(step + 1)}>Next</Button>
            ) : (
              <Button disabled={answered < QUESTIONS.length} onClick={() => setReviewing(true)}>Review Answers</Button>
            )}
          </div>
        </Card>
      ) : (
        <Card className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Review your answers</h2>
          <ul className="mt-5 space-y-3">
            {QUESTIONS.map((item, i) => (
              <li key={item.trait} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-800">{item.label}</p>
                  <p className="text-sm text-slate-500">{item.options[(answers[item.trait] ?? 1) - 1]}</p>
                </div>
                <button className="text-sm font-medium text-brand-600 hover:underline" onClick={() => { setReviewing(false); setStep(i); }}>
                  Change
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex justify-between">
            <Button variant="ghost" onClick={() => setReviewing(false)}>Back</Button>
            <Button onClick={submit}>Submit Assessment</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
