import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ReceivedInviteCard } from "./ReceivedInviteCard";

const meta = {
  title: "molecules/ReceivedInviteCard",
  component: ReceivedInviteCard,
  args: {
    invite: {
      id: "invite",
      role: "USER",
      team_name: "Frontend",
      organization_name: null,
      organization_logo_id: null,
      invited_by: "Ala Kowalska",
    },
    onAccept: fn(),
    onDecline: fn(),
  },
  decorators: [
    (Story) => (
      <ul className={"m-0 list-none p-0"}>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof ReceivedInviteCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithOrganization: Story = {
  args: {
    invite: { ...meta.args.invite, organization_name: "Nordwind" },
  },
};

export const LongName: Story = {
  args: {
    invite: {
      ...meta.args.invite,
      team_name: "ZespółOdBardzoDługichNazwBezAniJednejSpacji".repeat(2),
    },
  },
};
