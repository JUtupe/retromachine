import type React from "react";
import { useEffect } from "react";
import { Navigate, useLocation } from "react-router";
import { Loader } from "@/components/organisms/loader/Loader";
import { useUser } from "@/context/user/UserContext.hook";
import { setRedirectPath } from "@/hooks/useRedirect";

interface RequireAuthProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode;
  /** Render the fallback instead of the loader while the user is fetched. */
  showFallbackWhileLoading?: boolean;
  /** Do not send the user to the address of their organization. */
  atAnyAddress?: boolean;
}

export const RequireAuth: React.FC<RequireAuthProps> = ({
  fallback,
  showFallbackWhileLoading = false,
  atAnyAddress = false,
  children,
}) => {
  const { user, isFetchingUser } = useUser();
  const { pathname } = useLocation();

  if (user) {
    const { web_origin } = user;
    return web_origin &&
      web_origin !== window.location.origin &&
      !atAnyAddress ? (
      <GoToAddress origin={web_origin} />
    ) : (
      <>{children}</>
    );
  }

  if (isFetchingUser && !(showFallbackWhileLoading && fallback !== undefined)) {
    return <Loader />;
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  setRedirectPath(pathname);
  return <Navigate to={"/signin"} />;
};

/** Opens the same screen there. The session goes along in the cookie. */
const GoToAddress = ({ origin }: { origin: string }) => {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    window.location.replace(origin + pathname + search + hash);
  }, [origin]);

  return <Loader />;
};
