import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import type { AuthParams } from "shared/model/auth/auth.interface";
import { trackEvent } from "@/analytics/analytics";
import { Loader } from "@/components/organisms/loader/Loader";
import { useUser } from "@/context/user/UserContext.hook";
import { getRedirectPath, setRedirectPath } from "@/hooks/useRedirect";
import { i18n } from "@/i18n";
import { showError } from "@/lib/showError";

export const LoadingView = () => {
  const { login } = useUser();
  const navigate = useNavigate();
  const loginPromise = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let active = true;
    const params = Object.fromEntries(
      new URLSearchParams(window.location.search),
    );

    loginPromise.current ??= login({
      ...(params as unknown as AuthParams),
    }).then(({ isNewUser }) => trackEvent(isNewUser ? "sign_up" : "login"));

    void loginPromise.current
      .then(() => {
        if (!active) return;
        const redirectPath = getRedirectPath();
        setRedirectPath(null);
        navigate(redirectPath ?? "/");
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
