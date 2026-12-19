import { parseCertList, displayCertCode } from "@/lib/certCodes";

// Small pieces shared by the certification-request list and detail pages:
// the initials avatar, the certification chips and the Yes / No pill.

/** "Priya Sharma" -> "PS"; a single word gives one letter; blank gives "?". */
export function initials(name) {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const text = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return text.toUpperCase() || "?";
}

export function InitialsAvatar({ name, className = "h-9 w-9 text-xs" }) {
  return (
    <span
      aria-hidden="true"
      className={`bg-periwinkle text-brand flex shrink-0 items-center justify-center rounded-full font-semibold ${className}`}
    >
      {initials(name)}
    </span>
  );
}

// Chip colour by certification, so the tracks are easy to tell apart in a
// list. Each product keeps one colour family and its levels get their own
// shade, lighter for 101 and darker for 201:
//   CyberTantra  gold (dark text for contrast)
//   PAM          regal blue (101) -> deep navy (201)
//   EPM          cobalt (101)     -> brand blue (201)
//   IAM          denim
// A level not listed falls back to its product colour, and anything
// unrecognised is plain ink.
const CERT_TONES = {
  PAM101: "bg-regal text-white",
  PAM201: "bg-navy-950 text-white",
  EPM101: "bg-cobalt text-white",
  EPM201: "bg-brand text-white",
};

const PRODUCT_TONES = {
  CT: "bg-gold text-ink",
  PAM: "bg-navy text-white",
  EPM: "bg-brand text-white",
  IAM: "bg-denim text-white",
};

function chipTone(code) {
  const m = /^([A-Z]+)(\d+)/i.exec(String(code));
  if (!m) return "bg-ink text-white";
  const product = m[1].toUpperCase();
  return (
    CERT_TONES[product + m[2]] || PRODUCT_TONES[product] || "bg-ink text-white"
  );
}

/** The certifications field of a request ("PAM 101, EPM 201") as chips. */
export function CertChips({ value }) {
  const codes = parseCertList(value);
  if (codes.length === 0) return <span className="text-slate-soft">—</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {codes.map((code) => (
        <span
          key={code}
          className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${chipTone(code)}`}
        >
          {displayCertCode(code)}
        </span>
      ))}
    </span>
  );
}

/**
 * A form answer that starts with Yes or No, as a coloured pill. The full
 * answer is kept ("Yes — using PAM"); anything else is a neutral pill.
 */
export function YesNoPill({ value }) {
  const text = String(value ?? "").trim();
  if (!text) return <span className="text-slate-soft">—</span>;
  const tone = /^yes\b/i.test(text)
    ? "bg-green-100 text-green-800"
    : /^no\b/i.test(text)
      ? "bg-mist text-shuttle"
      : "bg-periwinkle text-brand";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}
    >
      {text}
    </span>
  );
}
