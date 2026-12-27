import { useTranslation } from "react-i18next";
import type { WarmupGameId } from "shared/model/warmup/warmup";
import { getChannelNumber, WARMUP_CHANNELS } from "../warmupChannels";
import { GestureIcon } from "./GestureIcon";

const STRIPES = ["#c24e26", "#e2a73a", "#2a7d6c", "#6f4529"];

/** The title card of a channel: what the game is and how to play it. */
export function ChannelIdent({ gameId }: { gameId: WarmupGameId }) {
  const { t } = useTranslation("warmup");
  const shift = (getChannelNumber(gameId) - 1) % STRIPES.length;
  const stripes = [...STRIPES.slice(shift), ...STRIPES.slice(0, shift)];

  return (
    <div className="relative size-full overflow-hidden bg-[#fbf3e2] text-[#2a1d14]">
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMaxYMax slice"
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        {stripes.map((color, index) => {
          const radius = 116 - index * 22;
          return (
            <path
              key={color}
              d={`M${268 + index * 22} 312V278a${radius} ${radius} 0 0 1 ${radius} -${radius}h40`}
              fill="none"
              stroke={color}
              strokeWidth="22.5"
            />
          );
        })}
      </svg>
      <div className="absolute top-[8%] left-[8%] w-4/5">
        <p className="text-balance font-extrabold text-[12cqw] leading-[0.98] tracking-tight">
          {t(`channels.${gameId}.name`)}
        </p>
        <p className="mt-[3cqw] max-w-[13.6em] text-balance text-[4.2cqw] leading-[1.3]">
          {t(`channels.${gameId}.description`)}
        </p>
      </div>
      <div className="absolute bottom-[8%] left-[8%] flex max-w-[56%] items-center gap-[3cqw] font-semibold text-[4.1cqw] leading-tight">
        <GestureIcon
          gesture={WARMUP_CHANNELS[gameId].gesture}
          className="size-[15cqw] shrink-0"
        />
        <span>{t(`channels.${gameId}.control`)}</span>
      </div>
    </div>
  );
}
