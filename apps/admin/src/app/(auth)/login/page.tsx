"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { loginUser } from "@/store/slices/authSlice";
import { getDefaultRouteForUser } from "@/utils/rbac";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";
import { Spinner } from "@/components/ui/Spinner";

/** Shown after a successful reset redirects here with `?reset=1`. */
function PasswordResetBanner() {
  const searchParams = useSearchParams();
  if (searchParams.get("reset") !== "1") return null;
  return (
    <div
      role="status"
      className="mb-6 p-4 rounded-lg bg-success-soft border border-success-border flex items-start gap-3 text-success-text text-xs"
    >
      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      <span>Password updated. Please log in with your new password.</span>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    try {
      const res = await login({ email, password });
      if (loginUser.fulfilled.match(res)) {
        const defaultRoute = getDefaultRouteForUser(res.payload.user);
        router.push(defaultRoute);
      } else if (loginUser.rejected.match(res)) {
        setLocalError((res.payload as string) || "Invalid email or password");
      }
    } catch {
      setLocalError("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <AuthCardLayout
      title="Abwog Admin"
      subtitle="Sign in to access event management & attendance controls"
    >
      <Suspense fallback={null}>
        <PasswordResetBanner />
      </Suspense>

      {/* Error Alert */}
      {(localError || error) && (
        <div className="mb-6 p-4 rounded-lg bg-danger-soft border border-danger-border flex items-start gap-3 text-danger-text text-xs">
          <AlertCircle className="w-4 h-4 text-danger-text shrink-0 mt-0.5" />
          <span>{localError || error}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-medium text-fg-secondary mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-fg-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@olive.church"
              required
              className="w-full bg-surface border border-border-control focus:border-primary focus:ring-2 focus:ring-primary/30 rounded-lg py-2.5 pl-10 pr-4 text-base sm:text-sm text-fg placeholder:text-fg-subtle focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-fg-secondary mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-fg-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full bg-surface border border-border-control focus:border-primary focus:ring-2 focus:ring-primary/30 rounded-lg py-2.5 pl-10 pr-10 text-base sm:text-sm text-fg placeholder:text-fg-subtle focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg-secondary transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
          <div className="mt-2 text-right">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary-text hover:underline transition-colors"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full px-4 bg-primary hover:bg-primary-hover text-white font-medium text-sm rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 group disabled:opacity-50 cursor-pointer h-11"
        >
          {isLoading ? (
            <Spinner size="sm" className="text-white" />
          ) : (
            <>
              <span>Sign In to Dashboard</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>
    </AuthCardLayout>
  );
}
