import { useContext } from "react";
import { RetroContext } from "@/context/retro/RetroContext.context";

export const useRetro = () => {
  return useContext(RetroContext);
};
