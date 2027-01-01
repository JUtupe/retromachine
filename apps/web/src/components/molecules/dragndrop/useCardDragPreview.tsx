import type { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { setCustomNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/element/set-custom-native-drag-preview";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import {
  CardDragPreview,
  type DragPreviewCard,
} from "@/components/molecules/dragndrop/CardDragPreview";
import { preserveRelativeOffset } from "@/components/molecules/dragndrop/preserveRelativeOffset";

type OnGenerateDragPreview = NonNullable<
  Parameters<typeof draggable>[0]["onGenerateDragPreview"]
>;

/**
 * Replaces the browser's picture of a dragged card with `CardDragPreview`.
 * Pass `onGenerateDragPreview` to `draggable` and render `dragPreview`.
 */
export const useCardDragPreview = (cards: DragPreviewCard[]) => {
  const [container, setContainer] = useState<HTMLElement | null>(null);

  const onGenerateDragPreview = useCallback<OnGenerateDragPreview>(
    ({ location, source, nativeSetDragImage }) => {
      setCustomNativeDragPreview({
        nativeSetDragImage,
        getOffset: preserveRelativeOffset({
          element: source.element,
          input: location.initial.input,
        }),
        render({ container }) {
          setContainer(container);
          return () => setContainer(null);
        },
      });
    },
    [],
  );

  return {
    onGenerateDragPreview,
    dragPreview:
      container && createPortal(<CardDragPreview cards={cards} />, container),
  };
};
