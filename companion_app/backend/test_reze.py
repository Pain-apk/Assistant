"""Regression checks for the boundary between session and self memory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock

from companion_app.backend.model_adapter import InputError, Reze, SelfJournal


class RezeTests(unittest.TestCase):
    def test_self_journal_survives_restart_without_chat_text(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "journal.db"
            reze = Reze(path)
            reze.express = lambda text, message: (text, "smile" if text.startswith("Let") else "neutral")
            reze.load = Mock()
            reze.review_reply = lambda message, history, draft, plan: draft
            reze.immediate_danger = Mock(return_value=False)
            reze.read_request = Mock(return_value="Answer the latest question.")
            reze.reflect = Mock(return_value="I want to sketch a teapot.")
            prompts = []
            def encode(messages):
                prompts.append(messages)
                return list(range(sum(len(m["content"].split()) for m in messages)))
            reze.encode = encode
            reze.complete = Mock(return_value="[laugh] Let's draw it.")
            secret = "blueberry-test-secret"
            reply, emotion, _ = reze.generate(secret, [])
            self.assertEqual((reply, emotion), ("Let's draw it.", "smile"))
            history = [{"role": "user", "content": secret}, {"role": "assistant", "content": reply}]
            reze.generate("Which color?", history)
            self.assertIn("You are Reze", prompts[-1][0]["content"])
            self.assertIn(secret, prompts[-1][0]["content"])
            latest = prompts[-1][-1]["content"]
            self.assertIn("screen capture are unavailable", latest)
            self.assertTrue(latest.endswith("Which color?"))
            reze.reflect.assert_called_once_with([])
            self.assertEqual(SelfJournal(path).today(None), ["I want to sketch a teapot."])
            self.assertNotIn(secret.encode(), path.read_bytes())
            reze.generate("A new chat.", [])
            self.assertNotIn(secret, str(prompts[-1]))
            reze.complete.return_value = "[gentle] One more brushstroke."
            self.assertEqual(reze.generate("A nudge?", [])[:2], ("One more brushstroke.", "neutral"))
            with self.assertRaises(InputError):
                reze.generate("word " * 2048, [])


if __name__ == "__main__":
    unittest.main()

class ExpressionTests(unittest.TestCase):
    def test_generated_metadata_preserves_final_spoken_text(self):
        from companion_app.backend.model_adapter import parse_expression
        for raw, expected in [('{"text":"hello","emotion":"happy"}','smile'),
                              ('```json\n{"text":"hello","emotion":"surprised"}\n```','surprise'),
                              ('{}','neutral'), ('{"text":"hello","emotion":"unexpected"}','neutral'),
                              ('{"text":','neutral')]:
            self.assertEqual(parse_expression(raw,"hello"),("hello",expected))
