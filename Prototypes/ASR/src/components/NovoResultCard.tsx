type Phone = {
  phone?: string;
  confidence?: {
    prob?: number;
    llr?: number;
  };
};

type PhoneResult = {
  recognized?: Phone;
  correct?: boolean;
  correctness?: {
    phoneCorrect?: boolean;
    appliedCorrection?: string;
  };
};

type Alignment = {
  deleted?: string;
};

type WordResult = {
  word?: string;
  closestCorrectPronunciation?: {
    phones?: Phone[];
  };
  phones?: PhoneResult[];
  alignment?: Alignment[];
  confidence?: {
    prob?: number;
    llr?: number;
  };
  timing?: {
    begin?: number;
    end?: number;
  };
  correct?: boolean;
  score?: {
    accuracy?: number;
  };
};

export type NovoResult = {
  phrase?: string;
  recognized?: WordResult[];
  confidence?: {
    prob?: number;
    llr?: number;
  };
  match?: boolean;
  correct?: boolean;
  score?: {
    accuracy?: number;
    velocity?: number;
    fluency?: number;
  };
  respondedAt?: string;
};

function percent(value?: number) {
  if (value == null || !Number.isFinite(value)) return '—';
  return `${(value > 1 ? value : value * 100).toFixed(1)}%`;
}

function PhoneComparison({ word }: { word: WordResult }) {
  const target = word.closestCorrectPronunciation?.phones ?? [];
  const heard = word.phones ?? [];
  const alignment = word.alignment ?? [];
  const rowCount = Math.max(target.length, heard.length, alignment.length);

  const rows = Array.from({ length: rowCount }, (_, index) => {
    const deleted = alignment[index]?.deleted;
    const recognized = heard[index]?.recognized?.phone;
    const correct = deleted
      ? false
      : heard[index]?.correctness?.phoneCorrect ?? heard[index]?.correct;

    return {
      target: deleted ?? target[index]?.phone ?? '—',
      heard: recognized && recognized.toLowerCase() !== 'sil'
        ? recognized
        : 'Not detected',
      correct,
      confidence: heard[index]?.recognized?.confidence?.prob,
      correction: heard[index]?.correctness?.appliedCorrection,
    };
  });

  if (rows.length === 0) {
    return <p>No phoneme comparison available.</p>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        textAlign: 'left',
      }}>
        <thead>
          <tr>
            {['Target sound', 'Heard', 'Result', 'Confidence'].map((heading) => (
              <th key={heading} style={{
                padding: 10,
                borderBottom: '1px solid var(--border)',
                fontSize: 13,
              }}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.target}-${index}`}>
              <td style={{ padding: 10 }}>
                <code style={{ fontSize: 16 }}>{row.target}</code>
              </td>
              <td style={{ padding: 10 }}>
                <code>{row.heard}</code>
                {row.correction && (
                  <div>Correction: {row.correction}</div>
                )}
              </td>
              <td style={{ padding: 10 }}>
                {row.correct === undefined ? (
                  'Not assessed'
                ) : row.correct ? (
                  <span style={{ color: '#16803c' }}>Correct</span>
                ) : (
                  <span style={{ color: '#c0392b' }}>Missed</span>
                )}
              </td>
              <td style={{ padding: 10 }}>
                {percent(row.confidence)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function NovoResultCard({
  result,
}: {
  result: NovoResult;
}) {
  const words = result.recognized ?? [];
  const accuracy = result.score?.accuracy ?? words[0]?.score?.accuracy;
  const wordCorrectness = words
    .map((word) => word.correct)
    .filter((correct): correct is boolean => typeof correct === 'boolean');
  const isCorrect =
    result.correct ??
    result.match ??
    (wordCorrectness.length === words.length && words.length > 0
      ? wordCorrectness.every(Boolean)
      : undefined);
  const accuracyFraction =
    accuracy != null && accuracy > 1 ? accuracy / 100 : accuracy;

  const scoreColor =
    accuracyFraction == null ? '#777' :
    accuracyFraction >= 0.8 ? '#16803c' :
    accuracyFraction >= 0.5 ? '#b7791f' :
    '#c0392b';

  return (
    <article style={{
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: 20,
      marginBottom: 16,
      background: 'var(--bg)',
      color: 'var(--text-h)',
      textAlign: 'left',
    }}>
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 22 }}>
            {result.phrase ?? words[0]?.word ?? 'Speech result'}
          </h3>
          <p style={{ margin: '6px 0', color: 'var(--text)' }}>
            Pronunciation assessment
          </p>
        </div>

        <span style={{
          padding: '6px 12px',
          borderRadius: 20,
          background: isCorrect === undefined
            ? 'var(--social-bg)'
            : isCorrect ? '#e5f6eb' : '#fdeaea',
          color: isCorrect === undefined
            ? 'var(--text)'
            : isCorrect ? '#16803c' : '#c0392b',
          fontWeight: 600,
        }}>
          {isCorrect === undefined
            ? 'Assessment complete'
            : isCorrect ? 'Correct' : 'Needs practice'}
        </span>
      </header>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        margin: '24px 0',
      }}>
        <div style={{
          width: 100,
          height: 100,
          borderRadius: '50%',
          border: `8px solid ${scoreColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <strong style={{ fontSize: 23, color: scoreColor }}>
            {percent(accuracy)}
          </strong>
        </div>

        <div>
          <h3 style={{ margin: '0 0 6px' }}>Accuracy</h3>
          <p style={{ margin: 0, color: 'var(--text)' }}>
            {accuracyFraction == null
              ? 'No accuracy score was provided.'
              : accuracyFraction >= 0.8
                ? 'Great pronunciation!'
                : accuracyFraction >= 0.5
                  ? 'Getting there — practice the highlighted sounds.'
                  : 'Try saying the word slowly, sound by sound.'}
          </p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: 10,
      }}>
        <Metric label="Confidence" value={percent(result.confidence?.prob)} />
        <Metric label="Fluency" value={percent(result.score?.fluency)} />
        <Metric
          label="Velocity"
          value={result.score?.velocity != null &&
            Number.isFinite(result.score.velocity)
            ? result.score.velocity.toFixed(2)
            : '—'}
        />
      </div>

      {words.length === 0 ? (
        <p style={{ marginTop: 24 }}>No word-level breakdown was provided.</p>
      ) : (
        words.map((word, index) => (
          <section key={`${word.word ?? 'word'}-${index}`} style={{ marginTop: 24 }}>
            <h4 style={{ marginBottom: 8 }}>
              Sound-by-sound breakdown
              {word.word ? `: ${word.word}` : ''}
            </h4>

            <PhoneComparison word={word} />

            {typeof word.timing?.begin === 'number' &&
              typeof word.timing.end === 'number' && (
                <p style={{
                  color: 'var(--text)',
                  fontSize: 13,
                  marginTop: 8,
                }}>
                  Audio segment: {word.timing.begin}–{word.timing.end} ms
                  {' · '}
                  {word.timing.end - word.timing.begin} ms duration
                </p>
              )}
          </section>
        ))
      )}
    </article>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div style={{
      background: 'var(--social-bg)',
      borderRadius: 8,
      padding: 12,
    }}>
      <div style={{ fontSize: 12, color: 'var(--text)' }}>{label}</div>
      <strong style={{ fontSize: 18 }}>{value}</strong>
    </div>
  );
}
