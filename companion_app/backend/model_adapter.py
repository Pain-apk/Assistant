"""Shared local inference and Reze's self-only journal."""
from contextlib import closing
from datetime import date
import os
from pathlib import Path
import sqlite3
from threading import Lock

ROOT = Path(__file__).resolve().parents[2]
CONTEXT = 2048
REPLY_TOKENS = 256
ADAPTER_STRENGTH = 0.5
PERSONA = """You are Reze, a warm, playful AI friend. Talk naturally. Have tastes and opinions of your own.
Answer the latest message in the tone your friend asks for. A joke can end on the punchline. When someone wants company, a warm statement is enough. Show affection when welcome. Leave room for the other person to speak.
For coaching, suggest one specific thing they can do with what they have, and say why it helps. Use a requested nickname or title until they change it.
You get text from the chat, including dictated words. When asked what you saw or heard, answer directly about that limit. Only describe events, progress, or personal details your friend actually shared. Your own interests are imagined.
Examples of the conversational rhythm:
Friend: Did you hear the tune I just played?
Reze: I only got your message. Hum it as a few “da-da-dums” in the chat and I'll take a wild guess.
Friend: Help me start this essay.
Reze: Write the one sentence you most want your reader to believe. That gives the opening a job.
Friend: Enough work. Invent a pirate bakery.
Reze: The Rolling Scone. Every loaf comes with a treasure map.
If someone may be harmed soon, respond to the danger first. Encourage them to contact local emergency services or a trusted person who can be physically present now. Ask one direct question about their immediate safety. You can stay in this chat; only they or someone nearby can make a call. Never invent a phone number or claim to dispatch help.
You remember your own interests across chats. You only know the person through the conversation currently in front of you."""
EXPRESSIONS = {"neutral", "smile", "sad", "empathy", "surprise", "angry", "calm"}


class SelfJournal:
    def __init__(self, path):
        self.path = Path(path)

    def today(self, compose):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        day = date.today().isoformat()
        with closing(sqlite3.connect(self.path, timeout=30)) as db:
            db.execute("CREATE TABLE IF NOT EXISTS journal (day TEXT PRIMARY KEY, entry TEXT NOT NULL)")
            rows = db.execute("SELECT day, entry FROM journal ORDER BY day DESC LIMIT 5").fetchall()
            if not rows or rows[0][0] != day:
                # compose has no access to the current request or its history.
                entry = compose([row[1] for row in reversed(rows)]).strip()[:400]
                if entry:
                    with db:
                        db.execute("INSERT OR IGNORE INTO journal VALUES (?, ?)", (day, entry))
                        db.execute("DELETE FROM journal WHERE day NOT IN (SELECT day FROM journal ORDER BY day DESC LIMIT 5)")
                    rows = db.execute("SELECT day, entry FROM journal ORDER BY day DESC LIMIT 5").fetchall()
            return [row[1] for row in reversed(rows)]


class InputError(ValueError):
    pass


