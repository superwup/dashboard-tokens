# Comptoir · Supervising an AI support agent

When an AI agent answers customers, someone still has to answer for the agent. Comptoir is a prototype of the console that person works in: it shows what the agent did, what it handed over, and where a person decides.

**[Open the live prototype](https://superwup.github.io/dashboard-tokens/)** · Designed by [Pol Goasdoué](https://www.linkedin.com/in/polgoasdoue/), coded with Claude

[![The Overview screen: 4,218 conversations in 30 days, 71.4% resolved by the agent, and the five customers waiting for a person](docs/screenshots/overview-light.png)](https://superwup.github.io/dashboard-tokens/)

This is a personal project. Comptoir is a fictional invoicing software; its customers and figures are invented and generated in the browser. There is no backend.

## Start here

1. **[Decide on a refund](https://superwup.github.io/dashboard-tokens/#/conversations/C-48213).** The agent stopped at its policy limit and drafted a reply. Approve it, edit it, take over, or send it back with an instruction.
2. **[Change what the agent may do](https://superwup.github.io/dashboard-tokens/#/settings).** Pick an action, move its level, and read the effect on last month's cases before applying it.
3. **[Break it](https://superwup.github.io/dashboard-tokens/?state=error#/).** Every screen has a loading and an error state, and an empty one wherever it lists data. The *Demo: interface state* switch in the side menu shows them.

## Design decisions

**The person decides, the agent proposes.** Overview and Conversations lead with the cases waiting for a decision. The agent never writes a help article, and nothing a customer writes can raise its level. A customer who asks for a person gets one.

**Autonomy is set per action, not globally.** There are five levels, from *Answer only* to *Act alone within limits*. The highest level allowed depends on whether the action can be undone and on who pays for a mistake. The rules are in [`src/data/autonomy.ts`](src/data/autonomy.ts).

**Every change shows its effect first.** The confidence threshold and the autonomy levels both say how many past conversations would have gone differently. Nothing changes until it is applied.

| Conversations | Agent settings, dark theme |
| --- | --- |
| ![A refund request waiting for a decision, with the agent's confidence, its unsent reply and four possible actions](docs/screenshots/conversations-light.png) | ![Actions with their level of autonomy, and the limits of the selected one](docs/screenshots/agent-settings-dark.png) |

## Buying an agent, designed for the phone

Approving a trial or fixing a failed activation often happens away from a desk, so I designed the purchase journey for the phone first: 11 flows, from choosing an agent to trial, approval, payment and cancellation.

| Choose | Approve | Know what comes next | Recover |
| --- | --- | --- | --- |
| <img src="docs/screenshots/mobile-catalogue.png" width="200" alt="The mobile catalogue: agents grouped by need, each with its price and the rule that protects the buyer"> | <img src="docs/screenshots/mobile-approval.png" width="200" alt="An approval request that lists the exact terms: product, first charge, promotion and expiry date"> | <img src="docs/screenshots/mobile-trial.png" width="200" alt="Trials about to end, with each future charge and its date"> | <img src="docs/screenshots/mobile-failure.png" width="200" alt="One agent failed to activate; the others keep working and no charge is scheduled for it"> |

The flows are designed in Figma. This repository codes the catalogue and the state of each agent, and stops before checkout.

## Screens

| Screen | What a person does there |
| --- | --- |
| [**Overview**](https://superwup.github.io/dashboard-tokens/#/) | Sees how many conversations the agent closed, how many it handed over and why, over 7, 30 or 90 days or a custom range. |
| [**Conversations**](https://superwup.github.io/dashboard-tokens/#/conversations) | Works through the handovers, reads what the agent did, and moves the confidence threshold. |
| [**Knowledge base**](https://superwup.github.io/dashboard-tokens/#/knowledge) | Sees which articles the agent uses, which ones it could not find, and decides who writes them. |
| [**Agent settings**](https://superwup.github.io/dashboard-tokens/#/settings) | Sets how much the agent may do on its own, action by action. The latest change can be undone. |
| [**Marketplace**](https://superwup.github.io/dashboard-tokens/#/marketplace) | Compares add-on agents. Each one states what it does on its own and what always waits for a person. |

## Design system

- **One source of truth.** Colours, type, spacing, radii and shadows live in [`tokens/`](tokens/). Style Dictionary builds them into CSS variables: each theme maps the same semantic roles to its own palette.
- **Three themes.** Light, high contrast and dark. Text contrast meets WCAG AA (4.5:1), checked with axe-core on the five screens in each theme and tested on the tokens themselves. The palette follows macOS system colours, darkened where text needed it.
- **Tokens you can change live.** *Interface settings*, in the side menu, edits density, colour, shape and text size. Each control names the token it writes, checks contrast as you pick, and exports the result as JSON.
- **A desktop console that works on a phone.** Up to 1020 px the menu becomes a compact bar and a second token file, [`tokens/compact.json`](tokens/compact.json), takes text and controls to finger size. A conversation or an article replaces its list instead of opening out of sight, and no page scrolls sideways from 320 px up.

## Run it locally

Requires Node 22.12 or later.

```sh
npm install
npm run dev      # builds the tokens, then starts Vite
npm run build    # builds the tokens, type-checks and builds the site
npm run lint
npm test         # figures, autonomy rules and token contrast
```

React 19, TypeScript, Vite, CSS Modules and Style Dictionary 5. Pull requests are linted, tested and built; every push to `main` is then deployed to GitHub Pages.

```
tokens/          raw palettes, semantic roles per theme, base and compact sizes
src/data/        fictional data, metrics and a fake API with realistic delays
src/screens/     the five screens
src/components/  shared parts: side menu, charts, states, date range picker
src/interface/   the Interface settings panel and its presets
```

## License

The code is under the [MIT License](LICENSE). The Figma designs and the images in `docs/screenshots/` and `public/social-preview.png` are not covered by it: © 2026 Pol Goasdoué, all rights reserved.
