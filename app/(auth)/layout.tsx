import { ClerkFailed, ClerkProvider } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/frame/brand";
import { clerkAppearance } from "@/components/frame/clerk-appearance";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="frame-container flex flex-1 flex-col">
      <header className="flex min-h-20 items-center justify-between gap-4 border-b border-border">
        <Link href="/" aria-label="FRAME home"><Logo compact /></Link>
        <Link href="/#discover" className="frame-button" data-variant="ghost">Back to films</Link>
      </header>
      <main className="flex w-full flex-1 flex-col">
        <Suspense fallback={<p className="text-secondary" role="status">Loading account tools…</p>}>
          <ClerkProvider
            appearance={clerkAppearance}
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            signInFallbackRedirectUrl="/"
            signUpFallbackRedirectUrl="/"
            afterSignOutUrl="/"
          >
            <ClerkFailed><p className="text-error" role="alert">Couldn’t load account tools. Refresh the page to try again.</p></ClerkFailed>
            {children}
          </ClerkProvider>
        </Suspense>
      </main>
    </div>
  );
}
