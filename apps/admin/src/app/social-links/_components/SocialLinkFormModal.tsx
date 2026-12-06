"use client";

import React from "react";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Input } from "@/components/FormElements/Input";
import { Select } from "@/components/FormElements/Select";
import { Switch } from "@/components/FormElements/Switch";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  SOCIAL_PLATFORMS,
  SOCIAL_PLATFORM_LABELS,
  SocialLink,
  SocialLinkPayload,
  SocialPlatform,
} from "@/models/social-link";

const schema = yup.object({
  platform: yup
    .mixed<SocialPlatform>()
    .oneOf([...SOCIAL_PLATFORMS])
    .required("Choose a platform"),
  url: yup
    .string()
    .trim()
    .required("URL is required")
    .max(500, "At most 500 characters")
    .matches(/^https:\/\/\S+$/, "Must be a full https:// link"),
  handle: yup.string().trim().max(100, "At most 100 characters").default(""),
  notify: yup.boolean().required().default(true),
});
type Values = yup.InferType<typeof schema>;

interface Props {
  link: SocialLink | null;
  /** Platforms that already have a link (one per platform). */
  usedPlatforms: SocialPlatform[];
  onClose: () => void;
  onSubmit: (payload: SocialLinkPayload) => Promise<void>;
}

/** Mounted only while open, so defaults are fresh for each record. */
export const SocialLinkFormModal: React.FC<Props> = ({
  link,
  usedPlatforms,
  onClose,
  onSubmit,
}) => {
  const isEdit = Boolean(link);
  const available = SOCIAL_PLATFORMS.filter((p) => !usedPlatforms.includes(p));
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: yupResolver(schema),
    mode: "onTouched",
    defaultValues: {
      platform: link?.platform ?? available[0],
      url: link?.url ?? "",
      handle: link?.handle ?? "",
      notify: true,
    },
  });
  const formId = "social-link-form";

  const submit = handleSubmit(async (v) => {
    try {
      await onSubmit({
        platform: v.platform,
        url: v.url.trim(),
        handle: v.handle?.trim() || undefined,
        notify: isEdit ? undefined : v.notify,
      });
      onClose();
    } catch {
      // API errors are toasted by the API client; keep the form open.
    }
  });

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isEdit ? "Edit social link" : "Add social link"}
      description="Shown to members in the app under “Find us online”."
      footerStart={
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
      }
      footer={
        <Button type="submit" form={formId} loading={formState.isSubmitting}>
          {isEdit ? "Save changes" : "Add link"}
        </Button>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="space-y-5">
        <Controller
          name="platform"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <Select
              {...field}
              label="Platform"
              required
              disabled={isEdit}
              error={error?.message}
            >
              {(isEdit && link ? [link.platform] : available).map((p) => (
                <option key={p} value={p}>
                  {SOCIAL_PLATFORM_LABELS[p]}
                </option>
              ))}
            </Select>
          )}
        />
        <Controller
          name="url"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <Input
              {...field}
              label="Link"
              required
              placeholder="https://instagram.com/abwoghq"
              maxLength={500}
              error={error?.message}
            />
          )}
        />
        <Controller
          name="handle"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <Input
              {...field}
              value={field.value ?? ""}
              label="Handle"
              placeholder="@abwoghq"
              maxLength={100}
              error={error?.message}
              hint="Optional, for example @abwoghq. Read out by screen readers."
            />
          )}
        />
        {!isEdit && (
          <Controller
            name="notify"
            control={control}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                color="emerald"
                label="Notify members"
                description="Sends a push to everyone subscribed to Faith Boosts: “We’re on this platform. Follow us.”"
              />
            )}
          />
        )}
      </form>
    </Modal>
  );
};
