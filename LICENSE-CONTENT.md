# Content license

The learning content of Tiltas is licensed under
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

This covers:

- `src/content/`: tasks, glossaries and link descriptions;
- `src/data/`: the public word ranking and checked task words.

You may share and adapt it for any purpose, including commercially, if you credit
"Tiltas (tiltas-edu.github.io)", link to the license and say what you changed.

## Voice

The recordings of words and task texts in `public/audio/` are read by a synthetic voice, not by a person. They are made with
[Reginutė](https://github.com/RobertasTa/reginute) (`lt_LT-reginute1-medium`) by Robertas Tarasevičius, CC BY 4.0:

- trained on the [LIEPA](https://www.raštija.lt/liepa) speech corpus of Vilnius University and partners, CC BY 4.0;
- stress dictionary based on `g2p-lt-lexicon` by Arūnas Smaliukas, CC BY 4.0;
- run with Piper by Michael Hansen and the Open Home Foundation.

Changes: slower speech and our own stress marks for words missing from the dictionary (`scripts/voice/stress.json`).

The code (everything else) is under the MIT License in [LICENSE](LICENSE).

Real textbook tasks are not part of this repository and are not covered by this license.
