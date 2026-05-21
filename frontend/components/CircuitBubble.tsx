'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';

interface CircuitBubbleProps {
  svg: string;
  filename: string;
}

// The recorded SVGs ship with fixed `width="750" height="1235"` and no
// viewBox, so CSS scaling against the parent never kicks in. Normalize
// once: derive a viewBox from those dims and drop the width/height attrs
// so the SVG behaves like a true vector image and scales to whatever
// container we put it in.
const normalizeSvg = (raw: string): string => {
  const m = raw.match(/<svg([^>]*)>/i);
  if (!m) return raw;
  const attrs = m[1];
  if (/viewBox=/i.test(attrs)) return raw;
  const w = attrs.match(/\bwidth=["']?(\d+(?:\.\d+)?)/i)?.[1];
  const h = attrs.match(/\bheight=["']?(\d+(?:\.\d+)?)/i)?.[1];
  if (!w || !h) return raw;
  const newAttrs = attrs
    .replace(/\bwidth=["'][^"']*["']/i, '')
    .replace(/\bheight=["'][^"']*["']/i, '')
    .trim();
  return raw.replace(
    /<svg[^>]*>/i,
    `<svg ${newAttrs} viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">`,
  );
};

const downloadSvg = (svg: string, filename: string) => {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Bot-style image attachment: small left-aligned thumbnail. Click to
// open a full-screen preview with download.
const CircuitBubble: React.FC<CircuitBubbleProps> = ({ svg, filename }) => {
  const [open, setOpen] = useState(false);
  const normalized = useMemo(() => normalizeSvg(svg), [svg]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Click to expand"
        aria-label="Expand attribution circuit"
        className="block w-72 rounded-lg overflow-hidden border border-outline bg-white hover:border-outline-strong transition-colors cursor-zoom-in"
      >
        <div
          className="p-2 [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
          dangerouslySetInnerHTML={{ __html: normalized }}
        />
        <div className="px-3 py-1.5 border-t border-outline bg-surface-elevated text-[11px] text-fg-muted">
          Attribution circuit · click to expand
        </div>
      </button>
      {open && (
        <SvgModal
          rawSvg={svg}
          filename={filename}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};

const SvgModal: React.FC<{
  rawSvg: string;
  filename: string;
  onClose: () => void;
}> = ({ rawSvg, filename, onClose }) => {
  // Render via an <img> with a data URL — the browser uses the SVG's
  // intrinsic dimensions and CSS max-w/max-h scaling works as expected
  // regardless of whether the SVG declares width/height or a viewBox.
  const dataUrl = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`,
    [rawSvg],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex flex-col"
      onClick={onClose}
    >
      <div className="flex items-center justify-end gap-2 p-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            downloadSvg(rawSvg, filename);
          }}
          className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md bg-white/10 border border-white/20 text-white hover:bg-white/20"
        >
          <Download size={14} />
          Download
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="p-1.5 rounded-md bg-white/10 border border-white/20 text-white hover:bg-white/20"
        >
          <X size={16} />
        </button>
      </div>
      <div
        className="flex-1 flex items-center justify-center px-4 pb-4 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={dataUrl}
          alt="Attribution circuit"
          className="bg-white rounded-md p-4 max-w-full max-h-full object-contain"
        />
      </div>
    </div>
  );
};

export default CircuitBubble;
