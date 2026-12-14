import Image from "next/image";

export const brand = {
  name: "FRAME",
  tagline: "Cinema, curated for you.",
};

export function Logo({
  variant = "dark",
  compact = false,
}: {
  variant?: "dark" | "light" | "mono";
  compact?: boolean;
}) {
  return (
    <span
      role="img"
      aria-label={brand.name}
      className="frame-logo"
      data-variant={variant}
      data-compact={compact || undefined}
    />
  );
}

export function BrandIcon() {
  return (
    <Image src="/icon.svg" alt={brand.name} width={64} height={64} className="block" />
  );
}
