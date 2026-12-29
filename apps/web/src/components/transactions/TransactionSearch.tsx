import { Search } from "lucide-react";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";

const DEBOUNCE_MS = 300;

interface TransactionSearchProps {
  /** The search in effect, from the URL. */
  value: string;
  onSearch: (search: string) => void;
}

/** Searches as you type, after a pause. Submitting skips the wait. */
export function TransactionSearch({ value, onSearch }: TransactionSearchProps) {
  const [input, setInput] = useState(value);

  // Follow changes made elsewhere: back and forward, or "Clear filters".
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setInput(value);
  }

  const search = useEffectEvent(onSearch);
  useEffect(() => {
    if (input === value) return;
    const timer = setTimeout(() => search(input), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [input, value]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(input);
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex min-h-15 w-full max-w-[680px] items-center gap-3 rounded-full border border-line bg-canvas pr-2 pl-5 focus-within:outline-2 focus-within:outline-accent lg:min-h-18 lg:pr-3 lg:pl-7"
    >
      <input
        type="search"
        enterKeyHint="search"
        aria-label="Search by merchant"
        placeholder="Try 'Trader Joe's'"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="min-h-11 min-w-0 flex-1 appearance-none bg-transparent text-base outline-none placeholder:text-muted lg:text-[17px]"
      />
      <button
        type="submit"
        aria-label="Search"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent transition duration-150 hover:bg-accent-hover active:scale-95 lg:size-12"
      >
        <Search aria-hidden="true" className="size-4.5" />
      </button>
    </form>
  );
}
