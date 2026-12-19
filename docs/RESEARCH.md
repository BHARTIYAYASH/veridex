# Research and document guide

## Start with a claim

Save a copy of the urban trees example or create your own claim. A short, testable statement works best. In **Research**, choose **Find sources** to submit the editable search text. Search hits are temporary. Open the publication, read the context and choose **Add to evidence** on a saved investigation. Edit the note and assign a relationship. The default is Context. Search never silently changes the evidence.

**Check evidence** compares the statement against the text in the selected tab. Switch between saved evidence and web results. Review the top matches and open the links before recording a conclusion. **Copy findings** copies the statement, preliminary result, per-passage classifications, excerpts and source links. Copied text can contain private notes. The normal report contains your saved work. Running the check does not overwrite it.

## What leaves the machine

- A submitted search query and ordinary connection metadata go to the [Wikipedia search API](https://www.mediawiki.org/wiki/API:Search), [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) and [Europe PMC](https://europepmc.org/RestfulWebService). No API keys or subscriptions are needed. Availability and rate limits vary. Do not search confidential text.
- The Express server calls fixed providers. It never opens arbitrary article URLs. Results can include partial snippets, catalog titles and shortened abstracts. Title-only results cannot be checked. Provider failures produce partial results with a warning, or an error if all fail.
- Opening a publication contacts the publisher. Adding evidence persists your chosen content in MongoDB. If you set MONGODB_URI to a remote database, saved data goes there.
- The default installation downloads two pinned model revisions from Hugging Face into the ignored .cache/ai directory on demand. Run npm run check:ai once with internet access to warm the cache. No inference API receives your text. The app runs models locally on the CPU through Transformers.js. Keep the cache for offline analysis.

## How to read a check

[MiniLM](https://huggingface.co/Xenova/all-MiniLM-L6-v2) embeds the statement and text. Veridex sorts normalized vectors by their dot product. Similarity compares subject matter. A strong rebuttal can be highly relevant.

[MobileBERT MNLI](https://huggingface.co/Xenova/mobilebert-uncased-mnli) treats each passage as a premise and the statement as a hypothesis. A model label of entailment or contradiction with softmax score at least 0.78 gives Supports or Challenges. Other results and pairs longer than 512 tokens are Unclear. This is a heuristic threshold, not a calibrated probability of truth. The model can miss negations, dates, quantities, attribution and scientific caveats. It works best in English.

One or more matches in both directions yields Conflicting passages. With matches in just one direction the app reports possible support or contradiction. No directional match gives Insufficient evidence. The check uses up to 20 text-bearing entries in display order before ranking. Saved checks use cited original passages followed by notes, removing identical text from the same URL. Notes can reflect a user's interpretation. Multiple excerpts can come from one publication. No source credibility score, independent corroboration count or automatic true/false verdict is implied.

## Read a document

From a saved claim choose **Argument map → Extract points**. Optionally select a saved source. Import a document or paste a passage. If the document is long, choose a section before editing. Each section is limited to 32,000 characters. Review up to 200 sentences at once, each up to 1,000 characters. Split excessively long passages manually. Choose **Rank by relevance**, select up to 12 sentences and choose **Analyze selected with local AI**. Review the suggested roles and shorten the point text to 500 characters where necessary. The original excerpt stays attached. Only chosen points are saved.

- TXT and Markdown require UTF-8. PDF.js reads selectable PDF text locally in the browser. Scans need separate OCR. Unlock protected documents before import. Headers, multiple columns and unusual fonts can alter reading order.
- DOCX extraction reads the main Word XML paragraphs in the browser. The main XML part is limited to 6 MB. It skips embedded images, headers and footers. Legacy binary DOC uses a worker in the local Node server with a 10-second limit. Convert unsupported variants to DOCX.
- Imports are limited to 10 MiB, one million extracted characters and 150 PDF pages. Use trusted documents. The original files are not saved by Veridex.

## Reproduce the checks

Run npm ci, npm run build, npm test, npm run check:ai, node smoke.mjs and node research-smoke.mjs. The browser scripts use headless Edge and disposable MongoDB databases. The research script performs a real public search, uses both local models, generates small PDF and DOCX fixtures and checks saving a citation after reload. If .cache/word-sample.doc is present, it also tests [Apache POI's simple Word 97 fixture](https://github.com/apache/poi/blob/trunk/test-data/document/simple.doc). External services can be slow or unavailable. The deterministic test suite uses fake provider responses for failures and duplicates.
