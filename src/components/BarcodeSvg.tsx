"use client";

/**
 * Deterministic inline SVG 1D Barcode renderer for Company Barcode & Product Barcode labels.
 */
export function BarcodeSvg({ value, height = 44 }: { value: string; height?: number }) {
  const bars: number[] = [];
  // Start guard
  bars.push(2, 1, 1, 2);
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    bars.push(((code >> 0) & 1) + 1);
    bars.push(((code >> 1) & 1) + 1);
    bars.push(((code >> 2) & 1) + 1);
    bars.push(((code >> 3) & 1) + 1);
  }
  // End guard
  bars.push(2, 1, 1, 2);

  let x = 6;
  const rects: { x: number; w: number }[] = [];
  bars.forEach((w, idx) => {
    if (idx % 2 === 0) rects.push({ x, w });
    x += w;
  });
  const totalWidth = x + 6;

  return (
    <div className="inline-flex flex-col items-center rounded-lg border border-slate-200 bg-white px-3 py-2">
      <svg width={Math.max(150, totalWidth * 1.4)} height={height} viewBox={`0 0 ${totalWidth} ${height}`} role="img" aria-label={`Barcode ${value}`}>
        <rect width={totalWidth} height={height} fill="#ffffff" />
        {rects.map((r, i) => (
          <rect key={i} x={r.x} y={2} width={r.w} height={height - 4} fill="#0f172a" />
        ))}
      </svg>
      <div className="mt-1 font-mono text-[11px] font-bold tracking-widest text-slate-800">{value}</div>
    </div>
  );
}
