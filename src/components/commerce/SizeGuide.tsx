"use client";
import { useState } from "react";

export default function SizeGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="text-sm">
      <button className="underline" onClick={() => setOpen(true)}>Size Guide</button>
      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded p-4 w-full max-w-md">
            <div className="flex items-center justify-between mb-3">
              <div className="font-medium">Size Guide (Placeholder)</div>
              <button onClick={() => setOpen(false)} className="text-neutral-600">✕</button>
            </div>
            <p className="text-neutral-600">Provide region-specific measurements here.</p>
          </div>
        </div>
      )}
    </div>
  );
}

