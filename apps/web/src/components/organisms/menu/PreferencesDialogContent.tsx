import {
  ChartColumnIcon,
  LanguagesIcon,
  MusicIcon,
  SunIcon,
  ThumbsUpIcon,
  Volume1Icon,
} from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { LANGUAGES } from "shared/model/language";
import { toast } from "sonner";
import { isAnalyticsAvailable } from "@/analytics/analytics";
import readySingleSound from "@/assets/sounds/ready-single.wav";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useAudio } from "@/hooks/useAudio";
import { LANGUAGE_NAMES } from "@/i18n/languages";
import { useAnalyticsConsentStore } from "@/store/useAnalyticsConsentStore";
import {
  type LanguagePreference,
  useLanguageStore,
} from "@/store/useLanguageStore";
import { usePreferencesStore } from "@/store/usePreferencesStore";

const THEMES = ["light", "dark", "system"] as const;
const LANGUAGE_PREFERENCES = ["system", ...LANGUAGES] as const;

export const PreferencesDialogContent = () => {
  const { t } = useTranslation(["settings", "common"]);
  const {
    volumeLevel,
    setVolumeLevel,
    theme,
    setTheme,
    autoReadyAfterVoting,
    setAutoReadyAfterVoting,
    autoReadyAfterDraw,
    setAutoReadyAfterDraw,
    showReactions,
    setShowReactions,
  } = usePreferencesStore();
  const { playAudio } = useAudio();
  const [tempVolumeLevel, setTempVolumeLevel] = useState(volumeLevel);

  return (
    <DialogContent showCloseButton={false} onClick={(e) => e.stopPropagation()}>
      <DialogHeader>
        <DialogTitle>{t("title")}</DialogTitle>
      </DialogHeader>

      <div className={"flex flex-col gap-4 w-full"}>
        <div className={"flex flex-row gap-2 items-center"}>
          <Volume1Icon className={"size-6"} />
          {t("sounds")}
        </div>

        <div className={"flex items-center gap-3"}>
          <Slider
            aria-label={t("soundsVolume")}
            value={[tempVolumeLevel]}
            onValueChange={(value) => {
              setTempVolumeLevel(value as number);
            }}
            onValueCommitted={async (value) => {
              const level = value as number;
              setTempVolumeLevel(level);
              setVolumeLevel(level);

              await playAudio(readySingleSound, { volumeLevel: level });
            }}
            min={0}
            max={1}
            step={0.05}
          />
          <VolumeValue level={tempVolumeLevel} />
        </div>

        <div className={"flex flex-row gap-2 items-center mt-4"}>
          <MusicIcon className={"size-6"} />
          {t("music")}
        </div>

        <MusicPreferenceSlider />

        <LanguagePreferenceSelect />

        <div className={"flex flex-row gap-2 items-center mt-4"}>
          <SunIcon className={"size-6"} />
          {t("theme")}
        </div>

        <Select
          value={theme}
          itemToStringLabel={(theme) => t(`themes.${theme}`)}
          onValueChange={(theme) => setTheme(theme ?? "system")}
        >
          <SelectTrigger className="w-45" aria-label={t("theme")}>
            <SelectValue placeholder={t("theme")} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {THEMES.map((theme) => (
                <SelectItem key={theme} value={theme}>
                  {t(`themes.${theme}`)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <div className={"flex flex-row gap-2 items-center mt-4"}>
          <ThumbsUpIcon className={"size-6"} />
          {t("retro")}
        </div>

        <div className={"flex flex-row gap-2 items-center"}>
          <Switch
            id="auto-ready"
            checked={autoReadyAfterVoting}
            onCheckedChange={(checked) => setAutoReadyAfterVoting(checked)}
          />
          <Label htmlFor="auto-ready" className={"ml-2"}>
            {t("autoReadyAfterVoting")}
          </Label>
        </div>

        <div className={"flex flex-row gap-2 items-center"}>
          <Switch
            id="auto-ready-draw"
            checked={autoReadyAfterDraw}
            onCheckedChange={(checked) => setAutoReadyAfterDraw(checked)}
          />
          <Label htmlFor="auto-ready-draw" className={"ml-2"}>
            {t("autoReadyAfterDraw")}
          </Label>
        </div>

        <div className={"flex flex-row gap-2 items-center"}>
          <Switch
            id="show-reactions"
            checked={showReactions}
            onCheckedChange={(checked) => setShowReactions(checked)}
          />
          <Label htmlFor="show-reactions" className={"ml-2"}>
            {t("showReactions")}
          </Label>
        </div>

        {isAnalyticsAvailable() && <AnalyticsPreference />}
      </div>

      <DialogFooter>
        <DialogClose
          render={<Button variant={"outline"}>{t("common:close")}</Button>}
        />
      </DialogFooter>
    </DialogContent>
  );
};

const LanguagePreferenceSelect = () => {
  const { t } = useTranslation("settings");
  const { preference, setPreference } = useLanguageStore();

  const getLabel = (preference: LanguagePreference) =>
    preference === "system" ? t("languageSystem") : LANGUAGE_NAMES[preference];

  return (
    <>
      <div className={"flex flex-row gap-2 items-center mt-4"}>
        <LanguagesIcon className={"size-6"} />
        {t("language")}
      </div>

      <Select
        value={preference}
        itemToStringLabel={getLabel}
        onValueChange={(preference) => {
          setPreference(preference ?? "system").catch(() =>
            toast.error(t("languageError")),
          );
        }}
      >
        <SelectTrigger className="w-45" aria-label={t("language")}>
          <SelectValue placeholder={t("language")} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {LANGUAGE_PREFERENCES.map((preference) => (
              <SelectItem key={preference} value={preference}>
                {getLabel(preference)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </>
  );
};

const AnalyticsPreference = () => {
  const { t } = useTranslation("settings");
  const { consent, setConsent } = useAnalyticsConsentStore();

  return (
    <>
      <div className={"flex flex-row gap-2 items-center mt-4"}>
        <ChartColumnIcon className={"size-6"} />
        {t("privacy")}
      </div>

      <div className={"flex flex-row gap-2 items-center"}>
        <Switch
          id="analytics-consent"
          aria-labelledby="analytics-consent-label"
          checked={consent === "granted"}
          onCheckedChange={(checked) =>
            setConsent(checked ? "granted" : "denied")
          }
        />
        <Label
          id="analytics-consent-label"
          htmlFor="analytics-consent"
          className={"ml-2"}
        >
          {t("analytics")}
        </Label>
      </div>
    </>
  );
};

export const MusicPreferenceSlider = () => {
  const { t } = useTranslation("settings");
  const { musicVolumeLevel, setMusicVolumeLevel } = usePreferencesStore();
  const [tempMusicVolumeLevel, setTempMusicVolumeLevel] =
    useState(musicVolumeLevel);
  const { playAudio } = useAudio();

  return (
    <div className={"flex items-center gap-3"}>
      <Slider
        aria-label={t("musicVolume")}
        value={[tempMusicVolumeLevel]}
        onValueChange={(value) => {
          setTempMusicVolumeLevel(value as number);
        }}
        onValueCommitted={async (value) => {
          const level = value as number;
          setTempMusicVolumeLevel(level);
          setMusicVolumeLevel(level);

          await playAudio(readySingleSound, {
            volumeLevel: level,
            channel: "music",
          });
        }}
        min={0}
        max={1}
        step={0.05}
      />
      <VolumeValue level={tempMusicVolumeLevel} />
    </div>
  );
};

const VolumeValue = ({ level }: { level: number }) => (
  <output
    aria-live="polite"
    className={"w-12 shrink-0 text-right font-mono text-sm tabular-nums"}
  >
    {Math.round(level * 100)}%
  </output>
);
