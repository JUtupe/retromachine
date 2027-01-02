import { ImageUpIcon, Trash2Icon } from "lucide-react";
import type React from "react";
import { type ChangeEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { OrganizationResponse } from "shared/model/organization/organization.response";
import { toast } from "sonner";
import { OrganizationService } from "@/api/Organization.service";
import { OrganizationLogo } from "@/components/molecules/organization_logo/OrganizationLogo";
import { Button } from "@/components/ui/button";
import { LOGO_TYPES, toLogoPng } from "@/lib/logoImage";
import { showError } from "@/lib/showError";

interface OrganizationLogoFieldProps {
  organization: OrganizationResponse;
  onChanged: () => Promise<unknown>;
}

/** Saves at once: the logo is not a part of the form below. */
export const OrganizationLogoField: React.FC<OrganizationLogoFieldProps> = ({
  organization,
  onChanged,
}) => {
  const { t } = useTranslation("organization");
  const inputRef = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { id, name, logo_id } = organization;

  const save = async (write: () => Promise<void>, done: string) => {
    setIsSaving(true);
    try {
      await write();
      toast.success(done);
      await onChanged();
    } catch {
      showError("organization_logo", t("logo.saveError"));
    } finally {
      setIsSaving(false);
    }
  };

  const onPicked = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    // Otherwise picking the same file again would change nothing.
    target.value = "";
    if (!file) return;

    const png = await toLogoPng(file).catch(() => null);
    if (!png) {
      toast.error(t("logo.unreadable"));
      return;
    }
    await save(() => OrganizationService.setLogo(id, png), t("logo.saved"));
  };

  return (
    <div className={"flex items-center gap-4"}>
      <OrganizationLogo
        name={name}
        logoId={logo_id}
        className={"size-16 text-2xl"}
      />

      <div className={"flex min-w-0 flex-col gap-1.5"}>
        <span className={"font-semibold"}>{t("logo.title")}</span>
        <div className={"flex flex-wrap gap-2"}>
          <input
            ref={inputRef}
            type="file"
            hidden
            data-testid={"organization-logo-input"}
            accept={LOGO_TYPES.join(",")}
            onChange={(event) => void onPicked(event)}
          />
          <Button
            type="button"
            variant={"outline"}
            disabled={isSaving}
            aria-describedby={"organization-logo-hint"}
            onClick={() => inputRef.current?.click()}
          >
            <ImageUpIcon />
            {t(logo_id ? "logo.change" : "logo.add")}
          </Button>
          {logo_id && (
            <Button
              type="button"
              variant={"ghost"}
              data-testid={"remove-organization-logo"}
              disabled={isSaving}
              onClick={() =>
                void save(
                  () => OrganizationService.removeLogo(id),
                  t("logo.removed"),
                )
              }
            >
              <Trash2Icon />
              {t("logo.remove")}
            </Button>
          )}
        </div>
        <p
          id="organization-logo-hint"
          className={"m-0 text-sm text-muted-foreground"}
        >
          {t("logo.hint")}
        </p>
      </div>
    </div>
  );
};
