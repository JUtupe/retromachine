import { createContext } from "react";
import type { SortLayout } from "@/components/molecules/dragndrop/sortLayout";

/** `null` when no card is dragged, and outside of `SortableCards`. */
export const SortLayoutContext = createContext<SortLayout | null>(null);
