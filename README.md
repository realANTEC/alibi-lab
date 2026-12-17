# Alibi Lab

A fictional night-shift mystery for one investigator. Interview three members of an observatory, compare their equipment against two traces, challenge a false account and export the verdict. All characters and case records are synthetic.

## Run locally

Use Python 3.10 or newer and a modern browser. There are no packages to download. Extract the whole folder before starting. On Windows double-click **start.bat**, or run the following from the directory containing server.py.

```sh
python server.py --open
```

Use python3 on systems where Python 3 has that name. The default address is http://127.0.0.1:8019. For a busy port use `python server.py --open --port 8099`. Press Ctrl+C to stop. The server shares one in-memory investigation across tabs. A restart restores case 1948. Notes use local browser storage by case number. Selecting that number from New case resets its notes.

## Three-minute demo

1. Open the corridor film and duty log. They establish the rules for identifying the entrant.
2. Ask each person about their alibi, equipment and dispute. Try “Where were you?” and then “Are you sure?” to see topic memory. Each character has a separate history.
3. Open and pin the door reader and glove impression. Compare all three equipment pairs using Review & accuse. Close the comparison and challenge the person matching both traces.
4. File the accusation and download the text report. The maximum score is 50 for the correct suspect, 15 per decisive exhibit, 10 for three disputes and 10 for challenging the culprit. A wrong verdict still earns investigation credit.
5. Choose another four-digit seed or leave it blank. There are 9,000 seed values, with four story openings and a shared puzzle structure.

## Language models and privacy

Local is the default. At startup, game.py learns separate word trigram counts from the 24 lines in cases.json. Each turn samples a stylistic reaction and attaches an authoritative statement. Topic routing uses ordered regular expressions. It does not understand arbitrary questions. The three suggested prompts cover the core investigation.

Optional Gemini mode uses the Gemini REST API. Set GEMINI_API_KEY in your shell before launch, then choose **Local model → Use Gemini**. GEMINI_MODEL optionally changes the default gemini-3.1-flash-lite model. Keep credentials outside the project. A cloud turn sends the fictional voice, previous topic, current question and permitted statement to Google, subject to your account quotas or charges. Generated reactions and suggested questions are untrusted flavour text. The italic reaction never sets a clue, score or answer. Rejected responses and network errors use the local model.

Mic is available only in supporting browsers and may send audio to a browser service. It fills an editable question. Listen uses system speech synthesis where available. Text play needs neither. Do not enter private information. This is a local educational game, unsuitable for real investigations or remote hosting. The seed and open source make the solution reproducible.

## Reproduce the evaluation

```sh
python -m unittest -v
python evaluate.py
```

The first command checks game rules, memory, invalid inputs and simulated provider failure. The second checks all seeds and prints the classification errors on 24 authored prompts. With an API key, `python evaluate.py --live` additionally sends three fictional examples to Gemini. Live output varies.

## Files

- game.py contains case generation, language models, disclosure rules and scoring.
- cases.json contains the complete authored dataset. No model checkpoint is needed.
- server.py serves only the four static assets and the local JSON interface.
- index.html, app.js, style.css and ridge.svg implement the case desk and original illustrations.
- test_game.py and evaluate.py contain the repeatable checks and prompt set.

Repository: https://github.com/realANTEC/alibi-lab
