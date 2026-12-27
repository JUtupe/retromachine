import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useMemo, useRef } from "react";
import {
  createTeamReactionDetector,
  type Reaction,
} from "shared/model/retro/reactions";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import {
  RetroContext,
  type RetroContextValue,
} from "@/context/retro/RetroContext.context";
import { useRetro } from "@/context/retro/RetroContext.hook";
import type { Effects } from "./canvas/createEffects";
import { ReactionOverlay } from "./ReactionOverlay";
import {
  type ReactionListener,
  ReactionsContext,
  type ReactionsContextValue,
  type ShownReaction,
  type TeamReactionListener,
} from "./ReactionsContext.context";
import { ReactionWheel } from "./ReactionWheel";
import { reactionScreenProps, reactionUserProps } from "./targets";

const people = ["Ty", "Ola", "Kuba", "Marta"].map((nick, index) => ({
  id: String(index),
  nick,
  email: "",
  avatar_link: "",
}));
const [me, ...bots] = people;
const cards = ["Długie daily", "Demo u klienta", "Szybkie review"];

const pick = <Item,>(items: readonly Item[]) =>
  items[Math.floor(Math.random() * items.length)];

const createReaction = (): Reaction => {
  const place = { x: Math.random(), y: Math.random() };
  return pick<Reaction>([
    { type: "tomato", target: { type: "card", cardId: pick(cards), ...place } },
    { type: "tomato", target: { type: "user", userId: pick(people).id } },
    { type: "rose", target: { type: "card", cardId: pick(cards), ...place } },
    { type: "plus", count: 1 + Math.floor(Math.random() * 6) },
    { type: "confetti", power: Math.random(), angle: Math.random() - 0.5 },
    { type: "clap" },
  ]);
};

/** The rest of the team does the same thing on their own places. */
const follow = (reaction: Reaction): Reaction => {
  if (reaction.type !== "tomato" && reaction.type !== "rose") return reaction;
  const place = { x: Math.random(), y: Math.random() };
  return { ...reaction, target: { type: "screen", ...place } };
};

interface FakeRetroProps {
  /** Milliseconds between reactions of the made-up teammates; 0: none. */
  botsInterval: number;
  /** They repeat after me, so everything becomes a show of the whole team. */
  areBotsFollowing: boolean;
}

/** A retro without a server, with a team that reacts on its own. */
function FakeRetro({ botsInterval, areBotsFollowing }: FakeRetroProps) {
  const retro = useRetro();
  const effects = useRef<Effects | null>(null);
  const listeners = useRef(new Set<ReactionListener>());
  const teamListeners = useRef(new Set<TeamReactionListener>());
  const detect = useRef(createTeamReactionDetector());

  const reactions = useMemo<ReactionsContextValue>(() => {
    const show = (shown: ShownReaction) => {
      for (const listener of listeners.current) listener(shown);
      const { userId, reaction } = shown;
      const together = detect.current(
        userId,
        reaction.type,
        people.length,
        Date.now(),
      );
      if (!together) return;
      for (const listener of teamListeners.current) listener(together);
    };
    const showMine = (reaction: Reaction, origin?: ShownReaction["origin"]) => {
      show({ userId: me.id, reaction, origin });
      if (!areBotsFollowing) return;
      bots.forEach(({ id }, index) => {
        setTimeout(
          () => show({ userId: id, reaction: follow(reaction) }),
          250 * (index + 1),
        );
      });
    };
    return {
      isActive: true,
      myId: me.id,
      react: (reaction, origin) => {
        showMine(reaction, origin);
        return true;
      },
      addPlus: () => showMine({ type: "plus", count: 1 }),
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => {
          listeners.current.delete(listener);
        };
      },
      subscribeToTeam: (listener) => {
        teamListeners.current.add(listener);
        return () => {
          teamListeners.current.delete(listener);
        };
      },
      effects,
    };
  }, [areBotsFollowing]);

  useEffect(() => {
    if (botsInterval === 0) return;
    const interval = setInterval(() => {
      const shown = { userId: pick(bots).id, reaction: createReaction() };
      for (const listener of listeners.current) listener(shown);
    }, botsInterval);
    return () => clearInterval(interval);
  }, [botsInterval]);

  const value = useMemo<RetroContextValue>(
    () => ({
      ...retro,
      roomState: "group",
      teamUsers: people,
      activeUsers: people.map(({ id }) => ({
        userId: id,
        avatar_link: "",
        role: "USER",
        isReady: false,
        isCreatingTask: false,
        writingInColumns: new Set(),
      })),
    }),
    [retro],
  );

  return (
    <RetroContext value={value}>
      <ReactionsContext value={reactions}>
        <div className="flex h-175 flex-col">
          <header className="z-30 flex justify-end gap-1 bg-walnut p-2">
            {people.map(({ id, nick }) => (
              <UserAvatar key={id} name={nick} {...reactionUserProps(id)} />
            ))}
          </header>
          <ReactionOverlay />
          <div
            {...reactionScreenProps}
            className="grid grow auto-rows-min grid-cols-3 gap-3 p-3"
          >
            {cards.map((text) => (
              <div
                key={text}
                data-card-id={text}
                className="h-35 rounded-xl border bg-note p-3 text-note-foreground"
              >
                {text}
              </div>
            ))}
          </div>
          <ReactionWheel aim={null} className="z-30 mb-2 ml-4 shrink-0" />
        </div>
      </ReactionsContext>
    </RetroContext>
  );
}

const meta = {
  title: "retro/reactions/Reactions",
  component: FakeRetro,
  args: { botsInterval: 0, areBotsFollowing: false },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof FakeRetro>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Alone: Story = {};
export const LivelyTeam: Story = { args: { botsInterval: 700 } };
export const Together: Story = { args: { areBotsFollowing: true } };
