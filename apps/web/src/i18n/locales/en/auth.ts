import type { auth as plAuth } from "@/i18n/locales/pl/auth";
import type { Translation } from "@/i18n/translation";

export const auth = {
  signIn: {
    title: "Sign in",
    description:
      "All you need is a Google account. You can invite your team later with a single link.",
    google: "Sign in with Google",
    terms: "By signing in, you accept the <privacy>privacy policy</privacy>.",
    error: "You could not be signed in. Try again.",
  },
  notFound: {
    title: "Lost the groove",
    description:
      "This page doesn't exist or has moved. Let's go back to the start of the record.",
    backHome: "Back to the home page",
  },
  invite: {
    title: "Team invitation",
    joining: "You're joining the team",
    description:
      "Once you join, you'll see the team's task board, and if a retro is running, you'll go straight to it.",
    join: "Join the team",
    joinError: "You could not join the team",
    alreadyMember: "You're already a member of this team",
  },
} as const satisfies Translation<typeof plAuth, "en">;
