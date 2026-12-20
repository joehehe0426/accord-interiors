"use client";

import { useId, useLayoutEffect, useRef } from "react";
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
  closeLabel: string;
  restoreFocus: HTMLElement | null;
  onRequestClose: () => void;
};

export function PaintHomePreview({
  preview,
  closeLabel,
  restoreFocus,
  onRequestClose,
}: PaintHomePreviewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!preview || !dialog) return;

    previousFocusRef.current =
      restoreFocus ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);

    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      previousFocusRef.current?.focus();
    };
  }, [preview, restoreFocus]);

  if (typeof document === "undefined" || !preview) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-[min(92vw,420px)] overflow-hidden rounded-3xl border border-stone/40 bg-surface p-0 text-charcoal shadow-[0_24px_70px_-24px_rgba(42,42,42,0.45)] backdrop:bg-charcoal/35 backdrop:backdrop-blur-[2px]"
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onRequestClose();
      }}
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
          <h2 id={titleId} className="mt-1 font-serif text-xl text-white">
            {preview.brand} {preview.name}
          </h2>
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onRequestClose}
          aria-label={closeLabel}
          className="absolute top-3 right-3 rounded-full bg-black/40 p-2 text-white backdrop-blur-sm transition-colors hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="flex items-center gap-3 px-5 py-3.5">
        <span
          className="h-5 w-5 shrink-0 rounded-full border border-stone/50"
          style={{ backgroundColor: preview.swatch }}
          aria-hidden="true"
        />
        <p className="font-mono text-xs tracking-wider text-charcoal/55">{preview.swatch}</p>
      </div>
    </dialog>,
    document.body,
  );
}
