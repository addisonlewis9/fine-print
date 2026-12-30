# Fine Print • Privacy Scanner

A Chrome extension by Addison Lewis that helps readers check what a website says about their information before accepting terms.

The toolbar scanner looks for English-language disclosures about sharing, retention, advertising, AI training and user choices. Expand a topic to compare a flagged passage with its source. The optional corner widget detects consent prompts and counts other hostnames in page resource timing entries. Cached or missing entries are possible. A hostname alone cannot establish what data was sent.

## Try locally

Run `python3 -m http.server 8080 --bind 127.0.0.1` in this directory and visit http://127.0.0.1:8080/ for fictional sites and simulated resource loads. The sample sites use the same analysis engine as the extension. Open /popup.html to analyze pasted text locally.

## Build and test

- Run `node privacy-test.mjs` with Node 22.12+ to check policy matching and link discovery.
- Run `python3 build-scanner.py` to bundle engine.js and widget.js into corner.js and package the extension without the demo.
- Extract Fine-Print.zip, open chrome://extensions, enable Developer mode, and choose Load unpacked with the extracted folder. Click the toolbar icon on a regular website. The optional widget asks for site access separately.

Keyword matching may miss exceptions or misread a policy. Read the original document before deciding what to share.

[Privacy policy](https://gist.github.com/addisonlewis9/fa30000c1ae62acd525c353b6112a7ad)
