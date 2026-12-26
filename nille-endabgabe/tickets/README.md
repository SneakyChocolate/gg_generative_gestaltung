# Ticket system

## Status = folder

```
backlog/   planned
doing/     in progress (max. 2 at a time)
done/      reviewed and accepted
```

Moving a ticket = changing its status: `git mv tickets/backlog/NS-004-*.md tickets/doing/`

## Header of every ticket

```
Milestone: M1 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-002
```

| Field | Values |
|---|---|
| Category | `infra`, `sim`, `render-s1`, `render-s2`, `render-s3`, `director`, `look`, `research`, `decision`, `docs` |
| Priority | **P0** without it the submission fails · **P1** makes the grade · **P2** nice if there is time |
| Size | **S** < 1 h · **M** one afternoon · **L** several days (better split it then) |
| Assignee | `agent` (Claude/subagent) · `human` (you: read, decide, photograph, email) |

⚠ in the overview = contains an open decision that must be made before starting.

## Numbers

| Range | Milestone |
|---|---|
| NS-001–010 | M1 Foundation |
| NS-011–019 | M2 Rule system + station 1 |
| NS-021–026 | M3 Station 2 + performance gate |
| NS-031–039 | M4 Station 3 rough build |
| NS-041–046 | M5 Look + dramaturgy |
| NS-051–054 | M6 Wrap-up |
| NS-061–062 | M7 Submission |
| NS-081–088 | Rework of 24.12.2026: metamorphosis, detailed ants, macro world |
| NS-089–092 | Contrast, varied worlds, visible rules |
| NS-093–101 | Improvements after the first full version: nest, elastic ants, plants, selection |
| NS-102–110 | Human: research, decisions, photos, talk |
| NS-111–125 | M8 Polish after the audit of 26.12.2026 |

## Workflow with subagent

1. Move the ticket to `doing/`, settle open decisions (⚠) beforehand and write them into the ticket.
2. Start the agent with: *“Read `nille-endabgabe/tickets/CONTEXT.md` and `nille-endabgabe/tickets/doing/NS-XXX-….md`. Implement the ticket, check all points under ‘Done when’, and append a section ‘Result’.”*
3. Review: read the Result, watch the video/look at the screenshot, check the diff.
4. Accepted → `done/`. Not accepted → note in the ticket, try again.

Tickets without mutual dependencies can go to subagents in parallel. The dependencies are listed in [BOARD.md](BOARD.md).

## New ticket

Template: [TEMPLATE.md](TEMPLATE.md). Keep it small: one visible result per ticket.
