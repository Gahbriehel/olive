"use client";

import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { usePerson } from "@/hooks/usePeople";
import { Input } from "@/components/FormElements/Input";
import { Select, type ISelect } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { FormFooter } from "@/components/ui/FormFooter";
import { useUnsavedChangesGuard } from "@/components/ui/UnsavedChanges";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getInitials } from "@/utils/formatters";
import {
  IPerson,
  IPersonPayload,
  IUpdatePersonPayload,
  ApiGender,
  ApiMembershipStatus,
  reverseMembershipMap,
} from "@/models/person";
import {
  personSchema,
  type PersonFormValues,
} from "@/components/Forms/schemas/personSchema";

export type { PersonFormValues };

interface PersonFormBaseProps {
  onCancel: () => void;
  isLoading?: boolean;
}

export interface CreatePersonFormProps extends PersonFormBaseProps {
  initialValues?: undefined;
  onSubmit: (payload: IPersonPayload) => void | Promise<void>;
}

export interface EditPersonFormProps extends PersonFormBaseProps {
  initialValues: IPerson | Partial<IPersonPayload & { id?: string }>;
  /** Cleared optional fields arrive as null so the server erases them. */
  onSubmit: (payload: IUpdatePersonPayload) => void | Promise<void>;
}

export type PersonFormProps = CreatePersonFormProps | EditPersonFormProps;

const GENDER_OPTIONS: ISelect[] = [
  { value: { _id: "MALE" }, label: "Male" },
  { value: { _id: "FEMALE" }, label: "Female" },
  { value: { _id: "OTHER" }, label: "Other" },
];

const MEMBERSHIP_OPTIONS: ISelect[] = [
  { value: { _id: "VISITOR" }, label: "Visitor" },
  { value: { _id: "MEMBER" }, label: "Member" },
  { value: { _id: "WORKER" }, label: "Worker" },
  { value: { _id: "LEADER" }, label: "Leader" },
  { value: { _id: "PASTOR" }, label: "Pastor" },
];

function resolveMembershipStatus(
  initial?: IPerson | Partial<IPersonPayload & { id?: string }>,
): ApiMembershipStatus {
  if (!initial) return "VISITOR";
  const person = initial as IPerson;
  if (person.raw?.membershipStatus) return person.raw.membershipStatus;
  if (person.rawMembershipStatus) return person.rawMembershipStatus;
  if (
    initial.membershipStatus &&
    initial.membershipStatus in reverseMembershipMap
  ) {
    return reverseMembershipMap[
      initial.membershipStatus as keyof typeof reverseMembershipMap
    ];
  }
  if (
    initial.membershipStatus &&
    ["VISITOR", "MEMBER", "WORKER", "LEADER", "PASTOR"].includes(
      initial.membershipStatus,
    )
  ) {
    return initial.membershipStatus as ApiMembershipStatus;
  }
  return "VISITOR";
}

function resolveGender(
  initial?: IPerson | Partial<IPersonPayload & { id?: string }>,
): ApiGender {
  if (!initial) return "MALE";
  const person = initial as IPerson;
  if (person.raw?.gender) return person.raw.gender;
  if (person.rawGender) return person.rawGender;
  if (initial.gender === "Female") return "FEMALE";
  if (initial.gender && ["MALE", "FEMALE", "OTHER"].includes(initial.gender)) {
    return initial.gender as ApiGender;
  }
  return "MALE";
}

function resolveDob(
  initial?: IPerson | Partial<IPersonPayload & { id?: string }>,
): string {
  if (!initial) return "";
  const person = initial as IPerson;
  if (person.raw?.dateOfBirth) {
    return new Date(person.raw.dateOfBirth).toISOString().slice(0, 10);
  }
  if (person.dateOfBirth) return person.dateOfBirth;
  if (person.dob && person.dob !== "N/A") return person.dob;
  return "";
}

