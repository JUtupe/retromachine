import {
  ArrowLeftIcon,
  Layers3Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DEFAULT_POKER_DECKS,
  type PokerDeck,
  type PokerDeckId,
  type PokerDeckResponse,
} from "shared/model/poker/poker.types";
import { toast } from "sonner";
import { TeamService } from "@/api/Team.service";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { showError } from "@/lib/showError";
import { DeckEditor } from "@/views/poker/components/DeckEditor";

type DeckPickerProps = {
  teamId: string;
  selectedDeck: PokerDeck;
  onDeckChange: (deckId: PokerDeckId) => void;
};

type EditorState =
  | { mode: "list" }
  | { mode: "edit"; deck?: PokerDeckResponse };

export const DeckPicker: React.FC<DeckPickerProps> = ({
  teamId,
  selectedDeck,
  onDeckChange,
}) => {
  const { t } = useTranslation(["poker", "common"]);
  const [isOpen, setIsOpen] = useState(false);
  const [decks, setDecks] =
    useState<readonly PokerDeckResponse[]>(DEFAULT_POKER_DECKS);
  const [editor, setEditor] = useState<EditorState>({ mode: "list" });
  const [deckToDelete, setDeckToDelete] = useState<PokerDeckResponse | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const refresh = useCallback(
    () =>
      TeamService.getPokerDecks(teamId)
        .then(setDecks)
        .catch(() => {
          showError("poker_decks", t("picker.loadError"));
        }),
    [teamId, t],
  );

  useEffect(() => {
    if (isOpen) void refresh();
  }, [isOpen, refresh]);

  const selectDeck = (deckId: PokerDeckId) => {
    onDeckChange(deckId);
    setIsOpen(false);
  };

  const deleteDeck = async (deck: PokerDeckResponse) => {
    setIsDeleting(true);
    try {
      await TeamService.deletePokerDeck(teamId, deck.id);
      toast.success(t("deletion.deleted", { name: deck.name }));
    } catch {
      showError("poker_decks", t("deletion.error"));
    } finally {
      setIsDeleting(false);
      setDeckToDelete(null);
    }
    await refresh();
  };

  /** Default decks are named by the app, team decks by people. */
  const getDeckName = ({ id, name }: PokerDeck) =>
    id === "tshirt" || id === "standard" ? t(`defaultDecks.${id}`) : name;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) setEditor({ mode: "list" });
      }}
    >
      <DialogTrigger
        render={
          <Button data-testid="deck-picker">
            <Layers3Icon data-icon="inline-start" />
            {getDeckName(selectedDeck)}
          </Button>
        }
      />
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
        {editor.mode === "edit" ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Button
                  aria-label={t("editor.backToList")}
                  size="icon"
                  variant="ghost"
                  onClick={() => setEditor({ mode: "list" })}
                >
                  <ArrowLeftIcon />
                </Button>
                {editor.deck ? t("editor.editTitle") : t("editor.newTitle")}
              </DialogTitle>
              <DialogDescription>{t("editor.description")}</DialogDescription>
            </DialogHeader>
            <DeckEditor
              teamId={teamId}
              deck={editor.deck}
              onCancel={() => setEditor({ mode: "list" })}
              onSaved={async (saved, created) => {
                setEditor({ mode: "list" });
                if (created) {
                  selectDeck(saved.id);
                } else {
                  await refresh();
                }
              }}
            />
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("picker.title")}</DialogTitle>
              <DialogDescription>{t("picker.description")}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-3">
              {decks.map((deck) => {
                const isSelected = selectedDeck.id === deck.id;
                return (
                  <div key={deck.id} className="relative">
                    <Button
                      data-testid={`deck-${deck.id}`}
                      aria-pressed={isSelected}
                      className="h-full w-full flex-col gap-4 p-4 whitespace-normal"
                      variant={isSelected ? "default" : "outline"}
                      onClick={() => selectDeck(deck.id)}
                    >
                      <DeckBack />
                      <span className="flex flex-col gap-1 text-center">
                        <span>{getDeckName(deck)}</span>
                        <span className="text-xs opacity-70">
                          {deck.cards.join(", ")}
                        </span>
                      </span>
                    </Button>
                    {deck.source === "team" && (
                      <div className="absolute top-2 right-2 flex gap-1">
                        <Button
                          aria-label={t("picker.editDeck", { name: deck.name })}
                          size="icon-sm"
                          variant="secondary"
                          onClick={() => setEditor({ mode: "edit", deck })}
                        >
                          <PencilIcon />
                        </Button>
                        <Button
                          aria-label={t("picker.deleteDeck", {
                            name: deck.name,
                          })}
                          size="icon-sm"
                          variant="destructive"
                          onClick={() => setDeckToDelete(deck)}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}

              <Button
                data-testid="deck-create"
                className="h-auto min-h-48 flex-col gap-3 border-dashed p-4 whitespace-normal"
                variant="outline"
                onClick={() => setEditor({ mode: "edit" })}
              >
                <PlusIcon className="size-8" />
                <span>{t("picker.addDeck")}</span>
              </Button>
            </div>
          </>
        )}

        <Dialog
          open={deckToDelete !== null}
          onOpenChange={(open) => {
            if (!open && !isDeleting) setDeckToDelete(null);
          }}
        >
          <DialogContent showCloseButton={false} forceOverlay>
            <DialogHeader className="bg-destructive text-destructive-foreground">
              <DialogTitle>{t("deletion.title")}</DialogTitle>
            </DialogHeader>
            <DialogDescription className="text-foreground">
              {t("deletion.description", { name: deckToDelete?.name ?? "" })}
            </DialogDescription>
            <DialogFooter>
              <Button
                data-testid="deck-delete-cancel"
                variant="outline"
                disabled={isDeleting}
                onClick={() => setDeckToDelete(null)}
              >
                {t("common:cancel")}
              </Button>
              <Button
                data-testid="deck-delete-confirm"
                variant="destructive"
                disabled={isDeleting}
                onClick={() => deckToDelete && deleteDeck(deckToDelete)}
              >
                <Trash2Icon data-icon="inline-start" />
                {t("deletion.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
};

const DeckBack: React.FC = () => {
  return (
    <span className="relative block h-24 w-20" aria-hidden="true">
      <span className="absolute inset-1 rotate-[-10deg] rounded-lg border-2 border-primary-foreground/60 bg-secondary shadow-sm" />
      <span className="absolute inset-1 rotate-[10deg] rounded-lg border-2 border-primary-foreground/60 bg-secondary shadow-sm" />
      <span className="absolute inset-1 flex items-center justify-center rounded-lg border-2 border-primary-foreground/60 bg-secondary shadow-sm">
        <span className="size-10 rotate-45 rounded-md border-2 border-primary/40" />
      </span>
    </span>
  );
};
