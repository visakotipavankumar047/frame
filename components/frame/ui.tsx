import Image, { type ImageProps } from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Button({
  variant = "primary",
  type = "button",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "ghost" }) {
  return <button {...props} type={type} className={`frame-button ${className ?? ""}`} data-variant={variant} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={`frame-input ${className ?? ""}`} />;
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "accent" | "success" | "error" | "warning" | "information";
  children: ReactNode;
}) {
  return <span className="frame-badge" data-tone={tone}>{children}</span>;
}

export function MovieCard({
  title,
  year,
  description,
  image,
  ratio = "poster",
  action,
  href,
  onOpen,
}: {
  title: string;
  year: string;
  description: string;
  image: Pick<ImageProps, "src" | "alt" | "sizes">;
  ratio?: "poster" | "backdrop";
  action?: ReactNode;
  href?: string;
  onOpen?: () => void;
}) {
  return (
    <article className="frame-movie-card min-w-0">
      <div className="frame-movie-media" data-ratio={ratio}>
        <Image src={image.src} alt={image.alt} sizes={image.sizes} fill unoptimized />
        {href ? (
          <Link href={href} className="frame-movie-open" aria-label={`Explore ${title}`} />
        ) : (
          onOpen && <button type="button" className="frame-movie-open" aria-label={`Explore ${title}`} onClick={onOpen} />
        )}
        {action && <div className="frame-movie-action">{action}</div>}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="text-heading-4">{title}</h3>
        <span className="font-mono text-caption text-secondary">{year}</span>
      </div>
      <p className="text-body-sm text-secondary">{description}</p>
    </article>
  );
}
