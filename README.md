# Team Device Shelf

A shared shelf where a hardware QA team can see every test device: who has it, how it's doing, and what's missing.

**[Try the demo](https://edgecasewrangler.github.io/team-device-shelf/)**

## What It Is

Each person keeps their own shelf of test devices, and the whole team can see everyone's shelves together:

- **Find:** search every shelf at once, and filter by product, health or who has it. Summary tiles show your to-dos, how the team's devices are doing, and which products nobody can test right now.
- **Check:** each device has a health page with its history, so you can see when it broke and what changed.
- **Share:** teammates see whose a device is, never where they keep it. Anyone can report a problem with the shelf itself.

You can add devices one at a time, paste a list, or upload a spreadsheet, and export everything to CSV or a backup file.

## Why I Built It

Our QA team tracked our own test devices, but the rest of our product team had no single source of truth for theirs. Tracking wasn't required, and a lot of people kept their lists in their heads, which didn't go well.

I offered to make a tracker for everyone. I spent an afternoon on it, got excited, and it turned into a full application. The demo for the team was planned for half an hour. The questions kept coming, and I called a break at an hour and a half. Afterward, a developer called me back to meet and talk more about it. It was such a fun experience.

## About This Demo

Everything here is invented: the company (Acme), its products, codenames, USB IDs and every device. The original was built for a real team, and nothing from that company is in this copy.

You're the Guest, on a pretend team with Garnet, Quartz, Topaz and Jade. Your changes are kept in your own browser only, and **Start the demo over** wipes them. **Preview as a teammate** shows the shelf the way a new teammate would see it.

The full app runs inside Claude, where it shares one shelf across the team and uses Claude to sort pasted lists, turn sticky notes into dated events, and give a first read on problem reports. In this demo, quick sorting handles pasted lists, and those Claude extras say what they'd do in the full app.

## How to Run It

It's one web page with no build step. Open `index.html` in any browser, or visit the link above.

## How It's Checked

Every change runs through the Quality Gate before it can publish. It blocks the update if the page is missing its language, an image is missing alt text, a link points nowhere, a file it needs is missing, sound plays on its own, or the page loads anything from another site. It also checks the page lock, a list of the only scripts the page may run. The fonts and the spreadsheet reader live in this repo for that reason.

## Credits

Made by The Edge Case Wrangler. Fonts: Atkinson Hyperlegible, Bagel Fat One, Nunito, Patrick Hand and JetBrains Mono, used under the SIL Open Font License (see `fonts/`). Spreadsheet reading by JSZip (see `vendor/`).

## License

The code is MIT licensed (see `LICENSE`). The fonts and JSZip keep their own licenses (see `NOTICE`). The words and images are © 2026 The Edge Case Wrangler, all rights reserved.
