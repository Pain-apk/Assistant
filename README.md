# Assistant

Reze is a local AI friend for text and spoken conversation, with a WebGL avatar. The Python server runs the fine-tuned Gemma 2 model on the GPU. Chat history stays in session memory. Reze maintains a small journal of her own interests.

This repository tracks the application source and its staged implementation plan. On the original workstation, start it with `./companion_app/run.sh` and open [the local app](http://127.0.0.1:8080). A fresh checkout also needs the local Gemma base, LoRA adapter, voice dependencies and avatar assets. The original workspace holds these separately.

See the [application guide](companion_app/README.md), [implementation plan](IMPLEMENTATION_PLAN.md) and [progress log](PROGRESS.md).

To continue implementation, use the [step-by-step agent handoff and starter prompt](handoff/README.md). The [progress log](PROGRESS.md#next) points to the first unfinished card.

For the post-release companion update, start with the [live review, research and implementation cards](handoff/companion-update.md).
