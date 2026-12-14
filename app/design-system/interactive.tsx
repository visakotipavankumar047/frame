"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/frame/ui";

export function WatchlistButton({ title }: { title: string }) {
  const [saved, setSaved] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <motion.div whileTap={reduceMotion ? undefined : { scale: 0.95 }} transition={{ duration: 0.175 }}>
      <Button
        variant="secondary"
        aria-label={`Save ${title} to the example watchlist`}
        aria-pressed={saved}
        onClick={() => setSaved((current) => !current)}
      >
        {saved ? "Saved" : "Save"}
      </Button>
    </motion.div>
  );
}

export function ComponentActions() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [sort, setSort] = useState("Recommended");

  return (
    <div className="flex flex-wrap items-start gap-3">
      <Button ref={trigger} onClick={() => dialog.current?.showModal()}>Open dialog</Button>
      <details className="frame-dropdown">
        <summary className="frame-button" data-variant="secondary">Sort options <span aria-hidden>↓</span></summary>
        <fieldset className="frame-panel grid min-w-44 gap-1 p-2">
          <legend className="sr-only">Sort by</legend>
          {["Recommended", "Newest", "Title"].map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-3 text-body-sm hover:bg-hover">
              <input type="radio" name="sort" value={option} checked={sort === option} onChange={() => setSort(option)} className="accent-accent" />
              {option}
            </label>
          ))}
        </fieldset>
      </details>
      <output className="self-center text-body-sm text-secondary" aria-live="polite">{sort}</output>
      <dialog ref={dialog} onClose={() => trigger.current?.focus()} aria-labelledby="dialog-title" className="frame-dialog frame-panel">
        <h3 id="dialog-title" className="text-heading-3">Your watchlist</h3>
        <p className="mt-2 text-body-sm text-secondary">Save a film card to see its selected state.</p>
        <form method="dialog" className="mt-6 flex justify-end">
          <Button type="submit">Done</Button>
        </form>
      </dialog>
    </div>
  );
}
