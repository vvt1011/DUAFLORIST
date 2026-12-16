# Pastel Theme & Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance the UI with a softer feminine pastel theme and smooth entrance animations with a 0.7s delay/duration feel.

**Architecture:** Update `css/main.css` with softer pastel variables and fade-in/slide-up keyframes with 0.7s timing.

**Tech Stack:** CSS, HTML.

**Spec:** User requested feminine pastel theme and 0.7s animations.

## Global Constraints
- Maintain existing layout and functionality.
- Ensure all tests pass.

## Review Focus
1.  **Animation timing:** Ensure animations use ~0.7s duration/delay as requested.
2.  **Color harmony:** Ensure soft feminine pastel aesthetic.

---

### Task 1: Add Pastel Theme and 0.7s Animations

**Files:**
- Modify: `css/main.css`

- [ ] **Step 1: Update CSS variables and add card entrance animation in `css/main.css`**
Add keyframes and apply 0.7s transition/animation effects.

- [ ] **Step 2: Run tests and verify**
Run `npm test` to ensure no regressions.

- [ ] **Step 3: Commit**
```bash
git add css/main.css
git commit -m "add pastel theme and 0.7s entrance animations"
```
