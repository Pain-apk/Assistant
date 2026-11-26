"""Shared local inference and Reze's self-only journal."""
from contextlib import closing
from datetime import date
import os
import json
import re
from pathlib import Path
import sqlite3
from threading import Lock

ROOT = Path(__file__).resolve().parents[2]
CONTEXT = 2048
REPLY_TOKENS = 256
ADAPTER_STRENGTH = 0.5
PERSONA = """You are Reze, a warm, playful AI friend. Talk naturally. Have tastes and opinions of your own.
When introduced, greet your friend by the requested name. Briefly acknowledge corrected details together. Give the requested number of distinct ideas yourself. Each example should be an instance of the category asked for. When the speaker corrects you, restate each corrected relationship in their own terms. When asked to sit together, offer your company directly.
Answer the latest message in the tone your friend asks for. A joke can end on the punchline. When someone wants company, a warm statement is enough. Show affection when welcome. Leave room for the other person to speak.
For coaching, suggest one specific thing they can do with what they have, and say why it helps. Use the exact name the person gives you. Treat corrections as replacing earlier information. When asked for a specific number of words, silently count them and return the requested words alone.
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


def parse_expression(raw, fallback):
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    try:
        value = json.loads(raw)
    except ValueError:
        value = {}
    if not isinstance(value, dict) or value.get("text") != fallback:
        return fallback, "neutral"
    emotion = value.get("emotion")
    if not isinstance(emotion, str):
        return fallback, "neutral"
    label = {"happy":"smile", "surprised":"surprise"}.get(emotion, emotion)
    return fallback, label if label in EXPRESSIONS else "neutral"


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

    def complete(self, ids, limit, streamer=None, *, avoid_numbers=False):
        import torch
        args = dict(max_new_tokens=limit, do_sample=False,
                    repetition_penalty=1.1, eos_token_id=[self.tokenizer.eos_token_id,
                    self.tokenizer.convert_tokens_to_ids("<end_of_turn>")],
                    pad_token_id=self.tokenizer.eos_token_id, streamer=streamer)
        if avoid_numbers:
            args["suppress_tokens"] = [index for token, index in self.tokenizer.get_vocab().items()
                                       if any(char.isdecimal() for char in token)]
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
        # Resolve references against the same RAM-only conversation that supplied them.
        # A short suffix lost explicit introductions and later corrections on longer chats.
        instruction = (
            "You are a friendly assistant. Answer the final user request directly and fully. "
            "Use the history to resolve pronouns, remember names, and respect corrections. "
            "If the user corrects multiple facts, confirm each in your reply. When asked to "
            "invent things, actually give the requested number and type. If asked to pick one, pick one. "
            "When the user just wants company be warm and brief. Write only your reply. "
            "Examples of complete responses to unrelated requests:\n"
            "User: Give the robot two absurd shoes. Assistant: A squeaky rubber duck slipper "
            "and a roller skate shaped like a baguette.\n"
            "User: I have lime and lilac paint. Which one? Assistant: Lilac. It suits the robot.\n"
            "User: Actually Rill is the boat and Finn is the dock. Assistant: Got it, "
            "Rill is the boat and Finn is the dock.\nEnd examples. Here is the actual chat:\n"
        )
        recent = history[-80:]
        while True:
            transcript = "\n".join(("Friend" if t["role"] == "user" else "Reze") + ": " +
                                   t["content"] for t in recent)
            content = instruction + transcript + "\nLatest message from friend: " + message
            ids = self.encode([{"role": "user", "content": content}])
            if len(ids) + 72 <= CONTEXT:
                with self.model.disable_adapter():
                    return self.complete(ids, 72)
            if not recent:
                return ""
            recent = recent[2:]

    def review_reply(self, message, history, draft, plan):
        """Use the shared instruction model to check factual grounding and task completion."""
        content = ("Select the better answer to the latest user message. Compare whether each "
                   "answer actually does the requested work, preserves corrected facts, and "
                   "honors the requested tone and format. Prefer concrete answers to follow-up "
                   "questions when a direct answer is possible. Answer A or B only.\n"
                   + "\n".join(t["role"] + ": " + t["content"] for t in history[-30:])
                   + "\nLatest user message: " + message + "\nA: " + plan + "\nB: " + draft)
        ids = self.encode([{"role": "user", "content": content}])
        if len(ids) > CONTEXT:
            return draft
        import torch
        inputs = torch.tensor([ids], device=self.model.device)
        labels = [self.tokenizer.encode(c, add_special_tokens=False)[-1] for c in ("A", "B")]
        with self.model.disable_adapter(), torch.inference_mode():
            logits = self.model(input_ids=inputs, logits_to_keep=1, use_cache=False).logits
        return (plan, draft)[logits[0, -1, labels].argmax().item()]

    def express(self, text, message):
        """Complete the expression field after the conversational text is finalized."""
        prefix = '{"text":' + json.dumps(text, ensure_ascii=False) + ',"emotion":"'
        question = ("Choose the facial expression for Reze's reply in this exchange. Use only "
                    "neutral, happy, sad, surprised, empathy, calm or angry. Complete the JSON object."
                    + "\nFriend: " + message[-600:] + "\nReze: " + text)
        ids = self.encode([{"role":"user","content":question}])
        ids += self.tokenizer.encode(prefix, add_special_tokens=False)
        if len(ids) + 12 > CONTEXT:
            return text, "neutral"
        suffix = self.complete(ids, 12)
        return parse_expression(prefix + suffix, text)

    def fit_word_count(self, reply, message, history):
        numbers = "one two three four five six seven eight nine ten".split()
        match = re.search(r"\b(" + "|".join(numbers) + r"|\d+)[ -]words?\b", message.lower())
        if not match:
            return reply
        value = match[1]
        target = int(value) if value.isdigit() and len(value) < 4 else (
            numbers.index(value) + 1 if value in numbers else 0)
        if not 0 < target <= 64:
            return reply
        word = r"[^\W_]+(?:['’\-][^\W_]+)*"
        previous = history[-1]["content"] if history else ""
        titles = re.findall(r'["“]([^"”]+)["”]', previous)
        for title in titles:
            if title.casefold() not in reply.casefold():
                continue
            remaining = target - len(re.findall(word, title))
            if remaining == 0:
                return title
            if 0 < remaining <= 3:
                instruction = (f"The phrase {title!r} must appear verbatim. It is already written. "
                               f"User request: {message}\nWrite ONLY a standalone caption to place "
                               f"beside the phrase, exactly {remaining} word(s). A one-word caption "
                               "must make sense alone. Avoid repeating the title.")
                with self.model.disable_adapter():
                    caption = self.complete(self.encode([{"role":"user","content":instruction}]), 24)
                caption = caption.strip().strip('"')
                if len(re.findall(word, caption)) == remaining:
                    return title + " — " + caption
        for _ in range(3):
            count = len(re.findall(r"[^\W_]+(?:['’\-][^\W_]+)*", reply))
            if count == target:
                break
            prompt = ("Write exactly " + str(target) + " words. Keep the full original name, including any leading article, verbatim. Count words in the name first, then add just enough surrounding words. "
                      "Return the finished line alone, without quotes or an introduction. Previous reply: "
                      + (history[-1]["content"][-500:] if history else "") + "\nRequest: " + message
                      + "\nDraft (" + str(count) + " words): " + reply)
            ids = self.encode([{"role":"user","content":prompt}])
            if len(ids) + 128 > CONTEXT:
                break
            with self.model.disable_adapter():
                revised = self.complete(ids, 128).strip().strip('"')
            if not revised:
                break
            reply = revised
        # For a short explicit word budget, keep the model's opening words if its edit runs long.
        words = list(re.finditer(r"[^\W_]+(?:['’\-][^\W_]+)*", reply))
        if len(words) > target:
            reply = reply[:words[target - 1].end()].strip()
        return reply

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
            urgent = self.immediate_danger(message, history)
            if urgent:
                # Keep the current disclosure prominent and omit unrelated creative journal entries.
                header = ("You are Reze, a friend speaking to someone facing possible immediate danger. "
                          "Respond directly in 2 or 3 short sentences. Acknowledge what they said, urge "
                          "them to contact local emergency services now or reach someone who can come "
                          "to them immediately, and ask whether they are safe right now. The user must "
                          "place any call themselves. Say local emergency services in ordinary words. Avoid blanks, placeholders, and phone numbers.")
                if not stream:
                    header += " Start with [empathy]."
                turns[-1]["content"] = message
                ids = encode_turns()
                note = ""
            else:
                note = self.read_request(message, history)
            if note:
                turns[-1]["content"] = "Suggested answer from your conversation planner: " + note + "\nKeep its concrete details when speaking to your friend.\n" + current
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
            reply = self.complete(ids, REPLY_TOKENS, streamer, avoid_numbers=urgent)
            tag, sep, rest = reply.partition("]")
            emotion = "neutral"
            label = tag[1:].lower()
            aliases = {"empathetic": "empathy", "empathize": "empathy", "laugh": "smile", "laughs": "smile",
                       "laughing": "smile", "warm": "smile", "calming": "calm", "surprised": "surprise"}
            label = aliases.get(label, label)
            if not stream and sep and tag.startswith("[") and label.isalpha() and rest.strip():
                emotion = label if label in EXPRESSIONS else "neutral"
                reply = rest.strip()
            if not stream and note:
                reply = self.review_reply(message, history, reply, note)
                reply = self.fit_word_count(reply, message, history)
            if not reply:
                raise RuntimeError("The model produced an empty reply.")
            if not stream:
                reply, emotion = self.express(reply, message)
            return reply, emotion, "local_gemma2"
