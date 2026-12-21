import { Search } from "lucide-react";

/** Up to this many items, reading the list is quicker than searching it. */
export const SEARCH_ABOVE = 8;

export default function SearchField({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="app-search-control flex min-w-0 flex-1 items-center gap-2 border bg-white px-3">
      <Search size={17} className="text-[#5e5a52]" aria-hidden="true" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-11 w-full min-w-0 bg-transparent text-[0.9375rem] outline-none"
      />
    </label>
  );
}
