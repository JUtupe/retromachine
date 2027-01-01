import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import type { AuthParams } from "shared/model/auth/auth.interface";
import { trackEvent } from "@/analytics/analytics";
import { Loader } from "@/components/organisms/loader/Loader";
import { useUser } from "@/context/user/UserContext.hook";
import { getRedirectPath, setRedirectPath } from "@/hooks/useRedirect";
import { i18n } from "@/i18n";
import { showError } from "@/lib/showError";

/**
 * Google sends people to this screen of the main address. Those who started on
 * the subdomain of an organization go on to the same screen there, without any
 * parameters: the session is already in the cookie.
 */
export const LoadingView = () =>
  window.location.search ? <GoogleCallback /> : <SignedInElsewhere />;

const GoogleCallback = () => {
  const { login } = useUser();
  const navigate = useNavigate();
  const loginPromise = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    let active = true;
    const params = Object.fromEntries(
      new URLSearchParams(window.location.search),
    );

    loginPromise.current ??= login({
      ...(params as unknown as AuthParams),
    }).then(({ isNewUser, returnTo }) => {
      trackEvent(isNewUser ? "sign_up" : "login");
      return returnTo;
    });

    void loginPromise.current
      .then((returnTo) => {
        if (!active) return;
        if (returnTo) window.location.replace(`${returnTo}/loading`);
        else {
          const path = getRedirectPath();
          setRedirectPath(null);
          navigate(path ?? "/", { replace: true });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Google login failed", error);
          showError("sign_in", i18n.t("auth:signIn.error"));
          navigate("/signin", { replace: true });
        }
      });

    return () => {
      active = false;
    };
  }, [login, navigate]);

  return <Loader />;
};

const SignedInElsewhere = () => {
  const { user, isFetchingUser } = useUser();
  const navigate = useNavigate();
  const [path] = useState(getRedirectPath);

  useEffect(() => {
    if (!user) return;
    setRedirectPath(null);
    navigate(path ?? "/", { replace: true });
  }, [user, path, navigate]);

  if (!user && !isFetchingUser) return <Navigate to={"/signin"} replace />;
  return <Loader />;
};
