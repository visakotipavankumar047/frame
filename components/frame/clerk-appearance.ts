import type { ClerkProvider } from "@clerk/nextjs";
import type { ComponentProps } from "react";

export const clerkAppearance = {
  cssLayerName: "clerk",
  variables: {
    colorPrimary: "var(--accent)",
    colorPrimaryForeground: "var(--on-accent)",
    colorForeground: "var(--foreground)",
    colorMutedForeground: "var(--secondary)",
    colorBorder: "var(--control-border)",
    colorBackground: "var(--surface)",
    colorMuted: "var(--surface-raised)",
    colorInput: "var(--surface-raised)",
    colorInputForeground: "var(--foreground)",
    colorRing: "var(--accent)",
    colorDanger: "var(--error)",
    colorSuccess: "var(--success)",
    colorWarning: "var(--warning)",
    colorModalBackdrop: "var(--overlay)",
    fontFamily: "var(--font-geist-sans), sans-serif",
    fontFamilyButtons: "var(--font-geist-sans), sans-serif",
    fontFamilyMono: "var(--font-geist-mono), monospace",
    borderRadius: "var(--corner-md)",
    spacing: "var(--space-4)",
  },
  elements: {
    rootBox: "frame-clerk-root",
    cardBox: "frame-clerk-shell",
    card: "frame-clerk-card",
    formFieldInput: "frame-input",
    formButtonPrimary: "frame-clerk-primary",
    footerActionLink: "frame-clerk-link",
    navbar: "frame-clerk-nav",
    logoBox: "frame-clerk-logo",
  },
  options: {
    logoImageUrl: "/dark%20wordmark.png",
    logoLinkUrl: "/",
  },
} satisfies ComponentProps<typeof ClerkProvider>["appearance"];
