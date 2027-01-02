import type { Meta, StoryObj } from "@storybook/react-vite";
import { OrganizationLogo } from "./OrganizationLogo";

const meta = {
  title: "molecules/OrganizationLogo",
  component: OrganizationLogo,
  args: { name: "Nordwind", logoId: null },
} satisfies Meta<typeof OrganizationLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithoutLogo: Story = {};

/** The image does not exist, so the first letter has to stay. */
export const BrokenLogo: Story = { args: { logoId: "missing" } };
