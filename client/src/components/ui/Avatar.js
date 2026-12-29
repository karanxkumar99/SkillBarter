import { getInitials } from "@/utils/validators";
import { resolveMediaUrl } from "@/services/api";

const TONE_CLASSES = [
  "bg-forest-100 text-forest-700",
  "bg-terra-100 text-terra-700",
  "bg-slateTeal-100 text-slateTeal-700",
  "bg-ochre-100 text-ochre-700",
  "bg-paper-muted text-ink",
];

function getToneIndex(name = "") {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return sum % TONE_CLASSES.length;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
  "2xl": "h-20 w-20 text-xl",
};

export default function Avatar({ name, src, size = "md", className = "" }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const resolvedSrc = resolveMediaUrl(src);
  if (resolvedSrc) {
    return (
      <img
        src={resolvedSrc}
        alt={name || "Student avatar"}
        className={`${sizeClass} rounded-full object-cover border border-line shrink-0 ${className}`}
      />
    );
  }
  const tone = TONE_CLASSES[getToneIndex(name)];
  return (
    <div
      className={`${sizeClass} ${tone} inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold select-none border border-black/5 ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
