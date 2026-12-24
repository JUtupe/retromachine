import type { Meta, StoryObj } from "@storybook/react-vite";
import { WarmupChooser } from "./WarmupChooser";

const meta = {
  title: "retro/create/WarmupChooser",
  component: WarmupChooser,
  args: {
    warmup: { mode: "deferred-random" },
    onChange: () => {},
  },
} satisfies Meta<typeof WarmupChooser>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Random: Story = {};
export const None: Story = { args: { warmup: { mode: "none" } } };
export const Selected: Story = {
  args: { warmup: { mode: "selected", gameId: "pancakes" } },
};
