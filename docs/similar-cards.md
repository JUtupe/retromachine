# Similar cards

During grouping the facilitator can press "Ułóż podobne". The API looks for cards
of one column that are about the same thing and sends them to everyone in the room
as suggestions. Nothing is joined until somebody accepts a suggestion.

## How it works

1. `EmbeddingModel` turns each card into a vector. It runs the model as WebAssembly
   in a worker thread, so that the rooms do not wait for it.
2. `groupBySimilarity` joins the most alike cards, for as long as the cards of a
   group are on average alike enough.
3. `RetroRoom.suggestions` keeps the groups. The order of the cards in the room does
   not change, so taking the suggestions back restores the board.
4. The web app shows new suggestions card by card (`useSuggestions`).

The worker starts when a retro enters the grouping and stops after 15 minutes
without work. It needs up to 1 GB of memory and a few seconds to start.

Without the model, or when it fails, the API compares the letters of the cards.
This is how it works locally and in the end-to-end tests.

## The model

[bekko-embedding-v1-a25m](https://huggingface.co/hotchpotch/bekko-embedding-v1-a25m)
(MIT license, 235 MB with the tokenizer). The `Dockerfile` downloads a pinned version
into the API image and sets `SIMILARITY_MODEL_DIR`. Cards never leave the server.

To use it locally, put `model.onnx`, `tokenizer.json` and `tokenizer_config.json` in
one directory and set `SIMILARITY_MODEL_DIR` in `.env`.

## Quality

Measured in January 2027 on 43 finished retros of 9 teams, against the groups that the
teams made. Precision: how many of the suggested pairs the team had joined too.
Recall: how many of the pairs of the team were suggested.

| | Threshold | Precision | Recall | Suggestions per retro |
| --- | --- | --- | --- | --- |
| Model | 0.38 | 0.65 | 0.31 | 5.0 |
| Letters | 0.24 | 0.62 | 0.19 | 3.6 |

The thresholds prefer precision, as a wrong suggestion costs the team more than a
missing one. They were chosen on the same retros, so expect slightly worse results.
One pair in three is wrong: this is why there is no "accept all". Each model needs
a threshold of its own.
