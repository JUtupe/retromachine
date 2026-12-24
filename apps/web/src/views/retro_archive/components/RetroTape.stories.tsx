import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { RetroTape } from "@/views/retro_archive/components/RetroTape";

const meta = {
  title: "views/retro_archive/RetroTape",
  component: RetroTape,
  args: {
    color: "teal",
    retro: {
      id: "retro-1",
      team_id: "team-1",
      date: new Date("2026-12-10T11:00:00"),
      is_running: false,
      stats: { cards: 18, topics: 9, votes: 12, authors: 4 },
    },
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-64">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof RetroTape>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Finished: Story = {};

export const Mustard: Story = { args: { color: "mustard" } };

export const Tangerine: Story = { args: { color: "tangerine" } };

export const Running: Story = {
  args: { retro: { ...meta.args.retro, is_running: true } },
};

export const WithoutStats: Story = {
  args: { retro: { ...meta.args.retro, stats: null } },
};
