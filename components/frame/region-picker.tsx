"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { countryAt } from "@/lib/country-lookup";
import { regionName, regionOptions } from "@/lib/region";
import { saveRegionPreference } from "./region-preference";
import { Button } from "./ui";

export function RegionPicker({ region, onOpenChange }: {
  region: string;
  onOpenChange: (open: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lookup = useRef<AbortController | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => () => lookup.current?.abort(), []);

  function open() {
    setDraft(region);
    setStatus("");
    dialog.current?.showModal();
    onOpenChange(true);
  }

  function cancelLookup() {
    lookup.current?.abort();
    lookup.current = null;
    setPending(false);
  }

  async function locate() {
    if (!navigator.geolocation) {
      setStatus("Location is unavailable here. Select a country below.");
      return;
    }
    cancelLookup();
    const controller = new AbortController();
    lookup.current = controller;
    setPending(true);
    setStatus("Waiting for location…");

    try {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 300000 });
      });
      if (controller.signal.aborted) return;
      const found = await countryAt(coords.longitude, coords.latitude, controller.signal);
      if (controller.signal.aborted) return;
      if (found) setDraft(found);
      setStatus(found ? `Detected ${regionName(found)}. Apply to update your catalog.` : "Couldn’t match your location to a country. Select one below.");
    } catch {
      if (!controller.signal.aborted) setStatus("Couldn’t get your location. Select a country below.");
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    cancelLookup();
    saveRegionPreference(draft);
    dialog.current?.close();
  }

  return (
    <>
      <Button variant="secondary" className="max-w-36 shrink-0 sm:max-w-52" aria-label={`Viewing region: ${regionName(region)}`} aria-haspopup="dialog" onClick={open}>
        <svg aria-hidden="true" className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" />
        </svg>
        <span className="truncate">{regionName(region)}</span>
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="region-title"
        className="frame-dialog frame-panel max-h-[calc(100dvh-2.5rem)] overflow-y-auto"
        data-lenis-prevent
        onClose={() => { cancelLookup(); onOpenChange(false); }}
      >
        <h2 id="region-title" className="text-heading-3">Viewing region</h2>
        <p className="mt-2 text-body-sm text-secondary">Choose a country for regional releases and film listings. Your device location stays on this device.</p>
        <form className="mt-5 grid gap-4" onSubmit={apply}>
          <Button variant="secondary" className="justify-self-start" disabled={pending} onClick={() => void locate()}>Use my location</Button>
          {status && <p className="text-body-sm text-secondary" role="status">{status}</p>}
          <label className="grid gap-2 text-body-sm font-medium">
            Country or region
            <select className="frame-input" value={draft} onChange={(event) => {
              cancelLookup();
              setDraft(event.target.value);
              setStatus("");
            }}>
              <option value="">Worldwide</option>
              {regionOptions.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => dialog.current?.close()}>Cancel</Button>
            <Button type="submit">Apply region</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
