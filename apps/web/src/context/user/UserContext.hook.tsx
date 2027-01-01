import { useContext } from "react";
import { UserContext } from "@/context/user/UserContext.context";

export const useUser = () => {
  return useContext(UserContext);
};
