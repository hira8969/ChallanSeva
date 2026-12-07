import { Link } from "react-router-dom";

export default function Logo({ className = "h-10", onDark = false, withText = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="ChallanSEVA.org home" data-testid="brand-logo">
      <span className={onDark ? "inline-flex items-center bg-white rounded-[8px] px-2 py-1" : "inline-flex items-center"}>
        <img
          src="/logo.webp"
          alt="ChallanSEVA.org logo — scales of justice, road and assisting figure"
          className={className}
          width="190"
          height="48"
          decoding="async"
        />
      </span>
    </Link>
  );
}
