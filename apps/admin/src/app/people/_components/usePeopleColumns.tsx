"use client";

import { useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/Badge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FollowUpStatusBadge } from "@/components/ui/FollowUpStatusBadge";
import { ActionsList, type ActionItem } from "@/components/ui/ActionsList";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { getInitials, capitalizeWords } from "@/utils/formatters";
import { TruncatedTextWithCopy } from "@/helpers/TruncatedTextWithCopy";
import { padNumberWithZeros } from "@/helpers/padNumberWithZeros";
import { IPerson } from "@/models/person";

interface Options {
  page: number;
  limit: number;
  isSuperAdmin: boolean;
  canPromote?: boolean;
  isFollowUpFilterActive?: boolean;
  onView: (person: IPerson) => void;
  onEdit: (person: IPerson) => void;
  onDelete?: (person: IPerson) => void;
  onPromote?: (person: IPerson) => void;
  onFollowUp?: (person: IPerson) => void;
  onLogCheckIn?: (person: IPerson) => void;
  onScheduleCare?: (person: IPerson) => void;
}

/** Column definitions for the people directory table. */
export function usePeopleColumns({
  page,
  limit,
  isSuperAdmin,
  canPromote = false,
  isFollowUpFilterActive = false,
  onView,
  onEdit,
  onDelete,
  onPromote,
  onFollowUp,
  onLogCheckIn,
  onScheduleCare,
}: Options) {
  return useMemo<ColumnDef<IPerson>[]>(
    () => [
      {
        id: "s/n",
        header: "S/N",
        accessorFn: (_, rowIndex) =>
          padNumberWithZeros((page - 1) * limit + rowIndex + 1),
      },
      {
        accessorKey: "name",
        header: "Person",
        cell: ({ row }) => {
          const person = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary text-white font-semibold text-xs flex items-center justify-center shrink-0 shadow-xs">
                {getInitials(person.name)}
              </div>
              <div>
                <p className="whitespace-nowrap font-medium text-fg">
                  {capitalizeWords(person.name)}
                </p>
                {person.departments && person.departments.length > 0 && (
                  <p className="text-2xs text-fg-muted font-medium">
                    {person.departments.map((d) => d.name).join(", ")}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "email",
        header: "Contact Info",
        cell: ({ row }) => (
          <div>
            <TruncatedTextWithCopy
              text={row.original.email}
              maxLength={28}
              textClassName="font-medium text-fg"
            />
            <p className="text-2xs text-fg-muted">{row.original.phone}</p>
          </div>
        ),
      },
      {
        accessorKey: "gender",
        header: "Gender / DOB",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.gender}</p>
            <p className="text-2xs text-fg-muted">DOB: {row.original.dob}</p>
          </div>
        ),
      },
      {
        accessorKey: "membershipStatus",
        header: "Membership",
        cell: ({ row }) => (
          <StatusBadge status={row.original.membershipStatus} size="sm" />
        ),
      },
      {
        accessorKey: "followUpStatus",
        header: "Follow-up",
        cell: ({ row }) => {
          const person = row.original;
          const isVisitor =
            person.rawMembershipStatus === "VISITOR" ||
            person.membershipStatus === "Visitor";

          // Follow-up is strictly for visitors (or converted guests)
          if (!isVisitor && person.followUpStatus !== "CONVERTED") {
            return <span className="text-fg-subtle select-none">—</span>;
          }

          const rawStatus =
            person.followUpStatus || (isVisitor ? "PENDING" : null);

          if (!rawStatus) {
            return <span className="text-fg-subtle select-none">—</span>;
          }

          const isPending = rawStatus.toUpperCase() === "PENDING";

          return (
            <FollowUpStatusBadge
              status={rawStatus}
              label={isPending ? "Needs Contact" : undefined}
              dot={false}
              size="sm"
            />
          );
        },
      },
      {
        accessorKey: "registrationHistoryCount",
        header: "Events Registered",
        cell: ({ row }) => (
          <span className="font-semibold text-fg-secondary">
            {row.original.registrationHistoryCount} Events
          </span>
        ),
      },
      {
        accessorKey: "lastCheckInAt",
        header: "Pastoral Care",
        cell: ({ row }) => {
          const person = row.original;
          if (person.hasPendingCheckIn) {
            return (
              <Badge variant="amber" size="sm" dot>
                Care Scheduled
              </Badge>
            );
          }
          if (person.lastCheckInAt) {
            return (
              <div>
                <span className="text-2xs font-medium text-fg">
                  {new Date(person.lastCheckInAt).toLocaleDateString(
                    undefined,
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    },
                  )}
                </span>
                <p className="text-2xs text-fg-muted">Last check-in</p>
              </div>
            );
          }
          return <span className="text-fg-subtle select-none">—</span>;
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const person = row.original;
          const isVisitor =
            person.rawMembershipStatus === "VISITOR" ||
            person.membershipStatus === "Visitor";

          const actions: ActionItem[] = [
            {
              title: "View Details",
              fn: () => {
                onView(person);
              },
            },
          ];

          if (onLogCheckIn) {
            actions.push({
              title: "+ Log Check-in",
              fn: () => {
                onLogCheckIn(person);
              },
            });
          }

          if (onScheduleCare) {
            actions.push({
              title: "Flag for Care",
              fn: () => {
                onScheduleCare(person);
              },
            });
          }

          // Follow-up is STRICTLY for visitors
          if (onFollowUp && isVisitor) {
            actions.push({
              title: person.followUpStatus
                ? "Update Follow-up"
                : "Log Follow-up",
              fn: () => {
                onFollowUp(person);
              },
            });
          }

          if (
            canPromote &&
            onPromote &&
            person.rawMembershipStatus !== "PASTOR"
          ) {
            actions.push({
              title: isVisitor ? "Promote to Member" : "Promote Person",
              fn: () => {
                onPromote(person);
              },
            });
          }

          if (isSuperAdmin) {
            actions.push({
              title: "Edit Profile",
              fn: () => {
                onEdit(person);
              },
            });

            if (onDelete) {
              actions.push({
                title: "Delete Person",
                fn: () => {
                  onDelete(person);
                },
                destructive: true,
              });
            }
          }

          return (
            <div className="flex items-center justify-end gap-1.5">
              {isFollowUpFilterActive &&
                isVisitor &&
                person.phone &&
                person.phone !== "N/A" && (
                  <WhatsAppButton
                    personId={person.id}
                    purpose="VISITOR_FOLLOW_UP"
                    size="sm"
                    label="WhatsApp"
                  />
                )}
              <ActionsList actions={actions} />
            </div>
          );
        },
      },
    ],
    [
      page,
      limit,
      isSuperAdmin,
      canPromote,
      isFollowUpFilterActive,
      onView,
      onEdit,
      onDelete,
      onPromote,
      onFollowUp,
      onLogCheckIn,
      onScheduleCare,
    ],
  );
}
