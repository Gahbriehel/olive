"use client";

import React, { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Trophy } from "lucide-react";
import { webService } from "@/services/api";
import { PublicLeaderboardView } from "@/components/public-leaderboard-view";

export default function EventLeaderboardPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = use(params);

  const { data: event } = useQuery({
    queryKey: ["eventDetail", eventId],
    queryFn: () => webService.getEventById(eventId),
    enabled: Boolean(eventId),
  });

  // Events without games (anniversary, convention, worship concert…) have no standings.
  if (event && (event.games ?? 0) === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-white/5 text-slate-400 flex items-center justify-center mx-auto">
          <Trophy className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-white">No Standings</h1>
        <p className="text-sm text-slate-400">
          This event doesn&apos;t have games, so there are no standings to show.
        </p>
        <Link
          href={`/events/${eventId}`}
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-slate-800 text-white font-semibold text-sm hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Event</span>
        </Link>
      </div>
    );
  }

  return <PublicLeaderboardView eventId={eventId} event={event} />;
}
