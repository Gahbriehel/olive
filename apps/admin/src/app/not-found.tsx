"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Compass,
  ArrowLeft,
  LayoutDashboard,
  Calendar,
  Ticket,
  QrCode,
  ShieldAlert,
  ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";

export default function AdminNotFound() {
  const router = useRouter();

  const quickLinks = [
    {
      href: "/dashboard",
      title: "Dashboard",
      description: "Overview & key platform stats",
      icon: LayoutDashboard,
    },
    {
      href: "/events",
      title: "Events",
      description: "Manage upcoming & live events",
      icon: Calendar,
    },
    {
      href: "/registrations",
      title: "Registrations",
      description: "Manage attendee list & passes",
      icon: Ticket,
    },
    {
      href: "/attendance",
      title: "Attendance Check-In",
      description: "Live QR scanner & check-ins",
      icon: QrCode,
    },
  ];

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto bg-app text-fg flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-3xl text-center space-y-8"
      >
        {/* Visual Badge & 404 Hero Header */}
        <div className="relative inline-block">
          <div className="relative flex flex-col items-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-primary-soft border border-primary-border text-primary-text flex items-center justify-center mb-4">
              <Compass className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft border border-primary-border text-primary-text text-xs font-semibold uppercase tracking-wider mb-2">
              <ShieldAlert className="w-3.5 h-3.5" />
              Error 404 • Resource Not Found
            </span>

            <h1 className="text-6xl sm:text-8xl font-semibold tracking-tight text-fg">
              404
            </h1>
          </div>
        </div>

        {/* Title & Description */}
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-xl sm:text-2xl font-semibold text-fg tracking-tight">
            Admin Page Not Found
          </h2>
          <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
            The route you are trying to access does not exist, has been moved,
            or your role privileges restrict access to this page.
          </p>
        </div>

        {/* Primary CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white font-medium text-sm transition-colors shadow-xs active:scale-[0.98]"
          >
            <LayoutDashboard className="w-4 h-4" />
            Return to Dashboard
          </Link>
          <button
            onClick={() => router.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-surface border border-border hover:bg-subtle text-fg-secondary font-medium text-sm transition-colors active:scale-[0.98]"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous Page
          </button>
        </div>

        {/* Quick Navigation Cards */}
        <div className="pt-4 border-t border-border">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle mb-4 text-left">
            Quick Navigation Links
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group p-4 rounded-xl bg-surface/90 border border-border hover:border-primary-border hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-primary-soft text-primary-text flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <ChevronRight className="w-4 h-4 text-fg-subtle group-hover:text-primary-text group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-fg group-hover:text-primary-text transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-2xs text-fg-muted mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Footer Hint */}
        <div className="p-3.5 rounded-lg bg-subtle border border-border text-fg-muted text-2xs flex items-center justify-center gap-2">
          <ShieldAlert className="w-4 h-4 text-primary-text shrink-0" />
          <span>
            If you believe this is a permission error, contact your Church Super
            Admin.
          </span>
        </div>
      </motion.div>
    </div>
  );
}
