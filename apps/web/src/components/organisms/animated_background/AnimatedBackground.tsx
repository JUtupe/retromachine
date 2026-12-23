import { ClipboardCheckIcon, SaveIcon, TrendingUpIcon } from "lucide-react";
import { domAnimation, LazyMotion, m, useReducedMotion } from "motion/react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn, debounced, randomInteger } from "@/lib/utils";

interface AnimatedBackgroundProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  variant?: "default" | "subtle";
}

const TILE_SIZE = 128 + 16;
const TRANSITION_MS = 300;
const ICONS = [ClipboardCheckIcon, SaveIcon, TrendingUpIcon];

const tileVariants = {
  visible: { opacity: 1, scale: 1 },
  hidden: { opacity: 0, scale: 0.5 },
};

/**
 * Tiled retro background. Every tile swaps its icon every 15-20 seconds and
 * when the pointer moves over it.
 */
export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({
  children,
  className,
  contentClassName,
  variant = "default",
}) => {
  const [grid, setGrid] = useState({ columns: 0, rows: 0 });

  useEffect(() => {
    const updateGrid = () =>
      setGrid({
        columns: Math.ceil(window.innerWidth / TILE_SIZE),
        rows: Math.ceil(window.innerHeight / TILE_SIZE),
      });
    const debouncedUpdateGrid = debounced(updateGrid, 50);

    updateGrid();
    window.addEventListener("resize", debouncedUpdateGrid);
    return () => window.removeEventListener("resize", debouncedUpdateGrid);
  }, []);

  return (
    <div
      className={cn("relative flex justify-center grow scrollbar", className)}
    >
      {/* z-0 keeps the transformed tiles below the page content */}
      <div
        aria-hidden
        className="fixed inset-0 z-0 flex items-center justify-center overflow-hidden bg-background"
      >
        <LazyMotion features={domAnimation}>
          {Array.from({ length: grid.columns }, (_, column) => (
            <div
              className="flex flex-col items-center justify-center"
              // biome-ignore lint/suspicious/noArrayIndexKey: tiles have no identity besides their position
              key={`column-${column}`}
            >
              {Array.from({ length: grid.rows }, (_, row) => (
                <AnimatedTile
                  variant={variant}
                  // biome-ignore lint/suspicious/noArrayIndexKey: tiles have no identity besides their position
                  key={`row-${row}`}
                />
              ))}
            </div>
          ))}
        </LazyMotion>
      </div>

      <div className={cn("absolute z-10", contentClassName)}>{children}</div>
    </div>
  );
};

const AnimatedTile: React.FC<{
  variant: NonNullable<AnimatedBackgroundProps["variant"]>;
}> = ({ variant }) => {
  const [iconIndex, setIconIndex] = useState(() =>
    randomInteger(0, ICONS.length - 1),
  );
  const [isHidden, setIsHidden] = useState(false);
  const swapTimer = useRef<number | undefined>(undefined);
  const reducedMotion = useReducedMotion();

  const swapIcon = useCallback(() => {
    if (reducedMotion || swapTimer.current !== undefined) return;

    setIsHidden(true);
    swapTimer.current = window.setTimeout(() => {
      setIconIndex((index) => (index + 1) % ICONS.length);
      swapTimer.current = window.setTimeout(() => {
        setIsHidden(false);
        swapTimer.current = undefined;
      }, TRANSITION_MS);
    }, TRANSITION_MS);
  }, [reducedMotion]);

  useEffect(() => {
    const delay = randomInteger(15_000, 20_000);
    let nextSwap: number;
    const scheduleSwap = (wait: number) => {
      nextSwap = window.setTimeout(() => {
        swapIcon();
        scheduleSwap(delay);
      }, wait);
    };
    // Random first delay, so the tiles do not all swap at once
    scheduleSwap(randomInteger(0, delay));

    return () => {
      window.clearTimeout(nextSwap);
      window.clearTimeout(swapTimer.current);
      swapTimer.current = undefined;
      setIsHidden(false);
    };
  }, [swapIcon]);

  const Icon = ICONS[iconIndex];

  return (
    <m.div
      initial={false}
      animate={isHidden ? "hidden" : "visible"}
      variants={tileVariants}
      transition={{ duration: TRANSITION_MS / 1000 }}
      onMouseMove={swapIcon}
      className={cn(
        "m-2 flex size-32 items-center justify-center rounded",
        variant === "subtle" ? "bg-secondary/3" : "bg-secondary/10",
      )}
    >
      <Icon
        className={cn(
          "size-8 dark:text-secondary-foreground",
          variant === "subtle" ? "opacity-10" : "opacity-30",
        )}
      />
    </m.div>
  );
};
