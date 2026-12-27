import { useEffect, useRef, useState } from "react";
import type { ReactionTarget } from "shared/model/retro/reactions";
import type { RoomState } from "shared/model/retro/stages";
import { useRetro } from "@/context/retro/RetroContext.hook";
import type { Point } from "./geometry";
import { useReactions } from "./ReactionsContext.hook";
import { findTarget, isInTheOpen } from "./targets";

export interface OpenWheel {
  /** The card or the person that a click on the tomato hits; null: any. */
  aim: ReactionTarget | null;
}

const SHORTCUT = "r";

/** Letters go to the field that somebody writes in, or to the dialog. */
const isTaken = ({ target, ctrlKey, metaKey, altKey }: KeyboardEvent) =>
  ctrlKey ||
  metaKey ||
  altKey ||
  (target instanceof Element &&
    target.closest(
      "input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog]",
    ) !== null);

const findAim = (pointer: Point | null) => {
  const target = pointer && isInTheOpen(pointer) ? findTarget(pointer) : null;
  return target?.type === "screen" ? null : target;
};

/** Opens the wheel with its button, or with a key that also takes aim. */
export const useReactionWheel = () => {
  const { isActive } = useReactions();
  const { roomState } = useRetro();
  const [opened, setOpened] = useState<
    (OpenWheel & { stage: RoomState }) | null
  >(null);
  const pointer = useRef<Point>(null);
  const isOpen = isActive && opened !== null;

  useEffect(() => {
    if (!isActive) return;
    const follow = ({ clientX, clientY }: PointerEvent) => {
      pointer.current = { x: clientX, y: clientY };
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) setOpened(null);
      if (event.key.toLowerCase() !== SHORTCUT) return;
      if (event.repeat || isTaken(event)) return;
      const aim = findAim(pointer.current);
      // Over another card it takes a new aim, over nothing it closes.
      setOpened(isOpen && !aim ? null : { aim, stage: roomState });
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isActive, isOpen, roomState]);

  const wheel: OpenWheel | null = isOpen
    ? // In the next stage people talk about something else.
      { aim: opened.stage === roomState ? opened.aim : null }
    : null;

  return {
    wheel,
    toggle: () => setOpened(isOpen ? null : { aim: null, stage: roomState }),
  };
};
