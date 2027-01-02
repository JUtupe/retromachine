import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import type { Card } from "shared/model/retro/retroRoom.interface";
import {
  compareLetters,
  compareVectors,
  groupBySimilarity,
  type Similarity,
} from "../domain/similar-cards";
import { EmbeddingModel } from "./embedding.model";

/** Chosen on the groups that teams made themselves, see docs/similar-cards.md. */
const MEANING_THRESHOLD = 0.38;
const LETTERS_THRESHOLD = 0.24;
/** Cards like "+1" say too little to compare them. */
const MIN_TEXT_LENGTH = 4;

/**
 * Finds cards about the same thing. Without the model (it is only in the
 * production image) or when it fails, it compares the letters of the cards.
 */
@Injectable()
export class SimilarCardsFinder implements OnModuleDestroy {
  private readonly logger = new Logger(SimilarCardsFinder.name);
  private readonly model = process.env.SIMILARITY_MODEL_DIR
    ? new EmbeddingModel(process.env.SIMILARITY_MODEL_DIR)
    : null;

  /** Called when the cards are about to be grouped, so that nobody waits. */
  prepare() {
    this.model?.load();
  }

  /** The ids of the cards in each group; a group never leaves its column. */
  async find(cards: Card[]): Promise<string[][]> {
    const compared = cards.filter(
      (card) => card.text.trim().length >= MIN_TEXT_LENGTH,
    );
    if (compared.length < 2) return [];

    const { similarity, threshold } = await this.compare(
      compared.map((card) => card.text),
    );
    const columnIds = new Set(compared.map((card) => card.columnId));
    return [...columnIds].flatMap((columnId) => {
      const indexes = [...compared.keys()].filter(
        (index) => compared[index].columnId === columnId,
      );
      const inColumn = indexes.map((a) => indexes.map((b) => similarity[a][b]));
      return groupBySimilarity(inColumn, threshold).map((group) =>
        group.map((index) => compared[indexes[index]].id),
      );
    });
  }

  onModuleDestroy() {
    this.model?.stop("The server is closing");
  }

  private async compare(
    texts: string[],
  ): Promise<{ similarity: Similarity; threshold: number }> {
    if (this.model) {
      try {
        const vectors = await this.model.embed(texts);
        return {
          similarity: compareVectors(vectors),
          threshold: MEANING_THRESHOLD,
        };
      } catch (reason) {
        this.logger.error(`Comparing letters instead of meaning: ${reason}`);
      }
    }
    return {
      similarity: compareLetters(texts),
      threshold: LETTERS_THRESHOLD,
    };
  }
}