export const PersonForm: React.FC<PersonFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const isEditing = Boolean(
    initialValues && "id" in initialValues && initialValues.id,
  );
  const person = isEditing ? (initialValues as IPerson) : null;
  const personId = person?.id;

  // When editing, fetch fresh details from backend if needed
  const { data: fullPerson } = usePerson(
    isEditing ? personId : undefined,
    person?.raw,
  );

  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: yupResolver(personSchema),
    mode: "onTouched",
    defaultValues: {
      firstName: initialValues?.firstName || "",
      lastName: initialValues?.lastName || "",
      email:
        (person?.raw?.email ??
          (initialValues?.email && initialValues.email !== "N/A"
            ? initialValues.email
            : "")) ||
        "",
      phone:
        (person?.raw?.phone ??
          (initialValues?.phone && initialValues.phone !== "N/A"
            ? initialValues.phone
            : "")) ||
        "",
      gender: resolveGender(initialValues),
      membershipStatus: resolveMembershipStatus(initialValues),
      dateOfBirth: resolveDob(initialValues),
      address: person?.raw?.address || initialValues?.address || "",
      whatsappOptOut: Boolean(
        person?.raw?.whatsappOptOut ??
        (person as unknown as { whatsappOptOut?: boolean })?.whatsappOptOut ??
        (initialValues as unknown as { whatsappOptOut?: boolean })
          ?.whatsappOptOut ??
        false,
      ),
    },
  });

  const { guard } = useUnsavedChangesGuard(
    formState.isDirty && !formState.isSubmitSuccessful,
  );

  // Keep form updated when fresh details arrive in edit mode
  useEffect(() => {
    if (fullPerson && isEditing) {
      reset({
        firstName: fullPerson.firstName || "",
        lastName: fullPerson.lastName || "",
        email: fullPerson.email || "",
        phone: fullPerson.phone || "",
        gender: fullPerson.gender || resolveGender(initialValues),
        membershipStatus:
          fullPerson.membershipStatus || resolveMembershipStatus(initialValues),
        dateOfBirth: fullPerson.dateOfBirth
          ? new Date(fullPerson.dateOfBirth).toISOString().slice(0, 10)
          : resolveDob(initialValues),
        address: fullPerson.address || "",
        whatsappOptOut: Boolean(fullPerson.whatsappOptOut),
      });
    }
  }, [fullPerson, isEditing, initialValues, reset]);

  const onFormSubmit = async (data: PersonFormValues) => {
    // An emptied field must reach the server on update: undefined is dropped
    // from the JSON body (leaving the old value), so send null to clear it.
    // Create has nothing to clear, so it just omits empty fields.
    const empty = isEditing ? null : undefined;
    const payload: IPersonPayload | IUpdatePersonPayload = {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email: data.email?.trim() || empty,
      phone: data.phone?.trim() || empty,
      gender: data.gender,
      membershipStatus: data.membershipStatus,
      dateOfBirth: data.dateOfBirth || empty,
      address: data.address?.trim() || empty,
      // Dove's create endpoint rejects whatsappOptOut; only update accepts it.
      ...(isEditing ? { whatsappOptOut: Boolean(data.whatsappOptOut) } : {}),
    };
    try {
      // Create mode never produces null, so the payload fits either handler.
      await (
        onSubmit as (
          p: IPersonPayload | IUpdatePersonPayload,
        ) => void | Promise<void>
      )(payload);
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { message?: string | string[]; code?: string } };
        message?: string;
      };
      const code = axiosErr.response?.data?.code;
      if (
        code === "CONTACT_REQUIRED" ||
        code === "CONTACT_ALREADY_REGISTERED"
      ) {
        // Dove's answer is deliberately generic: it never says which field
        // collided or who owns it, so don't guess. Flag both fields.
        const message =
          code === "CONTACT_REQUIRED"
            ? "Enter an email address or a phone number"
            : "This email or phone number is already registered.";
        setError("email", { type: "server", message });
        setError("phone", { type: "server", message });
        return;
      }
      const rawMsg = axiosErr.response?.data?.message || axiosErr.message || "";
      const msg = Array.isArray(rawMsg) ? rawMsg.join(", ") : String(rawMsg);
      if (/phone|whatsapp/i.test(msg)) {
        setError("phone", {
          type: "server",
          message: msg,
        });
      }
    }
  };

  const isPending = isLoading || formState.isSubmitting;

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} noValidate>
      <div className="space-y-4">
        {/* Person Identity Card (Edit Mode) */}
        {isEditing && person && (
          <div className="p-3.5 rounded-xl bg-primary-soft border border-primary-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary text-white font-semibold text-sm flex items-center justify-center shrink-0 shadow-xs">
                {getInitials(
                  person.name || `${person.firstName} ${person.lastName}`,
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-fg">
                  {person.name || `${person.firstName} ${person.lastName}`}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <StatusBadge status={person.membershipStatus} size="sm" />
                  <span className="text-2xs text-fg-muted">
                    ID: {person.id.slice(0, 8)}...
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* First & Last Name Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Controller
            name="firstName"
            control={control}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                label="First Name"
                placeholder="e.g. Jane"
                required
                error={error?.message}
              />
            )}
          />

          <Controller
            name="lastName"
            control={control}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                label="Last Name"
                placeholder="e.g. Smith"
                required
                error={error?.message}
              />
            )}
          />
        </div>

        {/* Email & Phone Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Controller
            name="email"
            control={control}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                type="email"
                label="Email Address"
                placeholder="jane.smith@example.com"
                error={error?.message}
              />
            )}
          />

          <Controller
            name="phone"
            control={control}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                type="tel"
                label="Phone Number"
                placeholder="+1 555-0199"
                error={error?.message}
              />
            )}
          />
        </div>

        {/* WhatsApp Opt-Out Toggle */}
        <Controller
          name="whatsappOptOut"
          control={control}
          render={({ field: { value, onChange } }) => (
            <div className="flex items-start gap-3 p-3 rounded-lg bg-surface border border-border">
              <input
                type="checkbox"
                id="person-whatsapp-opt-out"
                checked={Boolean(value)}
                onChange={(e) => onChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
              />
              <div className="flex-1">
                <label
                  htmlFor="person-whatsapp-opt-out"
                  className="text-xs font-semibold text-fg cursor-pointer select-none"
                >
                  Don&apos;t message on WhatsApp
                </label>
                <p className="text-2xs text-fg-muted mt-0.5">
                  Use this if the person asks not to be contacted on WhatsApp.
                </p>
              </div>
            </div>
          )}
        />

        {/* Membership Status & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Controller
            name="membershipStatus"
            control={control}
            render={({
              field: { value, onChange, onBlur },
              fieldState: { error },
            }) => {
              const selectedOpt =
                MEMBERSHIP_OPTIONS.find((opt) => opt.value._id === value) ||
                MEMBERSHIP_OPTIONS[0];

              return (
                <Select
                  label="Membership Category"
                  value={selectedOpt}
                  onChange={(opt) =>
                    onChange(
                      opt.value._id as
                        "VISITOR" | "MEMBER" | "WORKER" | "LEADER",
                    )
                  }
                  onBlur={onBlur}
                  options={MEMBERSHIP_OPTIONS}
                  validationError={error}
                />
              );
            }}
          />

          <Controller
            name="gender"
            control={control}
            render={({
              field: { value, onChange, onBlur },
              fieldState: { error },
            }) => {
              const selectedOpt =
                GENDER_OPTIONS.find((opt) => opt.value._id === value) ||
                GENDER_OPTIONS[0];

              return (
                <Select
                  label="Gender"
                  value={selectedOpt}
                  onChange={(opt) =>
                    onChange(opt.value._id as "MALE" | "FEMALE" | "OTHER")
                  }
                  onBlur={onBlur}
                  options={GENDER_OPTIONS}
                  validationError={error}
                />
              );
            }}
          />
        </div>

        {/* Date of Birth */}
        <Controller
          name="dateOfBirth"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <Input
              {...field}
              type="date"
              label="Date of Birth"
              error={error?.message}
            />
          )}
        />

        {/* Address */}
        <Controller
          name="address"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <Input
              {...field}
              label="Home Address"
              placeholder="123 Grace Way, Suite 100"
              error={error?.message}
            />
          )}
        />
      </div>

      <FormFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => guard(onCancel)}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button type="submit" loading={isPending} variant="primary">
          {isEditing ? "Save changes" : "Add Person"}
        </Button>
      </FormFooter>
    </form>
  );
};
