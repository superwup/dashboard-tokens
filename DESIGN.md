---
name: Comptoir
description: A native macOS and iOS console for supervising an AI support agent.
colors:
  page: "#EBEBEE"
  surface: "#FFFFFF"
  text: "#1D1D1F"
  text-muted: "#5F5F64"
  agent-blue: "#0066CC"
  agent-blue-soft: "#E5F0FD"
  handover-orange: "#B04C00"
  handover-orange-soft: "#FFF0E0"
  success: "#1A7A34"
  danger: "#D70015"
typography:
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', Inter, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
  section:
    fontSize: "17px"
    fontWeight: 600
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif"
    fontSize: "13px"
    lineHeight: 1.45
  label:
    fontSize: "12px"
rounded:
  s: "8px"
  m: "14px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "28px"
  "7": "40px"
components:
  button-primary:
    backgroundColor: "{colors.agent-blue}"
    textColor: "{colors.surface}"
    rounded: "{rounded.s}"
    height: "32px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.m}"
    padding: "20px"
---

# Design System: Comptoir

The token files in `tokens/` are the source of truth. This page explains how to use them; if the two disagree, the tokens are right.

## Overview

The console is drawn as a real macOS app: one grey across the window, a floating translucent menu, a sticky toolbar, native density. On a phone it follows iOS sizes instead of shrinking the desktop. It is calm on purpose, so that the few orange elements are the ones that need a person.

## Colors

- **Agent blue**: work done by the agent, links, focus, the main action.
- **Handover orange**: anything that waits for a person, and confidence under the threshold.
- **Green** and **red**: a good change or a success; an error or a figure to worry about.
- **Neutral**: categories, such as the initials of a Marketplace agent. A category never takes a state colour.
- Three themes (light, high contrast, dark) map the same roles to their own palette.

**The Two Hands Rule.** Blue is the agent, orange is the person. A confidence bar is orange below the threshold and blue above it, on every screen.

## Typography

System font of the device, Inter elsewhere. Weight separates headings from text more than size does, as in native apps. Figures are tabular.

| Role | Desktop | Up to 1020 px |
| --- | --- | --- |
| Page title | 17 px | 22 px |
| Section | 17 px | 19 px |
| Body | 14 / 13 px | 16 / 15 px |
| Label | 12 px | 13 px |
| Axis, chip | 11 px | 12 px |

## Layout

| Width | What changes |
| --- | --- |
| above 1360 px | The detail of an action sits beside the table |
| up to 1360 px | It opens under the selected row |
| up to 1120 px | A conversation or an article replaces its list, with one way back |
| up to 1020 px | The menu becomes a sticky bar; `tokens/compact.json` applies |
| up to 700 px | Table rows become blocks |

Blocks are 24 px apart. Page margins are 32 px, 16 px on phones.

## Elevation & Depth

Cards carry a hairline and a soft shadow; the menu floats a little higher. Bars that stay on screen (unsaved changes, messages) take the text colour as their background.

## Shapes

Controls 8 px, cards 14 px, chips fully round. The track of a segmented control is 1 px rounder than a control and its options 1 px sharper, so all of them follow the *Corner radius* setting.

## Components

- **Segmented control**: as tall as a button with its track, so both line up.
- **Confidence bar**: always with the threshold mark. Use `ConfidenceBar`, never a plain bar.
- **Selected row**: a blue tint across the row. The whole row is the target.
- **Detail header**: a single link back, named after where it goes.
- **Date range**: hangs from the toolbar on desktop, rises from the bottom on small screens.

## Do's and Don'ts

### Do:

- **Do** put what waits for a decision before charts.
- **Do** show the result of an action where the person is looking.
- **Do** use tokens for every size, radius and colour, so *Interface settings* reaches them.
- **Do** give fingers 44 px, and fields at least 16 px of text on touch screens.

### Don't:

- **Don't** mark a selection with a stripe on one side.
- **Don't** put a card inside a card; use a tint or a rule.
- **Don't** set `background` on a `select`: it removes the chevron. Use `background-color`.
- **Don't** animate the change from one page to another.
