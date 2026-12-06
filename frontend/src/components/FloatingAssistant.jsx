// Floating assistant launcher from the design. Visual only for now (no chat backend yet).
export default function FloatingAssistant() {
  return (
    <button type="button" className="fs-assistant" aria-label="Assistant (coming soon)" title="Assistant — coming soon">
      <i className="bi bi-robot" />
    </button>
  );
}
