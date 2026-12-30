# Skill Audit Before Final Render — REFINE-003
User instruction 2026-12-30 19:52: use skills first, then render. Anim render stopped at world 17/72 frames; stills invalidated by scene changes below and will be re-rendered.
Findings (qa-render-check defect grading / reference-fidelity checklist / asset-optimization / wechat-performance / uv-texture / game-visuals):
1. IMPORTANT far islets read as mushroom/UFO (flat disc top). Fix: domed ellipsoid top + taller tapered cliff.
2. IMPORTANT low shots sky pale, clouds sparse vs promo cumulus. Fix: 18 nearer/bigger sky clouds.
3. IMPORTANT plaza_low goose white blob foreground steals focus (sheep first-focus rule). Fix: goose smaller/farther.
4. IMPORTANT GN 1,424,659 polys ~2x CLOSE-002, materials 67 vs Draw Call target 60. Fix: grass 7.2->5.6, bushes 0.48->0.38, moss 1.05->0.85, flowers 2.4->2.0 (still well above CLOSE-002 densities); material merge remains runtime-stage item, reported not hidden.
5. MINOR flower-bed candy / lake ripple rings / falls streaks: already reduced in preview rounds, residual declared.
Re-render: preview 6 shots first, inspect, then full stills + boards + 4 videos from the audited scene only.

Preview verdict (2026-12-30 19:58): six audit previews inspected; clouds in frame, plaza goose no longer foreground blob, islets domed. Proceeded to full render. Kaggle session-limit blocked ~3.5h, kernel pushed 23:29, still running at packaging; local CPU audited renders (stills 28, videos world72/vegetation48/falls56/plaza64) used for delivery, samples disclosed in TECHNICAL-REPORT.
