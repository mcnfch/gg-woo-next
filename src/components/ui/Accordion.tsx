"use client";
import { useState } from "react";

export default function Accordion({
  title = "Accordion",
  children,
}: {
  title?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border rounded">
      <button className="w-full text-left px-3 py-2" onClick={() => setOpen((o) => !o)}>
        {title}
      </button>
      {open && <div className="px-3 py-2 text-sm text-neutral-600">{children ?? "Content (Placeholder)"}</div>}
    </div>
  );
}

