import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const minZoom = 55;
const maxZoom = 180;
const zoomStep = 15;

type Point = { x: number; y: number };

function resizeSurface(surface: HTMLElement, notes: HTMLElement, zoom: number) {
  const scale = zoom / 100;
  surface.style.width = `${Math.ceil(notes.offsetWidth * scale)}px`;
  surface.style.height = `${Math.ceil(notes.offsetHeight * scale)}px`;
  notes.style.transform = `scale(${scale})`;
}

function pinchPosition(event: TouchEvent, canvas: HTMLElement) {
  const [first, second] = Array.from(event.touches).filter((touch) => canvas.contains(touch.target as Node));
  if (!first || !second) return null;
  return {
    x: (first.clientX + second.clientX) / 2,
    y: (first.clientY + second.clientY) / 2,
    distance: Math.max(1, Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY)),
  };
}

export function useBoardZoom(hasNotes: boolean, direction: "ltr" | "rtl") {
  const canvas = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLDivElement>(null);
  const currentZoom = useRef(100);
  const [zoom, setZoom] = useState(100);

  // RTL scroll offsets are measured from the right and become negative as the board scrolls left.
  const sign = direction === "rtl" ? -1 : 1;
  const getViewportPoint = useCallback((view: HTMLElement, point: Point): Point => {
    const bounds = view.getBoundingClientRect();
    const x = point.x - bounds.left - view.clientLeft;
    return {
      x: sign === -1 ? view.clientWidth - x : x,
      y: point.y - bounds.top - view.clientTop,
    };
  }, [sign]);

  const getBoardPoint = useCallback((view: HTMLElement, point: Point): Point => {
    const scale = currentZoom.current / 100;
    return { x: (sign * view.scrollLeft + point.x) / scale, y: (view.scrollTop + point.y) / scale };
  }, [sign]);

  const applyZoom = useCallback((next: number, anchor: Point, viewportPoint: Point) => {
    const view = canvas.current;
    if (!view || !surface.current || !notes.current) return;

    const value = Math.min(maxZoom, Math.max(minZoom, Math.round(next)));
    if (value !== currentZoom.current) {
      currentZoom.current = value;
      resizeSurface(surface.current, notes.current, value);
      setZoom(value);
    }
    const scale = value / 100;
    view.scrollLeft = sign * (anchor.x * scale - viewportPoint.x);
    view.scrollTop = anchor.y * scale - viewportPoint.y;
  }, [sign]);

  useLayoutEffect(() => {
    const view = canvas.current;
    const zoomSurface = surface.current;
    const noteGrid = notes.current;
    if (!hasNotes || !view || !zoomSurface || !noteGrid) return;

    const syncSize = () => {
      noteGrid.style.setProperty("--unscaled-width", `${view.clientWidth}px`);
      noteGrid.style.setProperty("--unscaled-height", `${view.clientHeight}px`);
      resizeSurface(zoomSurface, noteGrid, currentZoom.current);
    };

    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(view);
    observer.observe(noteGrid);
    return () => observer.disconnect();
  }, [hasNotes]);

  useEffect(() => {
    const view = canvas.current;
    if (!hasNotes || !view) return;
    let pinch: { distance: number; zoom: number; anchor: Point } | null = null;
    let pinching = false;

    const startPinch = (event: TouchEvent) => {
      const point = pinchPosition(event, view);
      if (!point) return;
      if (event.cancelable) event.preventDefault();
      pinching = true;
      pinch = {
        distance: point.distance,
        zoom: currentZoom.current,
        anchor: getBoardPoint(view, getViewportPoint(view, point)),
      };
    };

    const movePinch = (event: TouchEvent) => {
      if (!pinching) return;
      if (event.cancelable) event.preventDefault();
      const point = pinchPosition(event, view);
      if (point && pinch) {
        applyZoom(pinch.zoom * point.distance / pinch.distance, pinch.anchor, getViewportPoint(view, point));
      }
    };

    const endPinch = (event: TouchEvent) => {
      if (!pinching) return;
      if (event.cancelable) event.preventDefault();
      pinch = null;
      if (!Array.from(event.touches).some((touch) => view.contains(touch.target as Node))) pinching = false;
      else startPinch(event);
    };

    view.addEventListener("touchstart", startPinch, { passive: false });
    view.addEventListener("touchmove", movePinch, { passive: false });
    view.addEventListener("touchend", endPinch, { passive: false });
    view.addEventListener("touchcancel", endPinch, { passive: false });
    return () => {
      view.removeEventListener("touchstart", startPinch);
      view.removeEventListener("touchmove", movePinch);
      view.removeEventListener("touchend", endPinch);
      view.removeEventListener("touchcancel", endPinch);
    };
  }, [hasNotes, applyZoom, getBoardPoint, getViewportPoint]);

  function zoomFromCenter(next: number) {
    const view = canvas.current;
    if (!view) return;
    const center = { x: view.clientWidth / 2, y: view.clientHeight / 2 };
    applyZoom(next, getBoardPoint(view, center), center);
  }

  return {
    canvas,
    surface,
    notes,
    zoom,
    canZoomOut: hasNotes && zoom > minZoom,
    canZoomIn: hasNotes && zoom < maxZoom,
    zoomOut: () => zoomFromCenter(currentZoom.current - zoomStep),
    zoomIn: () => zoomFromCenter(currentZoom.current + zoomStep),
    resetZoom: () => zoomFromCenter(100),
  };
}
