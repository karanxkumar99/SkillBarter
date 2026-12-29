import Link from "next/link";

export default function BrandLogo({ href = "/", inverted = false, size = "md" }) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const textSize = size === "sm" ? "text-[15px]" : "text-[17px]";

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex ${iconSize} items-center justify-center rounded-lg transition-transform duration-150 ${
          inverted ? "bg-white text-forest-700" : "bg-forest-600 text-white"
        }`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 9H17.5L13.5 5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 15H6.5L10.5 19"
            stroke={inverted ? "#C25E3A" : "#E8B8A2"}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={`font-display ${textSize} font-bold tracking-tight ${
          inverted ? "text-white" : "text-ink"
        }`}
      >
        Skill<span className={inverted ? "text-terra-200" : "text-forest-600"}>Barter</span>
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
