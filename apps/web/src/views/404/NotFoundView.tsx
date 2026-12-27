import type React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState } from "@/components/molecules/empty_state/EmptyState";
import Navbar from "@/components/organisms/navbar/Navbar";
import { Button } from "@/components/ui/button";

export const NotFoundView: React.FC = () => {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();

  return (
    <>
      <Navbar />

      <main className={"flex h-full flex-col items-center justify-center p-4"}>
        <EmptyState
          illustration={"turntable"}
          title={t("notFound.title")}
          description={
            <>
              <span
                className={
                  "block font-mono text-lg font-semibold text-foreground"
                }
              >
                404
              </span>
              {t("notFound.description")}
            </>
          }
          action={
            <Button onClick={() => navigate("/")}>
              {t("notFound.backHome")}
            </Button>
          }
        />
      </main>
    </>
  );
};
