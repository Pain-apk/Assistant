#!/usr/bin/env python3
"""Stream a private local conversation with Reze."""
from companion_app.backend.model_adapter import Reze, InputError


def main():
    reze = Reze()
    history = []
    print("Reze • local AI friend   |   Type /clear for a fresh chat or /quit to exit.")
    while True:
        try:
            message = input("\nYou: ").strip()
            if message.lower() in {"exit", "quit", "q", "/quit"}:
                break
            if message == "/clear":
                history.clear()
                continue
            if message:
                print("Reze: ", end="", flush=True)
                reply, _, _ = reze.generate(message, history, stream=True)
                history.extend([{"role": "user", "content": message}, {"role": "assistant", "content": reply}])
        except InputError as error:
            print(error)
        except (EOFError, KeyboardInterrupt):
            break


if __name__ == "__main__":
    main()
