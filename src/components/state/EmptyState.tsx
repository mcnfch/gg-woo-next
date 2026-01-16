export default function EmptyState({ label = "No results" }: { label?: string }) {
  return <div className="text-sm text-neutral-600">{label} (Placeholder)</div>;
}

