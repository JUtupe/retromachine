import { useEffect, useState } from "react";
import { CLAP_INTERVAL_MS } from "shared/model/retro/reactions";
import { ClappingHands } from "../drawings/ClappingHands";
import { useReactions } from "../ReactionsContext.hook";
import { ReactionButton, type SeatProps } from "./ReactionButton";

/** Claps for as long as it is held. */
export const ClapButton = ({ style }: SeatProps) => {
  const { react } = useReactions();
  const [isClapping, setIsClapping] = useState(false);

  useEffect(() => {
    if (!isClapping) return;
    react({ type: "clap" });
    const interval = window.setInterval(
      () => react({ type: "clap" }),
      CLAP_INTERVAL_MS,
    );
    return () => window.clearInterval(interval);
  }, [isClapping, react]);

  const stop = () => setIsClapping(false);

  return (
    <ReactionButton
      reaction="clap"
      style={style}
      data-clapping={isClapping ? "" : undefined}
      className="cursor-pointer active:cursor-pointer"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsClapping(true);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={({ key }) => {
        if (key === " " || key === "Enter") setIsClapping(true);
      }}
      onKeyUp={stop}
      onBlur={stop}
    >
      <ClappingHands className="size-full" />
    </ReactionButton>
  );
};
