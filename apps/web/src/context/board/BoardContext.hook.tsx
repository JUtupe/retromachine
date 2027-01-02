import { useContext } from "react";
import { BoardContext } from "@/context/board/BoardContext.context";

export const useBoard = () => {
  return useContext(BoardContext);
};
