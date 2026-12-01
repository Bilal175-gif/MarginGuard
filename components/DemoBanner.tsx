import "./DemoBanner.css";

export function DemoBanner() {
  return (
    <div role="status" aria-live="polite" className="mg-demo-banner">
      <div className="mg-demo-banner-inner">
        <span className="mg-demo-banner-dot" aria-hidden="true" />
        <span>Demo data - sample figures, not real transactions</span>
      </div>
    </div>
  );
}
