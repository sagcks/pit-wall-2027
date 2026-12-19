# Proposed Changes: Pre-Race Strategy Charts

Standalone reference files (`engine.js` and `ui.js`) leaving the base game untouched.

## Summary
- **`engine.js`:** Adds DOM-free helpers `projectStrategy` and `strategyTable` matching `lapTime` (`1.4 * wear^2` plus the `> 100%` cliff slope of `15`, fuel burn `(laps - L) * 0.03`, `tr.b / 90` scaling, and expected pit loss `tr.pl + 2.4 + (5 - team.pit) * 0.15`).
- **`ui.js`:** Adds `pwFmtTot`, `pwEvalStrat`, `pwRenderStrat`, and `stratBox` inside `prepV(kind)` to plot **Recommended strategy** and **Alternate strategy** with projected race time (`Est.`).
- **Pit-window logic:** Plots remaining tyre life (`100%` to `0%`) against `Lap` with a dashed `30%` line (`c.wear > 0.7`), evaluating no-stops in Sprints, legal 1- and 2-stops, and 3-stop fallbacks on Grands Prix (`laps >= 32`).
