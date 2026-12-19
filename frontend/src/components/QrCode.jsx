import { useMemo } from "react";
import qrcode from "qrcode-generator";

// Real, scannable QR code drawn as SVG (value is encoded locally, nothing is sent anywhere).
export default function QrCode({ value, size = 150 }) {
  const { n, cells } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    const out = [];
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) out.push([c, r]);
    return { n: count, cells: out };
  }, [value]);

  return (
    <svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={`QR code for ${value}`} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#151b2e" />)}
    </svg>
  );
}
