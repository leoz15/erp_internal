"use client";

/**
 * Deterministic inline SVG QR-style matrix for Asset QR & Digital Gate Pass QR.
 * Renders crisp 21x21 modules with standard 3 finder patterns + deterministic payload bits.
 */
export function QrCodeSvg({ value, size = 148 }: { value: string; size?: number }) {
  const N = 21;
  const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic hash from value
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const isReserved = (r: number, c: number) =>
    (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8) || r === 6 || c === 6;

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (isReserved(r, c)) continue;
      seed ^= (r * 31 + c * 17) & 0xff;
      seed = Math.imul(seed, 16777619);
      grid[r][c] = ((seed >>> 0) % 100) < 48;
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${N + 2} ${N + 2}`}
      className="rounded-lg border border-slate-200 bg-white p-1"
      role="img"
      aria-label={`QR Code ${value}`}
    >
      <rect width={N + 2} height={N + 2} fill="#ffffff" />
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#0f172a" /> : null,
        ),
      )}
    </svg>
  );
}
