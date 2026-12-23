import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { CookieConsentBannerContent } from "./CookieConsentBanner";

const meta = {
  title: "organisms/CookieConsentBanner",
  component: CookieConsentBannerContent,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof CookieConsentBannerContent>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
