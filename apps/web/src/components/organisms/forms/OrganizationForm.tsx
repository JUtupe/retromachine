import { isAxiosError } from "axios";
import type React from "react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  MAX_ORGANIZATION_NAME_LENGTH,
  type OrganizationRequest,
} from "shared/model/organization/organization.request";
import type { OrganizationResponse } from "shared/model/organization/organization.response";
import {
  isReservedOrganizationSlug,
  MAX_ORGANIZATION_SLUG_LENGTH,
  MIN_ORGANIZATION_SLUG_LENGTH,
  toSlug,
} from "shared/model/slug";
import { getOrganizationConflict } from "@/api/Organization.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/context/user/UserContext.hook";

interface OrganizationFormProps {
  /** Without it the form creates a new one. */
  organization?: OrganizationResponse;
  submitLabel: string;
  onSubmit: (request: OrganizationRequest) => Promise<void>;
  /** An error that the form does not explain next to the address. */
  onError: () => void;
}

type SlugError = "slugTooShort" | "slugReserved" | "slugTaken";

const toOrganizationSlug = (text: string) =>
  toSlug(text, MAX_ORGANIZATION_SLUG_LENGTH);

const validateSlug = (slug: string): SlugError | undefined => {
  if (slug.length < MIN_ORGANIZATION_SLUG_LENGTH) return "slugTooShort";
  if (isReservedOrganizationSlug(slug)) return "slugReserved";
  return undefined;
};

export const OrganizationForm: React.FC<OrganizationFormProps> = ({
  organization,
  submitLabel,
  onSubmit,
  onError,
}) => {
  const { t } = useTranslation("organization");
  const { user } = useUser();
  const [name, setName] = useState(organization?.name ?? "");
  // Follows the name until the user types an address of their own.
  const [ownSlug, setOwnSlug] = useState(organization?.slug);
  const [slugError, setSlugError] = useState<SlugError>();
  const [tooManyAttempts, setTooManyAttempts] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const slug = ownSlug ?? toOrganizationSlug(name);

  const onSlugChange = (value: string) => {
    setOwnSlug(value);
    setSlugError(undefined);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const request = { name: name.trim(), slug: toOrganizationSlug(slug) };
    const error = validateSlug(request.slug);
    setSlugError(error);
    setTooManyAttempts(false);
    if (error || !request.name) return;

    setOwnSlug(request.slug);
    setIsSending(true);
    try {
      await onSubmit(request);
    } catch (error) {
      if (getOrganizationConflict(error)?.error === "slug_taken") {
        setSlugError("slugTaken");
      } else if (isAxiosError(error) && error.response?.status === 429) {
        setTooManyAttempts(true);
      } else {
        onError();
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form
      className={"flex flex-col gap-4"}
      onSubmit={(event) => void submit(event)}
    >
      <div className={"flex flex-col gap-1.5"}>
        <label htmlFor="organization-name" className={"font-semibold"}>
          {t("form.name")}
        </label>
        <Input
          id="organization-name"
          data-testid={"organization-name"}
          required
          autoComplete={"organization"}
          maxLength={MAX_ORGANIZATION_NAME_LENGTH}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (ownSlug === undefined) setSlugError(undefined);
          }}
        />
      </div>

      <div className={"flex flex-col gap-1.5"}>
        <label htmlFor="organization-slug" className={"font-semibold"}>
          {t("form.slug")}
        </label>
        <div className={"flex items-center gap-1.5"}>
          <Input
            id="organization-slug"
            data-testid={"organization-slug"}
            autoCapitalize={"none"}
            autoComplete={"off"}
            spellCheck={false}
            maxLength={MAX_ORGANIZATION_SLUG_LENGTH}
            value={slug}
            aria-invalid={slugError !== undefined}
            aria-describedby={"organization-slug-hint"}
            onChange={(event) => onSlugChange(event.target.value)}
            onBlur={() => {
              if (ownSlug !== undefined) {
                setOwnSlug(toOrganizationSlug(ownSlug) || undefined);
              }
            }}
          />
          <span className={"shrink-0 text-sm text-muted-foreground"}>
            .retromachine.eu
          </span>
        </div>
        <div id="organization-slug-hint" className={"text-sm"}>
          {slugError && (
            <p
              role="alert"
              data-testid={"organization-slug-error"}
              className={"m-0 text-destructive-text"}
            >
              {t(`form.${slugError}`, { min: MIN_ORGANIZATION_SLUG_LENGTH })}
            </p>
          )}
          <p className={"m-0 text-muted-foreground"}>
            {t(user?.web_origin ? "form.slugHint" : "form.slugReservedHint")}
          </p>
        </div>
      </div>

      {tooManyAttempts && (
        <p role="alert" className={"m-0 text-sm text-destructive-text"}>
          {t("form.tooManyAttempts")}
        </p>
      )}

      <div className={"flex justify-end"}>
        <Button
          type="submit"
          data-testid={"save-organization"}
          disabled={isSending || !name.trim()}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};
