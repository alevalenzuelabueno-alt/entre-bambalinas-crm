export default function ConsentBadge({ ok, menor }: { ok: boolean; menor?: boolean | null }) {
  return ok ? (
    <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
      Can be contacted
    </span>
  ) : (
    <span className="inline-block rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-700">
      {menor ? "Under 18, no authorisation" : "No permission"}
    </span>
  );
}
