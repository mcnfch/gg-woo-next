"use client";
import { useState } from "react";

export default function Tabs({
  tabs = ["Tab A", "Tab B"],
}: {
  tabs?: string[];
}) {
  const [active, setActive] = useState(0);
  return (
    <div className="text-sm">
      <div className="flex gap-2 border-b mb-3">
        {tabs.map((t, i) => (
          <button
            key={t}
            onClick={() => setActive(i)}
            className={`px-2 py-1 ${active === i ? "border-b-2" : "text-neutral-500"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div>Content for {tabs[active]} (Placeholder)</div>
    </div>
  );
}

