export default function Pagination() {
  return (
    <div className="flex items-center gap-2 text-sm">
      <button className="border rounded px-2 py-1">Prev</button>
      <span className="text-neutral-600">Page 1 of 1</span>
      <button className="border rounded px-2 py-1">Next</button>
    </div>
  );
}

