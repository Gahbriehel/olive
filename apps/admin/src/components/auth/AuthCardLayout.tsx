import React from "react";
import Image from "next/image";

interface AuthCardLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/** Shared card shell for the public auth pages (login, forgot and reset password). Follows the app theme. */
export function AuthCardLayout({
  title,
  subtitle,
  children,
}: AuthCardLayoutProps) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-app p-4">
      {/* Soft ambient tint behind the card */}
      <div className="pointer-events-none absolute left-1/2 top-1/4 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-lg">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/icon-gold.png"
            alt="Abwog logo"
            width={56}
            height={46}
            className="mb-4 h-auto w-14"
            priority
          />
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-xs text-fg-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
