"use client";

import { useRef, useState } from "react";

export default function RecordActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <span
      className="relative inline-flex gap-3 text-sm text-red-700"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <button type="button" className="underline" onClick={onEdit}>
        Edit
      </button>
      <button
        type="button"
        ref={toggle}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Actions <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <span className="absolute right-0 top-full z-10 grid min-w-24 rounded border bg-white p-1 shadow">
          <button
            type="button"
            className="p-2 hover:bg-gray-100"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="p-2 hover:bg-gray-100"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete
          </button>
        </span>
      )}
    </span>
  );
}
