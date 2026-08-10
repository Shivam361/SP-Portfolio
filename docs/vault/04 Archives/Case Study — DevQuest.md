---
title: Case Study — DevQuest: Adaptive Gamification (MSc Dissertation)
tags: [project, case-study, unity, ml-agents, dissertation, csharp, debugging]
status: 🟡 Rewritten 2026-08-04 — accurate to codebase, supersedes prior placeholder draft
---

# 🧠 DevQuest: Adaptive Gamification

**Type:** MSc Dissertation (Solo) — Software Engineering, Staffordshire University
**Tech:** Unity 6 (C#), Unity ML-Agents, Git/GitHub, Unity MCP (AI-agent Editor automation)
**Repo:** [github.com/Shivam361/DevQuest-AdaptiveAI](https://github.com/Shivam361/DevQuest-AdaptiveAI)
**Status note:** grade already finalised — this write-up reflects post-submission engineering work, not exam claims

> ⚠️ The previous draft of this case study overstated the ML system (claimed trained PyTorch agents adjusting "enemy spawn rates, health pools" — the game has no combat) and claimed a completed statistical comparison that never ran. Rewritten from the actual codebase, not from memory of the proposal.

---

## 🎯 What It Is

A Unity serious game teaching boolean logic (AND / OR / NOT) through 3 puzzle levels, built to research whether an AI-driven hint system improves learning outcomes over static hints. Players are split into an "adaptive" or "static" A/B group; the adaptive group's hints are chosen by a `Unity.MLAgents.Agent` (`HintAgent`) based on retry count, time taken, and level.

**The honest framing:** the dissertation proposal claimed reinforcement learning throughout. What actually shipped for the exam was a hand-coded rule table wearing ML-Agents' interface — the `Agent` subclass existed, but had zero reward signal, so a training run that *had* been attempted produced a model trained for 0 steps. This gap between claim and artefact — and fixing it properly afterward — is the real engineering story here.

---

## 🏗️ Architecture

| Component | Detail |
|---|---|
| `TaskController` | Per-level boolean-logic answer checking, XP award, retry tracking |
| `HintAgent` (ML-Agents) | Observes retry count / time / A-B group / level; chooses among 3 hint tiers |
| `AIBranchManager` | A/B group assignment, persisted per install |
| `PlayerLogger` | Structured JSON logging of every attempt, pseudonymised participant ID |
| `AssessmentRunner` | Runtime-built pre/post boolean-logic quiz for outcome measurement |

---

## 🔍 What I Found — Debugging With the Editor Live, Not Just Reading Source

The most interesting part of revisiting this project wasn't writing new code — it was discovering that **several of the real bugs were invisible from source alone**. I set up [Unity MCP](https://github.com/CoplayDev/unity-mcp), which lets an AI coding agent drive the Unity Editor directly — inspect live scene hierarchies, read the console, enter Play mode, execute code inside the running Editor, take screenshots — instead of only editing files blind.

That surfaced a bug that no amount of code review would have caught: `HintAgent`'s GameObject had a `DecisionRequester` component attached *in the scene*, silently firing hint decisions on a fixed timer completely independent of actual player retries — spamming the log and the hint UI from the moment each level loaded. The C# looked correct in isolation; the scene configuration was lying about it.

Other things a live session, not a code read, actually confirmed:
- The pre/post-test quiz UI and a data-withdrawal button (both built at runtime, not hand-placed in the scene) genuinely render and are clickable — checked via an in-Editor screenshot, not assumed
- A logic bug in the answer-checking (`usesBlue` instead of `!usesBlue` — code that just *mentioned* the excluded colour passed regardless of actual correctness) affected 2 of 3 levels
- A null-reference crash existed for any scene loaded without the menu scene running first — reproduced live by calling the game's own submit method through the Editor with no menu bootstrap, then fixed and re-verified the same way

---

## 💡 Key Engineering Decisions

**Reward design for `HintAgent`.** A hint's quality can't be judged the instant it's shown — you have to see whether the *next* attempt succeeds. So the RL episode is kept open between "hint shown" and "next attempt result," rather than ending immediately (which is what the original code did, and why training produced nothing).

**Lazy-init singletons over scene-placed ones.** `PlayerLogger` and `AIBranchManager` originally only existed if a specific bootstrap scene ran first — brittle for anything except the exact intended player path. Converted both to self-creating singletons so any entry point works.

**Git history surgery.** The original repo had a 662MB PyTorch virtualenv committed directly into history (not via LFS), permanently blocking every push once GitHub started enforcing size limits. Used `git-filter-repo` to strip it from all history — while preserving the original pre-development history (the zip uploaded for the actual exam submission) as a separate tagged GitHub release, so nothing was destroyed, just moved out of the main line.

**Ethics-compliant data handling, actually implemented.** The submitted ethics form promised participants could delete their data on request at any time. Nothing enforced that. Added a real 2-click-confirm "Withdraw & Delete My Data" control, wired to wipe the log file and reset the participant ID — closing the gap between what was promised on paper and what the software did.

---

## 🧪 Verification Approach

Rather than assuming fixes worked, each was checked against the live running Editor:

| Fix | How verified |
|---|---|
| `DecisionRequester` spam | Read live console during Play mode, saw the spam, found the component in the scene hierarchy, removed it in all 3 level scenes, confirmed console went silent |
| Quiz + withdraw UI render | Entered Play mode, took an in-Editor screenshot, read the actual pixels |
| Null-ref on skipped bootstrap | Loaded a level scene directly (no menu), called the submit method via in-Editor code execution, confirmed no exception both before (repro) and after (fix) |
| Logic-check bug | Traced the boolean expression by hand against the in-game hint text, which described the intended correct logic |

---

## ⚠️ What's Still Not Real (Being Honest)

- No `mlagents-learn` training run has happened since the reward signal was added — the reward function exists, but nothing has been trained on it yet
- Accessibility features described in the original proposal (text scaling, voice narration, colour-blind mode) aren't built
- This is a small-scale student project, not a claim of publishable HCI/ML research

---

## 🔗 Related

- [[Projects/DevQuestAdaptiveAI/DevQuestAdaptiveAI|DevQuestAdaptiveAI]] — full project notes, architecture, and the running gap-analysis this case study is drawn from
- [[Areas/Learning|Learning]] — ML/AI remains an active interest area
- [[Areas/Career|Career]] — differentiator for engineering roles: shows debugging methodology, not just feature-shipping
- [[Projects/SP-Portfolio/SP-Portfolio|SP-Portfolio]]
