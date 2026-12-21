# Comptoir · supervising an AI support agent

A B2B dashboard prototype: the console a support team uses to watch an AI agent answer customers of **Comptoir**, a fictional invoicing software. It shows what the agent did, what it handed to a person, and where a person decides.

**Live:** https://superwup.github.io/dashboard-tokens/

All data is fictional and generated in the browser. There is no backend.

## Screens

| Screen | What a person does there |
| --- | --- |
| **Overview** | Sees how many conversations the agent closed, how many it handed over and why, over 7 / 30 / 90 days or a custom range. |
| **Conversations** | Works through the hand-overs first: reads what the agent did, then approves, edits, takes over or sends the reply back with an instruction. Moves the confidence threshold and sees how many conversations would switch side before applying it. |
| **Knowledge base** | Sees which articles the agent uses, which ones it searched for and could not find, and decides who writes the missing ones. |
| **Agent settings** | Sets, action by action, how much the agent may do on its own. Nothing changes until the change is applied, and the latest change can be undone. |
| **Marketplace** | Browses add-on agents by need, searches, filters free or paid, and sorts (ratings count only from 10 reviews). Each agent states what it does on its own and what always waits for a person. Selected agents gather in a selection bar; owned agents show their state: trial, waiting for approval, failed activation (not billed) or installed. |

## Design decisions

- **The person decides, the agent proposes.** Overview and Conversations lead with the conversations waiting for a decision. The agent never writes a help article, and nothing a customer writes can raise its level. A customer who asks for a person always gets one.
- **Autonomy is set per action, not globally.** Five levels, from *Answer only* to *Act alone within limits*. The highest level is capped by whether the action can be undone and by who pays for a mistake (see [`src/data/autonomy.ts`](src/data/autonomy.ts)).
- **Every change shows its effect first.** The threshold slider and the autonomy levels both say how many past conversations would have gone differently before anything is applied.
- **Design tokens are the single source of truth.** Colours, type, spacing, radii and shadows live in [`tokens/`](tokens/) and are built into CSS variables by Style Dictionary. Components only use semantic tokens.
- **Three themes, all at WCAG AA.** Light, high contrast and dark. The palette follows macOS system colours, with four colours darkened so text reaches 4.5:1 (see [`tokens/primitives/color.json`](tokens/primitives/color.json)).
- **Tokens you can change live.** *Interface settings* (bottom of the side menu) edits density, colours, radius, elevation, text sizes and the side menu. Each control names the token it writes, checks colour contrast as you pick, and exports the result as JSON (see [`src/interface/presets.ts`](src/interface/presets.ts)).
- **Real interface states.** Every screen handles loading and error, the data screens also handle empty, and Conversations handles a search with no results. Use the *Demo: interface state* switch in the side menu, or open a state directly: [loading](https://superwup.github.io/dashboard-tokens/?state=loading#/), [empty](https://superwup.github.io/dashboard-tokens/?state=empty#/), [error](https://superwup.github.io/dashboard-tokens/?state=error#/).
- **A desktop tool first, still usable on a phone.** The layout is built like a macOS window: floating side menu and translucent toolbars. Below 800 px the menu moves to the top and the screens stack in one column.

## Stack

React 19, TypeScript and Vite, CSS Modules, Style Dictionary 5. Deployed to GitHub Pages by GitHub Actions.

```sh
npm install
npm run dev      # builds the tokens, then starts Vite
npm run build    # type-checks, builds tokens and the site
npm run lint
```

## Project layout

```
tokens/          primitives (raw palettes) → semantic roles per theme, plus base sizes
src/data/        fictional data, metrics and a fake API with realistic delays
src/screens/     the five screens
src/components/  shared parts: side menu, charts, states, date range picker
src/interface/   the Interface settings panel and its token presets
```
