"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/helpers/cn";

export interface TabItem {
  id: string;
  label: string;
  count?: number | string;
  icon?: React.ReactNode;
  /** Makes the tab a navigation link (route-based tabs) instead of a button. */
  href?: string;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  /** Required for button tabs; ignored for link tabs. */
  onChange?: (tabId: string) => void;
  /** Accessible name for the tab list, e.g. "Event sections". */
  label?: string;
  className?: string;
}

/**
 * The one tab bar. Button tabs follow the ARIA tabs pattern (arrow keys,
 * Home/End, roving focus); tabs with `href` render as a nav of links with
 * aria-current, for route-based sections.
 */
export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  label,
  className,
}) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const listRef = useRef<HTMLDivElement & HTMLElement>(null);
  const isNav = tabs.some((t) => t.href);

  // Which edges have hidden tabs; drives the fade + arrow on that side.
  const [overflow, setOverflow] = useState({ start: false, end: false });
  const measure = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const start = el.scrollLeft > 1;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setOverflow((prev) =>
      prev.start === start && prev.end === end ? prev : { start, end },
    );
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, tabs.length]);

  // Keep the selected tab visible. Sets scrollLeft directly rather than
  // scrollIntoView, which would also scroll the page vertically.
  useEffect(() => {
    const el = listRef.current;
    const active = el?.querySelector<HTMLElement>(
      '[aria-selected="true"], [aria-current="page"]',
    );
    if (!el || !active) return;
    const pad = 32; // clear the edge fade
    const left = active.offsetLeft - el.offsetLeft;
    const right = left + active.offsetWidth;
    if (left - pad < el.scrollLeft) {
      el.scrollTo({ left: Math.max(0, left - pad), behavior: "smooth" });
    } else if (right + pad > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: right + pad - el.clientWidth, behavior: "smooth" });
    }
  }, [activeTab]);

  const scrollBy = (dir: 1 | -1) => {
    const el = listRef.current;
    if (el)
      el.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: "smooth" });
  };

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : e.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange?.(tabs[next].id);
  };

  const content = (tab: TabItem, isActive: boolean) => (
    <>
      {tab.icon && (
        <span className="flex h-4 w-4 items-center justify-center">
          {tab.icon}
        </span>
      )}
      <span>{tab.label}</span>
      {tab.count !== undefined && (
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 font-mono text-2xs",
            isActive
              ? "bg-primary-soft text-primary-text"
              : "bg-muted-strong text-fg-secondary",
          )}
        >
          {tab.count}
        </span>
      )}
    </>
  );

  const itemClass = (isActive: boolean) =>
    cn(
      "flex min-h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
      isActive
        ? "bg-surface text-primary-text shadow-sm"
        : "text-fg-secondary hover:text-fg",
    );

  const listClass = cn(
    "no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1",
    className,
  );

  // Fade only the edges that have more tabs behind them.
  const fade = 28;
  const maskImage =
    overflow.start || overflow.end
      ? `linear-gradient(to right, ${overflow.start ? "transparent" : "black"}, black ${overflow.start ? fade : 0}px, black calc(100% - ${overflow.end ? fade : 0}px), ${overflow.end ? "transparent" : "black"})`
      : undefined;
  const listStyle = { maskImage, WebkitMaskImage: maskImage };

  // Pointer affordance for mouse users; keyboard users move with arrow keys
  // (the focused tab scrolls into view), so these stay out of the tab order.
  const arrow = (dir: 1 | -1) => {
    const show = dir === 1 ? overflow.end : overflow.start;
    if (!show) return null;
    const Icon = dir === 1 ? ChevronRight : ChevronLeft;
    return (
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => scrollBy(dir)}
        className={cn(
          "absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-fg-secondary shadow-sm transition-colors hover:text-fg",
          dir === 1 ? "-right-2" : "-left-2",
        )}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  };

  if (isNav) {
    return (
      <div className="relative w-fit max-w-full">
        {arrow(-1)}
        <nav
          ref={listRef}
          aria-label={label}
          onScroll={measure}
          style={listStyle}
          className={cn(listClass, "w-fit")}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Link
                key={tab.id}
                href={tab.href ?? "#"}
                aria-current={isActive ? "page" : undefined}
                className={itemClass(isActive)}
              >
                {content(tab, isActive)}
              </Link>
            );
          })}
        </nav>
        {arrow(1)}
      </div>
    );
  }

  return (
    <div className="relative max-w-full">
      {arrow(-1)}
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onScroll={measure}
        style={listStyle}
        className={listClass}
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange?.(tab.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={itemClass(isActive)}
            >
              {content(tab, isActive)}
            </button>
          );
        })}
      </div>
      {arrow(1)}
    </div>
  );
};
