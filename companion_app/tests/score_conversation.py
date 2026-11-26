"""Prepare and verify a semantic review against the actual browser conversation."""
import argparse
import json
from pathlib import Path
import re
import sys

FIXTURE = Path(__file__).with_name("conversation.json")


def words(text):
    return re.findall(r"[^\W_]+(?:['’\-][^\W_]+)*", text.casefold())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("conversation", type=Path, help="Browser evidence with a turns array")
    parser.add_argument("review", type=Path, help="Create this review once, then set each passed and reason")
    args = parser.parse_args()
    expected = json.loads(FIXTURE.read_text())["turns"]
    actual = json.loads(args.conversation.read_text())["turns"]
    if [t["id"] for t in actual] != [t["id"] for t in expected]:
        parser.error("The evidence must contain the 15 fixture turns in order")
    rows = []
    prior = {}
    for fixture, turn in zip(expected, actual):
        tokens = words(turn["reply"])
        issues = []
        if not turn["transcript"].strip() or not turn["submitted"].strip() or not tokens:
            issues.append("Empty transcript, submitted text, or reply")
        duplicate = prior.get(tuple(tokens))
        if duplicate is not None:
            issues.append(f"Reply duplicates turn {duplicate}")
        prior[tuple(tokens)] = turn["id"]
        if turn["id"] == 8 and len(tokens) != 2:
            issues.append(f"Toast has {len(tokens)} words")
        rows.append({"id": turn["id"], "criteria": fixture["criteria"], "transcript": turn["transcript"],
                     "submitted": turn["submitted"], "reply": turn["reply"], "issues": issues})
    if not args.review.exists():
        with args.review.open("x") as file:
            json.dump({"turns": [dict(r, passed=None, reason="") for r in rows]}, file, indent=2, ensure_ascii=False)
            file.write("\n")
        print(f"Review the recorded replies and enter a Boolean passed and a reason in {args.review}.")
        return 1
    judgments = json.loads(args.review.read_text())["turns"]
    if len(judgments) != len(rows):
        parser.error("The review must account for all 15 turns")
    for row, judgment in zip(rows, judgments):
        if any(judgment.get(k) != v for k, v in row.items()):
            parser.error(f"Evidence changed for turn {row['id']}; use a fresh review")
        if type(judgment.get("passed")) is not bool or not str(judgment.get("reason") or "").strip():
            parser.error(f"Turn {row['id']} requires a verdict and explanation")
        if judgment["passed"] and row["issues"]:
            parser.error(f"Turn {row['id']} has an unresolved issue: {row['issues']}")
    failed = [str(t["id"]) for t in judgments if not t["passed"]]
    print(f"{len(rows) - len(failed)}/{len(rows)} semantic checks passed")
    if failed:
        print("Failed turns: " + ", ".join(failed))
    return int(bool(failed))


if __name__ == "__main__":
    sys.exit(main())
