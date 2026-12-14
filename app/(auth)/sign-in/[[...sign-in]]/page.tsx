import { SignIn } from "@clerk/nextjs";
import { AuthShowcase } from "@/components/frame/auth-showcase";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthShowcase
      side="left"
      quote="Cinema is a matter of what’s in the frame and what’s out."
      author="Martin Scorsese"
    >
      <SignIn fallback={<p className="text-secondary" role="status">Loading sign-in…</p>} />
    </AuthShowcase>
  );
}
