"use client";

import { useEffect } from "react";

/**
 * Scrolls to the URL's #anchor once the page has rendered. The AI Radar page
 * streams in and resets scroll on hydration, so the browser's own jump to a
 * deep link (e.g. /he/ai-radar#stanford-cs329z from the home page) is lost.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const go = () => document.getElementById(id)?.scrollIntoView({ block: "start" });
    // Once now, and again after late layout shifts (images, explorer data).
    const frame = requestAnimationFrame(go);
    const timer = setTimeout(go, 400);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

  return null;
}
