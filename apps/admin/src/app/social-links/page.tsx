"use client";

import React, { useState } from "react";
import { Edit2, Plus, Share2, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { QueryState } from "@/components/ui/QueryState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmActionModal } from "@/components/modals/ConfirmActionModal";
import { useSocialLinks } from "@/hooks/useSocialLinks";
import {
  SOCIAL_PLATFORMS,
  SOCIAL_PLATFORM_LABELS,
  SocialLink,
} from "@/models/social-link";
import { SocialLinkFormModal } from "./_components/SocialLinkFormModal";

type FormState = { open: boolean; item: SocialLink | null };

export default function SocialLinksPage() {
  const {
    links,
    isLoading,
    isError,
    error,
    refetch,
    createLink,
    updateLink,
    deleteLink,
    isDeleting,
  } = useSocialLinks();

  const [form, setForm] = useState<FormState>({ open: false, item: null });
  const [deleting, setDeleting] = useState<SocialLink | null>(null);
  const openAdd = () => setForm({ open: true, item: null });
  const allUsed = links.length >= SOCIAL_PLATFORMS.length;

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <PageHeader
        title="Social Links"
        description="The church's social pages, shown to members in the app. Adding one can notify members."
        icon={Share2}
        actions={
          <ListToolbar
            create={{
              label: "Add Link",
              onClick: openAdd,
              icon: <Plus className="h-4 w-4" />,
              show: !allUsed,
            }}
            actions={[{ title: "Refresh", fn: () => refetch() }]}
          />
        }
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        isEmpty={links.length === 0}
        resource="social links"
        loading={<Skeleton className="h-48 w-full" />}
        empty={
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <p className="max-w-md text-sm text-fg-muted">
              No social links yet. Add one and it appears in the member app.
            </p>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openAdd}>
              Add Link
            </Button>
          </div>
        }
      >
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-fg-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Platform</th>
                <th className="px-4 py-3 font-semibold">Handle</th>
                <th className="px-4 py-3 font-semibold">Link</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {links.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-fg">
                    {SOCIAL_PLATFORM_LABELS[l.platform] ?? l.platform}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-fg-muted">
                    {l.handle || "—"}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3">
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-text underline"
                    >
                      {l.url}
                    </a>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${l.platform} link`}
                      onClick={() => setForm({ open: true, item: l })}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${l.platform} link`}
                      onClick={() => setDeleting(l)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </QueryState>

      {form.open && (
        <SocialLinkFormModal
          key={form.item?.id ?? "new"}
          link={form.item}
          usedPlatforms={links.map((l) => l.platform)}
          onClose={() => setForm({ open: false, item: null })}
          onSubmit={async (payload) => {
            if (form.item) {
              await updateLink({
                id: form.item.id,
                payload: { url: payload.url, handle: payload.handle },
              });
            } else {
              await createLink(payload);
            }
          }}
        />
      )}

      <ConfirmActionModal
        display={Boolean(deleting)}
        close={() => setDeleting(null)}
        title="Delete this link?"
        description="It disappears from the member app. This cannot be undone."
        confirmLabel="Delete link"
        loading={isDeleting}
        fn={async () => {
          if (deleting) await deleteLink(deleting.id);
        }}
      />
    </div>
  );
}
