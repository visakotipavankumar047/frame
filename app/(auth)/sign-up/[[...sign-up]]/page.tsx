import { SignUp } from "@clerk/nextjs";
import { AuthShowcase } from "@/components/frame/auth-showcase";

export const metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <AuthShowcase
      side="right"
      quote="Cinema is the most beautiful fraud in the world."
      author="Jean-Luc Godard"
    >
      <SignUp fallback={<p className="text-secondary" role="status">Loading sign-up…</p>} />
    </AuthShowcase>
  );
}
