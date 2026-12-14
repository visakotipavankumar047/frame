"use client";

import { useSyncExternalStore } from "react";
import { parseRegion } from "@/lib/region";

const storageKey = "frame.region";
const changeEvent = "frame:region-change";
let fallback = "";

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

function readRegion() {
  try {
    return parseRegion(localStorage.getItem(storageKey));
  } catch {
    return fallback;
  }
}

export function useRegionPreference() {
  return useSyncExternalStore(subscribe, readRegion, () => "");
}

export function saveRegionPreference(region: string) {
  fallback = parseRegion(region);
  try {
    if (fallback) localStorage.setItem(storageKey, fallback);
    else localStorage.removeItem(storageKey);
  } catch {
    // Keep the selection for this tab when browser storage is unavailable.
  }
  window.dispatchEvent(new Event(changeEvent));
}
