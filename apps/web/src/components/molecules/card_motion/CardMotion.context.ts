import { createContext } from "react";
import type { UserResponse } from "shared/model/user/user.response";
import type { RecentMove } from "@/components/molecules/card_motion/movement";

interface CardMotionContextValue {
  moves: RecentMove[];
  teamUsers: UserResponse[];
}

export const CardMotionContext = createContext<CardMotionContextValue>({
  moves: [],
  teamUsers: [],
});
