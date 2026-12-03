"use client";

import React, { useState } from "react";
import { RefreshCw, Check } from "lucide-react";
import { cn } from "@/helpers/cn";

export interface RefreshButtonProps {
  onRefetch?: () => void | Promise<unknown>;
  className?: string;
  variant?: "outline" | "primary" | "secondary" | "white" | "danger" | "ghost";
  size?: "sm" | "md" | "lg" | "icon";
  showText?: boolean;
  text?: string;
}

export const RefreshButton: React.FC<RefreshButtonProps> = ({
  onRefetch,
  className,
  showText = false,
  text = "Refresh",
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);

  if (!onRefetch) return null;

  const handleClick = async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    const startTime = Date.now();

    try {
      await onRefetch();
    } catch (error) {
      console.error("Refetch error:", error);
    } finally {
      const elapsed = Date.now() - startTime;
      const minDuration = 600; // guarantee visible spinning feedback
      const delay = Math.max(0, minDuration - elapsed);

      setTimeout(() => {
        setIsRefreshing(false);
        setJustRefreshed(true);
        setTimeout(() => setJustRefreshed(false), 1500);
      }, delay);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isRefreshing}
      className={cn(
        "inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-border-control bg-surface text-fg-secondary transition-colors hover:bg-subtle hover:text-fg cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed",
        showText ? "px-4 gap-2 text-sm font-medium" : "w-10 p-0",
        className,
      )}
      title={isRefreshing ? "Refreshing data..." : "Refresh Data"}
    >
      {justRefreshed ? (
        <Check className="w-4 h-4 text-success-text shrink-0" />
      ) : (
        <RefreshCw
          className={`w-4 h-4 shrink-0 transition-transform ${
            isRefreshing ? "animate-spin text-primary-text" : ""
          }`}
        />
      )}
      {showText && (
        <span>
          {isRefreshing ? "Refreshing..." : justRefreshed ? "Updated!" : text}
        </span>
      )}
    </button>
  );
};
