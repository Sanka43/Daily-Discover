---
title: "Home Assistant Moves New Smart Home Integrations to Its Native Marketplace"
description: "Home Assistant is ending unsolicited Core integration submissions and shifting new community add-ons to its built-in Marketplace for faster same-day updates."
category: home-diy
tags: ["home assistant", "smart home", "home automation", "diy", "open source"]
author: luna-reyes
publishDate: 2026-12-05
heroImage: "/images/articles/home-assistant-moves-new-integrations-to-marketplace.png"
heroAlt: "Minimalist smart home control hub icon and connected home blueprint lines on a warm cream desk"
featured: false
draft: false
faq:
  - q: "Why is Home Assistant stopping unsolicited Core integrations?"
    a: "Maintainers were overwhelmed by the volume of pull requests—surpassing 50,000 overall in 2026—which created review bottlenecks and slowed down work on the core platform."
  - q: "Where will new Home Assistant integrations live now?"
    a: "New community integrations will be published through the native Home Assistant Marketplace (located under Settings > Marketplace), which replaced HACS starting in version 2026.11."
  - q: "What happens to existing Core integrations?"
    a: "Existing integrations already in Home Assistant Core are unaffected and will continue receiving regular bug fixes, updates, and maintenance."
sources: ["https://www.home-assistant.io/", "https://www.androidcentral.com/", "https://www.hackster.io/"]
---

If you run a smart home powered by **Home Assistant**, one of the biggest changes to how new devices and services arrive on your dashboard just took effect alongside the **2026.12 ("Under Cover")** release.

Lead developer Franck Nijhof announced that Home Assistant is **no longer accepting unsolicited new integrations into Home Assistant Core**. Instead, new community-built integrations will live in the **Home Assistant Marketplace**, the native hub built directly into `Settings > Marketplace` that replaced HACS in the 2026.11 update.

## Why the Change Was Necessary

Home Assistant's popularity created a massive scaling bottleneck. In 2026, the project surpassed **50,000 pull requests**, and reviewing every brand-new device integration submitted to Core consumed enormous maintainer time.

Moving forward, **Core is invite-only** for new integrations, allowing the core engineering team to focus on platform stability, performance, and foundational features. Meanwhile, existing Core integrations remain untouched and will continue receiving standard bug fixes and updates.

## What This Means for Smart Home DIYers

For everyday homeowners tinkering with lights, blinds, sensors, and energy monitors, the shift brings a mix of welcome speed and a few growing pains:

- **Faster fixes:** Marketplace developers control their own release schedules, meaning bug fixes can ship the **same day** they're written instead of waiting for Home Assistant's monthly Core release.
- **Easier discovery in one place:** Because the Marketplace is built natively into Home Assistant, you no longer need third-party workarounds just to browse and install community integrations.
- **One current gap:** Automatic local network device discovery—where Home Assistant pops up a card the moment you plug in a new gadget—is still primarily a Core feature, though the team plans to close that gap over time.

Combined with 2026.12 upgrades like redesigned garage door and cover controls and multi-brand button triggers (double-press, triple-press, and hold), Home Assistant's shift marks a practical step toward keeping the platform fast without burning out its maintainers.
