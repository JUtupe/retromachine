import type React from "react";
import { useKeyDownListener } from "@/hooks/useKeyDownListener";
import { cn } from "@/lib/utils";

interface CardGroupProps {
  className?: string;
  children?: React.ReactNode;
}

/** Cards of one topic, which overlap. Holding Shift spreads them out. */
export const CardGroup: React.FC<CardGroupProps> = ({
  className,
  children,
}) => {
  const isShiftPressed = useKeyDownListener("Shift");

  return (
    <div
      className={cn(
        "flex flex-col min-w-25",
        isShiftPressed &&
          "[&>:not(:last-child):hover]:mb-[90px] [&>:not(:last-child)]:transition-[margin]",
        className,
      )}
    >
      {children}
    </div>
  );
};
