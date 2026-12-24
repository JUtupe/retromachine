import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ToolboxNavigation,
  ToolboxReadyControl,
  ToolboxSecondaryAction,
  ToolboxVoteControl,
} from "./ToolboxControls";

const meta = {
  title: "retro/toolbar/ToolboxControls",
  component: ToolboxNavigation,
  args: {
    isAdmin: true,
    nextRoomState: () => {},
    prevRoomState: () => {},
    roomState: "reflection",
    nextDisabled: false,
    prevDisabled: false,
  },
  decorators: [
    (Story) => (
      <div className="relative h-16 w-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ToolboxNavigation>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Navigation: Story = {};
export const DisabledPrevious: Story = { args: { prevDisabled: true } };
export const Warmup: Story = {
  args: { roomState: "warmup", prevDisabled: true },
};
export const Ready: Story = {
  render: () => (
    <ToolboxReadyControl
      ready={false}
      setReady={() => {}}
      readyPercentage={50}
    />
  ),
};
export const Voting: Story = {
  render: () => (
    <ToolboxVoteControl maxVotes={3} setMaxVotesAmount={() => {}} />
  ),
};

export const ReflectionShelf: Story = {
  render: () => (
    <ToolboxSecondaryAction
      roomState="reflection"
      isAdmin
      shelfButtonRef={{ current: null }}
      onOpenShelf={() => {}}
      reflectionCardsCount={2}
      maxVotes={3}
      setMaxVotesAmount={() => {}}
    />
  ),
};
