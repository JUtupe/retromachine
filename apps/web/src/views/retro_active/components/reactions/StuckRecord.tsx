import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { cn } from "@/lib/utils";
import { RecordDisc } from "./drawings/RecordDisc";
import {
  useReactionListener,
  useTeamReactionListener,
} from "./ReactionsContext.hook";
import { playReactionSound } from "./reactionSounds";
import { getScreen } from "./targets";

const SHOWN_MS = 2900;

/**
 * The page jumps like a needle on a scratch. Margins and not a transform, which
 * would move everything that is fixed inside, like the list of topics.
 */
const skipPage = () => {
  const jump = (offset: number) => ({
    marginLeft: `${-offset}px`,
    marginRight: `${offset}px`,
  });
  getScreen()?.animate(
    [
      { ...jump(0), offset: 0 },
      { ...jump(18), offset: 0.35 },
      { ...jump(6), offset: 0.7 },
      { ...jump(0), offset: 1 },
    ],
    { duration: 300, iterations: 4, easing: "step-end" },
  );
};

/** "We're going round in circles": a broken record in front of everyone. */
export const StuckRecord = () => {
  const { t } = useTranslation("retro");
  const { teamUsers } = useRetro();
  const isCalm = useReducedMotion();
  const [userId, setUserId] = useState<string | null>(null);
  const [isShown, setIsShown] = useState(false);
  const timer = useRef<number>(undefined);
  const user = teamUsers.find(({ id }) => id === userId);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useReactionListener((shown) => {
    // One at a time: the next ones join the record that is already there.
    if (shown.reaction.type !== "record" || isShown) return;
    setUserId(shown.userId);
    setIsShown(true);
    playReactionSound("record");
    if (!isCalm) skipPage();
    timer.current = window.setTimeout(() => setIsShown(false), SHOWN_MS);
  });

  useTeamReactionListener((type) => {
    // A much bigger record takes its place, see useTeamShows.
    if (type === "record") setIsShown(false);
  });

  return (
    <div
      aria-hidden={!isShown}
      data-testid="stuck-record"
      data-shown={isShown}
      className={cn(
        // Below the topic that is discussed, so that it can still be read.
        "pointer-events-none fixed top-[56%] left-1/2 z-40 flex -translate-1/2 flex-col items-center transition-[scale,rotate,opacity,visibility] duration-350 ease-[cubic-bezier(.3,1.5,.5,1)]",
        !isShown && "invisible scale-40 -rotate-90 opacity-0",
      )}
    >
      <svg viewBox="0 0 64 64" className="size-38" aria-hidden="true">
        <RecordDisc className={cn(isShown && "reaction-record-jammed")} />
        <circle cx="58" cy="6" r="5" fill="#b9a98f" />
        <path
          d="M58 6 55 30l-11 10"
          fill="none"
          stroke="#b9a98f"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="m47 37-5 5"
          stroke="#8a5a3b"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      <p className="relative m-0 -mt-4 flex items-center gap-2 rounded-full bg-display py-1.5 pr-4 pl-1.5 font-semibold whitespace-nowrap text-display-foreground">
        <UserAvatar size="sm" avatarUrl={user?.avatar_link} name={user?.nick} />
        {t("reactions.stuck")}
      </p>
    </div>
  );
};
