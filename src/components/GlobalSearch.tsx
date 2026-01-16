"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/search?q=${encodeURIComponent(q)}`);
      }}
      className="flex items-center gap-2"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full max-w-xl border rounded px-3 py-2 text-sm"
        placeholder="Search products (Placeholder)"
      />
      <button className="border rounded px-3 py-2 text-sm" type="submit">
        Search
      </button>
    </form>
  );
}

