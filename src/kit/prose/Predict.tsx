import { useState, type ReactNode } from 'react';

export interface PredictProps {
  question: string;
  options: string[];
  answer: string;
  /** Pre-rendered HTML (e.g. build-time KaTeX from Predict.astro) or React children. */
  revealHtml?: string;
  children?: ReactNode;
}

/**
 * Predict -> Test -> Reveal interaction (docs/handbook/05-writing.md).
 * The reader must pick an option before the explanation unlocks.
 * Verdict uses calm --sig-good / --sig-bad washes — no shake, bounce, or confetti.
 */
export function Predict({ question, options, answer, revealHtml, children }: PredictProps) {
  const [choice, setChoice] = useState<string | null>(null);
  const revealed = choice !== null;
  const isCorrect = choice === answer;

  return (
    <section className="kit-predict" aria-label="Predict and verify">
      <div className="kit-predict-eyebrow">Predict · Test · Reveal</div>
      <p className="kit-predict-question">{question}</p>
      <div className="kit-predict-options" role="group" aria-label="Prediction options">
        {options.map((opt) => {
          let mod = '';
          if (revealed) {
            if (opt === answer) mod = 'kit-predict-opt--correct';
            else if (opt === choice) mod = 'kit-predict-opt--wrong';
            else mod = 'kit-predict-opt--dim';
          }
          return (
            <button
              key={opt}
              type="button"
              className={`kit-predict-opt ${mod}`.trim()}
              aria-pressed={choice === opt}
              onClick={() => setChoice(opt)}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="kit-predict-reveal" aria-live="polite">
          <div
            className={`kit-predict-verdict ${
              isCorrect ? 'kit-predict-verdict--good' : 'kit-predict-verdict--bad'
            }`}
          >
            {isCorrect ? `Matched — ${answer}` : `Answer: ${answer}`}
          </div>
          {revealHtml ? (
            <div dangerouslySetInnerHTML={{ __html: revealHtml }} />
          ) : (
            <div>{children}</div>
          )}
        </div>
      )}
    </section>
  );
}
