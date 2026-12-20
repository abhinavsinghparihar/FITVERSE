"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { resolveBackendConfig } from "@/lib/universal/adapter";
import { CognitoAuth } from "@/lib/universal/auth";

/** Landing page for the Cognito Hosted UI redirect. */
export function AuthCallback() {
  const router = useRouter();
  const [message, setMessage] = useState("Signing you in…");

  useEffect(() => {
    const config = resolveBackendConfig(
      {
        NEXT_PUBLIC_FITVERSE_BACKEND: process.env.NEXT_PUBLIC_FITVERSE_BACKEND,
        NEXT_PUBLIC_FITVERSE_API_URL: process.env.NEXT_PUBLIC_FITVERSE_API_URL,
        NEXT_PUBLIC_COGNITO_DOMAIN: process.env.NEXT_PUBLIC_COGNITO_DOMAIN,
        NEXT_PUBLIC_COGNITO_CLIENT_ID: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID,
        NEXT_PUBLIC_COGNITO_REDIRECT_URI: process.env.NEXT_PUBLIC_COGNITO_REDIRECT_URI,
        NEXT_PUBLIC_COGNITO_LOGOUT_URI: process.env.NEXT_PUBLIC_COGNITO_LOGOUT_URI,
      },
      window.location.origin,
    );
    if (config.mode !== "aws" || !config.cognito) {
      setMessage("AWS sign-in is not configured. Returning to your dashboard…");
      router.replace("/dashboard");
      return;
    }
    const auth = new CognitoAuth(config.cognito, window.sessionStorage);
    auth
      .handleCallback(window.location.search)
      .then((session) => {
        if (session) {
          window.location.replace("/dashboard");
        } else {
          setMessage("Sign-in could not be completed. Please try again from the dashboard.");
          window.setTimeout(() => router.replace("/dashboard"), 2500);
        }
      })
      .catch(() => setMessage("Sign-in failed. Please try again."));
  }, [router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6 pt-28">
      <p role="status" className="text-lg font-bold tracking-[-0.02em]">{message}</p>
    </div>
  );
}
