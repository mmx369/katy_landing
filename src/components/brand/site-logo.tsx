import Image from "next/image";
import Link from "next/link";

interface SiteLogoProps {
  linked?: boolean;
  eager?: boolean;
  onNavigate?: () => void;
  className?: string;
  size?: "xs" | "sm" | "md";
  variant?: "mark" | "full";
  /** Accessible name of the home link; required whenever the logo is linked. */
  label?: string;
  href?: string;
}

const dimensions = {
  mark: {
    xs: { width: 36, height: 37 },
    sm: { width: 44, height: 45 },
    md: { width: 54, height: 55 },
  },
  full: {
    xs: { width: 132, height: 30 },
    sm: { width: 158, height: 36 },
    md: { width: 184, height: 42 },
  },
} as const;

const srcMap = {
  mark: "/logo-decode-mark.png",
  full: "/logo-decode-full.png",
} as const;

export function SiteLogo({
  linked = true,
  eager = false,
  onNavigate,
  className,
  size = "md",
  variant = "full",
  label = "Decode",
  href = "/",
}: SiteLogoProps) {
  const { width, height } = dimensions[variant][size];

  const content = (
    <Image
      src={srcMap[variant]}
      alt="Decode"
      width={width}
      height={height}
      className={`inline-block h-auto max-w-none ${className ?? ""}`}
      style={{ width: `${width}px` }}
      loading={eager ? "eager" : undefined}
    />
  );

  if (!linked) {
    return content;
  }

  return (
    <Link href={href} aria-label={label} onClick={onNavigate}>
      {content}
    </Link>
  );
}
