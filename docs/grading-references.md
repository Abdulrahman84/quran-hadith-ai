# Grading references (prototype)

When someone asks about a saying that circulates as a hadith but isn't in the six collections, Sanad
used to say only that it couldn't find it. Grading references let it say how classical hadith scholars
graded the saying, citing the scholar, book, entry and page, without taking any grade from model memory.

## Sources

| Book | Author | OpenITI text |
| --- | --- | --- |
| al-Maqasid al-Hasana | al-Sakhawi (d. 902 AH) | `0902Sakhawi.MaqasidHasana.JK001160-ara1` |
| Kashf al-Khafa | al-Ajluni (d. 1162 AH) | `1162IbnMuammadAbuFidaCajluni.KashfKhafa.JK000583-ara1` |
| al-Fawa'id al-Majmu'a | al-Shawkani (d. 1250 AH) | `1255Shawkani.FawaidMajmuca.JK001091-ara1` |

The texts come from the [OpenITI corpus](https://zenodo.org/records/17767721), pinned to a commit in
`scripts/build-grading-references.mjs`. The corpus is licensed **CC BY-NC-SA 4.0**: non-commercial use
only, with attribution, and anything built from it shared under the same licence. The books themselves
are centuries old; the licence covers OpenITI's digital editions. Check the terms before this ships,
especially if Sanad ever charges or shows ads.

## How it works

1. `node scripts/build-grading-references.mjs` downloads the three books and splits them into one record
   per numbered entry (about 6,000), with the saying, the full entry text and its page. The output,
   `data/grading-references.json`, is not committed.
2. With `GRADING_REFERENCES_PATH` set, each search asks a small model for the Arabic wording of the saying
   the question is about (none for general topics). An Arabic question of three or more words is also
   searched as written. The wording is used only to search.
3. An entry matches when most of the wording appears in its saying and most of its saying appears in the
   wording. The best match from each book is shown first and cited as "Scholars' grading".
4. The answer prompt asks the model to report the verdict attributed to the scholar by name, with any
   disagreement the entry records, and never as its own ruling.

## Known limits

- Arabic only. English answers summarise the cited Arabic entry.
- About 1% of entries are skipped where the digital text doesn't put the saying in parentheses.
- The digitised text has occasional typos; spot-check the entries used in marketing.
- Sayings worded very differently from how the books list them won't match.
