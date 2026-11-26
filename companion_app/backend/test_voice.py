import io
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
import wave

from companion_app.backend.model_adapter import SelfJournal
from companion_app.backend.voice import validate_audio


def wav(frames, rate=16000):
    output = io.BytesIO()
    with wave.open(output, "wb") as clip:
        clip.setparams((1, 2, rate, 0, "NONE", "PCM"))
        clip.writeframes(bytes(2 * frames))
    return output.getvalue()


class VoiceAndMemoryTests(unittest.TestCase):
    def test_clip_format_and_bounds(self):
        validate_audio(wav(16000))
        for broken in (b"text", wav(0), wav(10, 8000), wav(30 * 16000 + 1), wav(10)[:-2]):
            with self.subTest(size=len(broken)), self.assertRaises(ValueError):
                validate_audio(broken)

    def test_journal_rolls_over_and_second_session_reuses_today(self):
        with TemporaryDirectory() as folder:
            journal = SelfJournal(Path(folder) / "self.sqlite3")
            journal.today(lambda _: "A first idea")
            with sqlite3.connect(journal.path) as db:
                db.execute("DELETE FROM journal")
                db.executemany("INSERT INTO journal VALUES (?,?)",
                               [(f"2000-01-{i:02d}", f"Interest {i}") for i in range(1, 6)])
            def compose(prior):
                self.assertEqual(prior, [f"Interest {i}" for i in range(1, 6)])
                return "I would like to draw paper boats."
            recent = journal.today(compose)
            self.assertEqual(len(recent), 5)
            self.assertNotIn("Interest 1", recent)
            self.assertEqual(SelfJournal(journal.path).today(None), recent)

if __name__ == "__main__":
    unittest.main()
