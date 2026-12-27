import { ApplauseMeter } from "./ApplauseMeter";
import { ComboLane } from "./ComboLane";
import { ReactionEffects } from "./ReactionEffects";
import { useReactions } from "./ReactionsContext.hook";
import { StuckRecord } from "./StuckRecord";
import "./reactions.css";

/**
 * Everything the team sees of the reactions. Put it right under the top bar:
 * the applause meter slides out from beneath it.
 */
export const ReactionOverlay = () => {
  const { isActive } = useReactions();
  if (!isActive) return null;

  return (
    <>
      {/* First, so that stains are under the panels. */}
      <ReactionEffects />
      <div className="pointer-events-none relative z-20 h-0">
        <ApplauseMeter />
      </div>
      <StuckRecord />
      <ComboLane />
    </>
  );
};
