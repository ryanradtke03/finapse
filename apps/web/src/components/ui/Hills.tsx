interface HillsProps {
  /** Height as a Tailwind class, relative to the hero. */
  className?: string;
}

// Two running totals of spending from the demo account: the ridge in front is
// one month, the ridge behind is the month before it.
const BACK =
  "0,100 0,77.7 3.6,76.5 7.1,67.4 10.7,65.8 14.3,65.2 17.9,62.3 21.4,62.3 25,55.4 28.6,53.7 32.1,53.5 35.7,51.6 39.3,46.8 42.9,44.7 46.4,43.1 50,38.8 53.6,35.6 57.1,35.6 60.7,32.3 64.3,28 67.9,24.8 71.4,24 75,22 78.6,16.9 82.1,16.7 85.7,13 89.3,12.8 92.9,11.5 96.4,8.6 100,8.6 100,100";
const FRONT =
  "0,100 0,74.4 3.6,73.5 7.1,68.9 10.7,67.1 14.3,65.8 17.9,61.6 21.4,59.3 25,55.9 28.6,55.4 32.1,55.4 35.7,55.4 39.3,47.9 42.9,47.3 46.4,45.3 50,45.3 53.6,43.8 57.1,41.2 60.7,38.7 64.3,36.9 67.9,36.6 71.4,34.7 75,34.3 78.6,30.3 82.1,30.3 85.7,28.7 89.3,26.4 92.9,25.4 96.4,20.8 100,20.8 100,100";

/** Decorative backdrop for heroes. The parent must be `relative`. */
export function Hills({ className = "h-3/5" }: HillsProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className={`absolute inset-x-0 bottom-0 w-full ${className}`}
      >
        <polygon points={BACK} className="fill-hill-back" />
        <polygon points={FRONT} className="fill-hill-front" />
      </svg>
    </div>
  );
}
