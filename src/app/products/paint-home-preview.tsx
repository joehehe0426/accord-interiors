"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "@phosphor-icons/react";

export type PaintHomePreviewData = {
  brand: string;
  name: string;
  swatch: string;
  image: string;
  caption: string;
  alt: string;
};

type PaintHomePreviewProps = {
  preview: PaintHomePreviewData | null;
  anchor: DOMRect | null;
  closeLabel: string;
  interactive: boolean;
  onKeepOpen: () => void;
  onRequestClose: () => void;
  onScheduleClose: () => void;
};

function rectsOverlap(
  a: { top: number; left: number; width: number; height: number },
  b: DOMRect,
) {
  return !(
    a.left + a.width <= b.left ||
    a.left >= b.right ||
    a.top + a.height <= b.top ||
    a.top >= b.bottom
  );
}

function placePopup(anchor: DOMRect, popup: DOMRect) {
  const gap = 12;
  const pad = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const candidates = [
    { left: anchor.right + gap, top: anchor.top },
    { left: anchor.left - popup.width - gap, top: anchor.top },
    { left: anchor.left, top: anchor.bottom + gap },
    { left: anchor.left, top: anchor.top - popup.height - gap },
  ];

  for (const candidate of candidates) {
    const left = Math.min(Math.max(pad, candidate.left), vw - popup.width - pad);
    const top = Math.min(Math.max(pad, candidate.top), vh - popup.height - pad);
    const box = { top, left, width: popup.width, height: popup.height };
    const fits =
      candidate.left >= pad &&
      candidate.top >= pad &&
      candidate.left + popup.width <= vw - pad &&
      candidate.top + popup.height <= vh - pad;
    if (fits && !rectsOverlap(box, anchor)) {
      return { top, left };
    }
  }

  return {
    left: Math.max(pad, Math.min(vw - popup.width - pad, anchor.left)),
    top: Math.max(pad, Math.min(vh - popup.height - pad, anchor.bottom + gap)),
  };
}

export function PaintHomePreview({
  preview,
  anchor,
  closeLabel,
  interactive,
  onKeepOpen,
  onRequestClose,
  onScheduleClose,
}: PaintHomePreviewProps) {
  const popupRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [pos, setPos] = useState({ top: 0, left: 0, ready: false });

  useLayoutEffect(() => {
    if (!preview || !anchor || !popupRef.current || interactive) {
      setPos((prev) => ({ ...prev, ready: interactive && !!preview }));
      return;
    }

    const popup = popupRef.current.getBoundingClientRect();
    setPos({ ...placePopup(anchor, popup), ready: true });
  }, [preview, anchor, interactive]);

  useEffect(() => {
    if (!preview) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onRequestClose();
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview, onRequestClose]);

  useEffect(() => {
    if (!preview || !interactive) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    closeButtonRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Tab" || !popupRef.current) return;
      const focusable = popupRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previousFocusRef.current?.focus();
    };
  }, [preview, interactive]);

  if (typeof document === "undefined" || !preview) return null;

  return createPortal(
    <>
      {interactive ? (
        <button
          type="button"
          aria-label={closeLabel}
          className="fixed inset-0 z-[57] bg-charcoal/35 backdrop-blur-[2px]"
          onClick={onRequestClose}
        />
      ) : null}
      <div
        ref={popupRef}
        role={interactive ? "dialog" : "tooltip"}
        aria-modal={interactive || undefined}
        aria-label={preview.caption}
        onMouseEnter={interactive ? undefined : onKeepOpen}
        onMouseLeave={interactive ? undefined : onScheduleClose}
        className={`fixed z-[58] w-[min(92vw,420px)] overflow-hidden rounded-3xl border border-stone/40 bg-surface shadow-[0_24px_70px_-24px_rgba(42,42,42,0.45)] transition-opacity duration-200 ${
          pos.ready || interactive ? "opacity-100" : "opacity-0"
        } ${interactive ? "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" : ""}`}
        style={interactive ? undefined : { top: pos.top, left: pos.left }}
      >
        <div className="relative aspect-[4/3] bg-background">
          <img
            src={preview.image}
            alt={preview.alt}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent px-5 pb-4 pt-12">
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/80">
              {preview.caption}
            </p>
            <p className="mt-1 font-serif text-xl text-white">
              {preview.brand} {preview.name}
            </p>
          </div>
          {interactive ? (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onRequestClose}
              aria-label={closeLabel}
              className="absolute top-3 right-3 rounded-full bg-black/40 p-2 text-white backdrop-blur-sm transition-colors hover:bg-black/55"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <span
            className="h-5 w-5 shrink-0 rounded-full border border-stone/50"
            style={{ backgroundColor: preview.swatch }}
            aria-hidden="true"
          />
          <p className="font-mono text-xs tracking-wider text-charcoal/55">{preview.swatch}</p>
        </div>
      </div>
    </>,
    document.body,
  );
}
