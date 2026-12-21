/** A resume match score out of 100. Takes its color from the text around it. */
export default function ScoreRing({ score, isStale = false }: { score: number; isStale?: boolean }) {
  return (
    <span className="app-ring" data-stale={isStale}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" />
        <circle cx="50" cy="50" r="46" pathLength={100} strokeDasharray={`${score} 100`} />
      </svg>
      <b>{score}</b>
    </span>
  );
}
