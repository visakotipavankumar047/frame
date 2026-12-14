import { UserButton, UserProfile } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";

export const metadata = { title: "Your account" };

export default function AccountPage() {
  return <Suspense fallback={<p role="status">Loading your account…</p>}><Account /></Suspense>;
}

async function Account() {
  await auth.protect();
  return (
    <section aria-labelledby="account-heading" className="mx-auto w-full max-w-4xl min-w-0 py-12 sm:py-20">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 id="account-heading" className="text-heading-2">Your account</h1>
        <UserButton userProfileMode="navigation" userProfileUrl="/account" />
      </div>
      <UserProfile path="/account" routing="path" />
    </section>
  );
}
