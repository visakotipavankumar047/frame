import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware({
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
  jwtKey: process.env.CLERK_JWT_KEY,
});

export const config = {
  matcher: ["/", "/discover", "/explore", "/library", "/films/:path*", "/account/:path*", "/sign-in/:path*", "/sign-up/:path*", "/api/library"],
};
