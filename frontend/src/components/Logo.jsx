// public/assets/logo.png is the icon only, so the wordmark is real text next to it.
export default function Logo({ height = 38 }) {
  return (
    <span className="d-inline-flex align-items-center" style={{ gap: Math.round(height * 0.25) }}>
      <img
        src="/assets/logo.png"
        alt=""
        height={height}
        style={{ display: "block", height, width: "auto" }}
      />
      <span className="fd-logo-text" style={{ fontSize: Math.round(height * 0.5), lineHeight: 1 }}>
        <span className="fd-yellow">Flash</span>Desk
      </span>
    </span>
  );
}
