export default function LumenLoader({ message = 'Loading LUMEN…' }) {
  return (
    <div className="lumen-loader-wrap" role="status" aria-live="polite">
      <div className="lumen-loader-chip" aria-hidden="true">
        <span className="lumen-loader-ring" />
        <img
          src="/lumen-official-logo.png"
          alt=""
          className="logo-official-img loader-logo-img"
          decoding="async"
        />
      </div>
      <span>{message}</span>
    </div>
  );
}
