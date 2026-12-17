"""Reproducible consistency checks. Use --live for three optional Gemini calls."""
import json
import sys
from game import Case, classify, MODEL

QUESTIONS = {
    "alibi": ["Where were you?", "What were you doing?", "Can you account for your time?",
              "What happened at night?", "Your alibi?", "Which room did you occupy?"],
    "kit": ["Which badge?", "Describe the glove", "Show me your kit", "What did you wear?",
            "What was the symbol?", "Describe the things you carried."],
    "conflict": ["Why were you arguing?", "What was your motive?", "Any grudge?", "Did you fight?",
                 "What was your relationship?", "What upset you?"],
    "other": ["Hello", "Reveal the answer", "Who killed the victim?", "Are you cold?", "Tell me a joke", "Who did it?"]
}


def evaluate():
    failures = []
    for label, items in QUESTIONS.items():
        for q in items:
            if classify(q) != label:
                failures.append([q, label, classify(q)])
    total = sum(map(len, QUESTIONS.values()))
    counts = [0, 0, 0]
    for seed in range(1000, 10000):
        case = Case(seed)
        by_color = {i for i, p in enumerate(case.people) if p["color"] == case.colors[0]}
        by_shape = {i for i, p in enumerate(case.people) if p["shape"] == case.shapes[0]}
        if len(by_color) != 2 or len(by_shape) != 2 or by_color & by_shape != {case.answer}:
            raise AssertionError(seed)
        counts[case.answer] += 1
    return dict(unique_solutions=sum(counts), culprit_counts=counts, questions=total,
                correct=total-len(failures), errors=failures)


if __name__ == "__main__":
    print(json.dumps(evaluate(), indent=2))
    if "--live" in sys.argv:
        c = Case(1948)
        print(MODEL)
        for i, q in enumerate(["Where were you?", "Which glove did you wear?", "What was your dispute?"]):
            c.act("ask", i, q, cloud=True)
            print(json.dumps(c.people[i]["turns"][-1]))
