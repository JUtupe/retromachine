import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CardDragPreview,
  type DragPreviewCard,
} from "@/components/molecules/dragndrop/CardDragPreview";

const names = ["John Doe", "Jane Roe", "Max Payne", "Ada Byron", "Bob"];

const card = (index: number, text: string): DragPreviewCard => ({
  id: `${index}`,
  text,
  author: {
    id: `user-${index % names.length}`,
    name: names[index % names.length],
    avatar: "",
  },
});

const longText =
  "Status meetings grew over time and nobody remembers what they are for. Half of the team has their cameras off, the other half writes code. Let us make them asynchronous and meet in person once a week instead.";

const meta = {
  title: "molecules/CardDragPreview",
  component: CardDragPreview,
} satisfies Meta<typeof CardDragPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleCard: Story = {
  args: { cards: [card(0, "More coffee")] },
};

export const LongText: Story = {
  args: { cards: [card(0, longText)] },
};

export const Unassigned: Story = {
  args: { cards: [{ id: "0", text: "A task of nobody" }] },
};

export const WithoutAuthor: Story = {
  args: { cards: [{ id: "0", text: "A private note", author: null }] },
};

export const GroupOfTwo: Story = {
  args: { cards: [card(0, "No release checklist"), card(1, "Second")] },
};

export const LargeGroup: Story = {
  args: {
    cards: Array.from({ length: 12 }, (_, index) => card(index, longText)),
  },
};
