import { useReducedMotion } from "motion/react";
import { useRef } from "react";
import { useReactions } from "../ReactionsContext.hook";
import { isKeyboardClick } from "./isKeyboardClick";
import { ReactionButton, type SeatProps } from "./ReactionButton";

/** Lets a small +1 fly up from the button. */
const floatPlus = (parent: HTMLElement | null) => {
  if (!parent) return;
  const plus = document.createElement("span");
  plus.textContent = "+1";
  plus.className =
    "absolute inset-x-0 top-0 text-center text-lg font-bold text-primary";
  parent.append(plus);
  const [from, drift] = [Math.random() * 40 - 20, Math.random() * 30 - 15];
  plus.animate(
    [
      { transform: `translate(${from}px, 0)`, opacity: 1 },
      { opacity: 1, offset: 0.6 },
      { transform: `translate(${from + drift}px, -88px)`, opacity: 0 },
    ],
    { duration: 800, easing: "ease-out" },
  ).onfinish = () => plus.remove();
};

/** Counts how many times it was pressed in a row, see ComboLane. */
export const PlusButton = ({ style }: SeatProps) => {
  const { addPlus } = useReactions();
  const isCalm = useReducedMotion();
  const floatsRef = useRef<HTMLSpanElement>(null);

  const press = () => {
    addPlus();
    if (!isCalm) floatPlus(floatsRef.current);
  };

  return (
    <ReactionButton
      reaction="plus"
      style={style}
      className="cursor-pointer active:cursor-pointer"
      // Not on click: it counts when the finger goes down, like a real button.
      onPointerDown={(event) => {
        if (event.button === 0) press();
      }}
      onClick={(event) => {
        if (isKeyboardClick(event)) press();
      }}
    >
      <span
        ref={floatsRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />
      <span
        aria-hidden="true"
        className="flex h-9.5 w-full items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground shadow-[0_6px_0_color-mix(in_oklab,var(--primary)_70%,black)] transition-[translate,box-shadow] duration-50 group-active/reaction:translate-y-1.5 group-active/reaction:shadow-[0_1px_0_color-mix(in_oklab,var(--primary)_70%,black)]"
      >
        +1
      </span>
    </ReactionButton>
  );
};
