export default function JarvisLogo({ size = "md", variant = "badge", className = "" }) {
  if (variant === "icon") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className || "h-[18px] w-[18px]"}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        <path
          d="M12 3V5.5M12 18.5V21M3 12H5.5M18.5 12H21"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const box =
    size === "lg"
      ? "h-12 w-12 rounded-xl"
      : size === "sm"
        ? "h-8 w-8 rounded-lg"
        : "h-9 w-9 rounded-lg";
  const svgSize = size === "lg" ? 26 : size === "sm" ? 18 : 20;

  return (
    <span
      className={`flex ${box} shrink-0 items-center justify-center bg-forest-600 text-white ${className}`}
      aria-hidden="true"
    >
      <svg width={svgSize} height={svgSize} viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="10.5" stroke="currentColor" strokeWidth="1.9" opacity="0.9" />
        <circle cx="14" cy="14" r="5.5" stroke="#E8B8A2" strokeWidth="1.9" />
        <circle cx="14" cy="14" r="2" fill="currentColor" />
        <path
          d="M14 2.5V6M14 22V25.5M2.5 14H6M22 14H25.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
