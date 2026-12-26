/** "Cut N of M" in Mono and a 10 px outlined bar filled with the highlight colour. */
export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const text = `${label} ${done} of ${total}`;
  return (
    <div className="progress">
      <span aria-live="polite">{text}</span>
      <span
        className="progress-bar"
        role="progressbar"
        aria-label={text}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <i style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }} />
      </span>
    </div>
  );
}