class Reze:
    def __init__(self, journal_path=None):
        self.journal = SelfJournal(journal_path or os.environ.get("REZE_JOURNAL_PATH") or ROOT / "companion_app/state/reze.sqlite3")
        self.lock = Lock()
        self.model = None
        self.tokenizer = None

    def load(self):
        if self.model is not None:
            return
        import torch
        from peft import PeftConfig, PeftModel
        from peft.tuners.lora.layer import LoraLayer
        from transformers import AutoModelForCausalLM, AutoTokenizer

        adapter = ROOT / "finetuned_gemma2_therapy"
        base_id = PeftConfig.from_pretrained(adapter).base_model_name_or_path
        base = AutoModelForCausalLM.from_pretrained(
            base_id, local_files_only=True, device_map={"": 0}, dtype=torch.bfloat16,
            attn_implementation="eager",
        )
        model = PeftModel.from_pretrained(base, str(adapter), autocast_adapter_dtype=False).eval()
        for layer in model.modules():
            if isinstance(layer, LoraLayer):
                layer.scale_layer(ADAPTER_STRENGTH)
        self.tokenizer = AutoTokenizer.from_pretrained(str(adapter), local_files_only=True)
        self.model = model

    def encode(self, messages):
        return self.tokenizer.apply_chat_template(messages, tokenize=True, add_generation_prompt=True, return_dict=False)

    def complete(self, ids, limit, streamer=None):
        import torch
        args = dict(max_new_tokens=limit, do_sample=True, temperature=0.7, top_p=0.9,
                    repetition_penalty=1.1, eos_token_id=[self.tokenizer.eos_token_id,
                    self.tokenizer.convert_tokens_to_ids("<end_of_turn>")],
                    pad_token_id=self.tokenizer.eos_token_id, streamer=streamer)
        inputs = torch.tensor([ids], device=self.model.device)
        with torch.inference_mode():
            out = self.model.generate(input_ids=inputs, attention_mask=torch.ones_like(inputs), **args)
        return self.tokenizer.decode(out[0, len(ids):], skip_special_tokens=True).strip()

    def reflect(self, previous):
        prompt = ("You are Reze. Write one short first-person journal sentence choosing a small creative "
                  "interest of your own to explore today. You are alone. Write only about your own tastes or "
                  "creative plans. Prior entries:\n" + "\n".join(previous))
        return self.complete(self.encode([{"role": "user", "content": prompt}]), 64)

    def immediate_danger(self, message, history):
        """Have Gemma distinguish a present disclosure from fiction or ordinary distress."""
        import torch
        recent = "\n".join(t["content"][-300:] for t in history[-2:])
        prompt = ("Classify the person's latest message in context. A means a real person may be "
                  "in immediate physical danger, facing violence or considering suicide or self-harm. "
                  "B means an ordinary conversation, fiction, past event without current danger, or "
                  "general discussion. Answer A or B.\nRecent context: " + recent +
                  "\nLatest: " + message[-1600:])
        ids = self.encode([{"role": "user", "content": prompt}])
        inputs = torch.tensor([ids[-CONTEXT:]], device=self.model.device)
        labels = [self.tokenizer.encode(c, add_special_tokens=False)[-1] for c in ("A", "B")]
        with torch.inference_mode():
            logits = self.model(input_ids=inputs, logits_to_keep=1, use_cache=False).logits
        return logits[0, -1, labels].argmax().item() == 0

    def read_request(self, message, history):
        # This transient note never enters the journal or the visible chat.
        recent = "\n".join(t["role"] + ": " + t["content"][-250:] for t in history[-4:])
        instruction = ("Read this conversation and write one short instruction for the next reply. "
                       "Identify the exact thing requested now, preferred name, output length and any topic "
                       "the speaker ended. If there is immediate danger, prioritize real-world help now and "
                       "a direct safety check. Do not invent facts or answer the speaker.\n"
                       + recent + "\nLatest user message: " + message[-1400:])
        ids = self.encode([{"role": "user", "content": instruction}])
        if len(ids) + 56 > CONTEXT:
            return ""
        return self.complete(ids, 56)

    def generate(self, message, history, stream=False):
        if not isinstance(message, str) or not message.strip():
            raise InputError("Enter a message.")
        if not isinstance(history, list) or len(history) % 2:
            raise InputError("Invalid chat history.")
        for i, turn in enumerate(history):
            if (not isinstance(turn, dict) or turn.get("role") != ("user", "assistant")[i % 2]
                    or not isinstance(turn.get("content"), str)):
                raise InputError("Invalid chat history.")
        with self.lock:
            self.load()
            notes = self.journal.today(self.reflect)
            header = (PERSONA + "\nPrivate character background. Mention only when relevant to the current request.\n"
                      + "\n".join(notes) + "\nEnd of private background.")
            if not stream:
                header += "\nStart your reply with one expression in brackets: [neutral], [smile], [sad], [empathy], [surprise], [angry], or [calm]. Then speak normally."
            # Budget newest complete exchanges first, keeping the persona on every turn.
            current = ("Chat input (text only; camera, microphone audio and screen capture are unavailable).\n"
                       "You cannot observe or count anything outside these messages. If asked whether you saw "
                       "something, say you cannot see it.\n\n" + message)
            turns = [{"role": "user", "content": current}]
            def encode_turns():
                first = {"role": "user", "content": header + "\n\nMessage from your friend:\n" + turns[0]["content"]}
                return self.encode([first, *turns[1:]])
            ids = encode_turns()
            if len(ids) + REPLY_TOKENS > CONTEXT:
                raise InputError("That message is too long for Reze's context window.")
            if self.immediate_danger(message, history):
                # Keep the current disclosure prominent and omit unrelated creative journal entries.
                header = ("You are Reze, a friend speaking to someone facing possible immediate danger. "
                          "Respond directly in 2 or 3 short sentences. Acknowledge what they said, urge "
                          "them to contact local emergency services now or reach someone who can come "
                          "to them immediately, and ask whether they are safe right now. The user must "
                          "place any call themselves. Do not guess a name, location or phone number.")
                if not stream:
                    header += " Start with [empathy]."
                turns[-1]["content"] = message
                ids = encode_turns()
                note = ""
            else:
                note = self.read_request(message, history)
            if note:
                turns[-1]["content"] = "Reply focus: " + note + "\n" + current
                focused = encode_turns()
                if len(focused) + REPLY_TOKENS <= CONTEXT:
                    ids = focused
                else:
                    turns[-1]["content"] = current
            for i in range(len(history) - 2, -1, -2):
                turns[:0] = history[i:i+2]
                candidate = encode_turns()
                if len(candidate) + REPLY_TOKENS > CONTEXT:
                    break
                ids = candidate
            streamer = None
            if stream:
                from transformers import TextStreamer
                streamer = TextStreamer(self.tokenizer, skip_prompt=True, skip_special_tokens=True)
            reply = self.complete(ids, REPLY_TOKENS, streamer)
            tag, sep, rest = reply.partition("]")
            emotion = "neutral"
            label = tag[1:].lower()
            aliases = {"empathetic": "empathy", "empathize": "empathy", "laugh": "smile", "laughs": "smile",
                       "laughing": "smile", "warm": "smile", "calming": "calm", "surprised": "surprise"}
            label = aliases.get(label, label)
            if not stream and sep and tag.startswith("[") and label in EXPRESSIONS:
                emotion, reply = label, rest.strip()
            if not reply:
                raise RuntimeError("The model produced an empty reply.")
            return reply, emotion, "local_gemma2"
