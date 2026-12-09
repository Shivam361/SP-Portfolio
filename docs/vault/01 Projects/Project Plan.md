# Project Plan: SP-Portfolio 🚀

> Last updated: 2026-12-10

---

## 📋 Current Roadmap

### 🔴 High Priority

- [x] **Production Deployment** — Live at https://sp-portfolio-nine.vercel.app, auto-deploys from `main`.
- [ ] **Case Study Media** — Done for Querdle, Monster Slayer, Soulitude and Samsara (Dec 2026). Still none on DevQuest, Secure Banking, Theatre Booking, Studio Flow.
- [ ] **WebP Optimization** — Convert all large images in `/img` to WebP to improve load time. *Target: Before deployment*

- [x] **Monster Slayer claims** (2026-12-10) — dropped 'procedural generation' (levels are hand-built), CTA now says Windows download, card button links to itch.io. Object pooling, enemy AI and bosses confirmed true.
- [x] **Soulitude claims** (2026-12-10) — confirmed true by Shivam: procedurally generated dungeons stay.
- [x] **LinkedIn URL** (2026-12-10) — `/in/shivam-parab-sp/` everywhere: site, repo README, resume markdown, GitHub profile README.
- [x] **GitHub profile repo** (2026-12-10) — homepage set to sp-portfolio-nine.vercel.app; badge text fixed; dead github.io "Live Portfolio" link now points at Vercel.
- [ ] **Unpublish the Wix site** — still shows the template footer "© 2035 BY KIM TATE".
- [ ] **Profile photo** — `img/profile.jpg` has a small sparkle mark bottom-right that looks like an AI-tool watermark.
- [ ] **Repo README** — to-do list is stale: says deployment is pending and the contact form is client-side only (it sends via FormSubmit).

### 🟡 Medium Priority

- [ ] **Custom Domain** — Secure `shivamparab.dev` and point it at the deployed site. *Target: After deployment*
- [ ] **Recruiter Analytics** — Integrate privacy-first analytics (Plausible or Vercel Analytics). *Target: After deployment*
- [ ] **Video Walkthroughs** — Game videos added from the old Wix site (Samsara MP4; Monster Slayer and Soulitude via YouTube). Still none for DevQuest or the software projects.
- [ ] **Dark/Light Theme Toggle** — Implement mode switch using CSS variables. *Target: June 2026*

### 🟢 Lower Priority

- [ ] **Unit Testing Visibility** — Link to Jest/Selenium test folders directly from case studies to show engineering rigour.
- [ ] **CI/CD Integration** — Add GitHub Action for linting and basic automated tests.

---

## ✅ Recently Completed

- [x] **Word reveal on scroll** (2026-12-10) — one reveal per text block instead of per paragraph, finishing by mid-screen (start `top 90%`, end `bottom 50%`, scrub 0.6). Pattern in [[Resources/Design/Animation Patterns|Animation Patterns]].
- [x] **Wix images** (2026-12-09) — screenshots as covers on the Monster Slayer, Samsara and Soulitude cards; hero image + gallery on the Monster Slayer and Soulitude pages; share images set to the game art. In `img/monster-slayer/`, `img/soulitude/`, `img/samsara/`.
- [x] **Querdle card cover** (2026-12-10) — uses `img/querdle/landing.png`.
- [x] **Shared media CSS** (2026-12-09) — hero preview, gallery, card cover and video styles in `css/components/case-media.css`; gallery stacks on phones.
- [x] **Samsara case page** (2026-12-09) — `samsara.html`, Leech Blade spell with flowchart and UML; says plainly it was a bootcamp prototype.
- [x] **Gameplay videos** (2026-12-10) — Samsara demo as local MP4 (`video/leech-blade-demo.mp4`, 10.3 MB, `preload="none"`); Monster Slayer and Soulitude as click-to-load YouTube embeds.
- [x] **Samsara Steam link** (2026-12-10) — now https://store.steampowered.com/app/1683570/Samsara/ (was app 2065700).

- [x] **SEO Meta Tags** — Open Graph (OG) and Twitter Card tags integrated.
- [x] **Contact Pipeline** — FormSubmit.co AJAX integration finalized.
- [x] **Digital Resume** — High-fidelity `resume.html` synced.
- [x] **Address Privacy** — Removed physical location/phone from public content.
- [x] **Link Validation** — Fixed "Download CV" buttons.

---

## 🗺️ Back to MOC

- [[Projects/SP-Portfolio/SP-Portfolio|SP-Portfolio Knowledge Vault]]
- [[Home|Second Brain Dashboard]]
