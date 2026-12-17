import { Button } from "@/components/ui/button";
export function DocumentFilters({
  setQuery,
  search,
  setSearch,
  status,
  setStatus,
}) {
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setQuery(search.trim());
      }}
    >
      <input
        className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950 p-2 text-sm"
        aria-label="Search documents"
        placeholder="Search documents…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <select
        className="rounded-md border border-slate-700 bg-slate-950 p-2 text-sm"
        aria-label="Document status"
        value={status}
        onChange={(event) => setStatus(event.target.value)}
      >
        <option value="">All statuses</option>
        {[
          "PENDING",
          "UPLOADED",
          "EXTRACTING",
          "CHUNKING",
          "EMBEDDING",
          "READY",
          "FAILED",
        ].map((value) => (
          <option key={value} value={value}>
            {value.toLowerCase()}
          </option>
        ))}
      </select>
      <Button type="submit" variant="outline">
        Search
      </Button>
    </form>
  );
}
