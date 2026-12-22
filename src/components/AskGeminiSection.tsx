import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const SAMPLE_PROMPTS = [
  'Why does an inductor produce a reverse voltage spike when current suddenly stops?',
  'How does magnetic field strength change at 5 mm vs 20 mm from a wire carrying 10 A?',
  'How do I pick R1, R2, and C for a 1 kHz 555 timer astable oscillator?',
];

export const AskGeminiSection: React.FC = () => {
  const { t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submitQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) {
      setError('Please enter an electronics or St. Joseph ESP question.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ask-gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });

      const data = (await response.json()) as { answer?: string; error?: string };

      if (!response.ok || !data.answer) {
        setError(data.error || 'Unable to reach Gemini right now.');
        setAnswer(null);
      } else {
        setAnswer(data.answer);
      }
    } catch {
      setError('Network error while contacting the server.');
      setAnswer(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  return (
    <section id="ask-gemini" className="py-16 lg:py-20 bg-[#F6F7F9]">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-slate-500 mb-2">
              {t.gemini.kicker}
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-4"
              style={{ textWrap: 'balance'  }}
            >
              {t.gemini.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5">
              {t.gemini.subtitle}
            </p>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">{t.gemini.suggested}</p>
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuestion(sample);
                    void submitQuestion(sample);
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl bg-white border border-slate-200 p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="gemini-question" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.gemini.inputLabel}
                  </label>
                  <textarea
                    id="gemini-question"
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about Ohm's law, inductors, magnetic fields, 555 timers, or St. Joseph ESP..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D95D16]"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-500">
                    {loading ? t.gemini.sending : 'Gemini AI'}
                  </span>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-[#D95D16] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{loading ? t.gemini.sending : t.gemini.submit}</span>
                  </button>
                </div>
              </form>

              {error && (
                <div role="alert" className="mt-5 p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {error}
                </div>
              )}

              {answer && (
                <div className="mt-5 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                  <p className="text-xs font-semibold text-slate-500 mb-2">Engineering Response</p>
                  <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{answer}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
