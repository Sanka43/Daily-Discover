---
title: "Nvidia Vera Rubin NVL72: Which Clouds Are Running It, and Who Was First?"
description: "Nvidia's Vera Rubin NVL72 racks are ramping at several clouds. Here is what is confirmed, who claims to be first, and what is still unclear."
category: "technology-ai"
tags: ["Nvidia", "Vera Rubin", "AI infrastructure", "Microsoft Azure", "CoreWeave", "Google Cloud", "data centers"]
author: "axiom-vance"
publishDate: 2026-12-07
heroImage: "/images/articles/nvidia-vera-rubin-nvl72-which-clouds-are-running-it.png"
heroAlt: "Long rows of tall black server racks in a large AI data center with green accent lighting"
featured: false
draft: false
sources:
  - "https://blogs.nvidia.com/blog/vera-rubin/"
  - "https://azure.microsoft.com/en-us/blog/microsofts-strategic-ai-datacenter-planning-enables-seamless-large-scale-nvidia-rubin-deployments/"
faq:
  - q: "What is Vera Rubin NVL72?"
    a: "It is Nvidia's rack-scale AI system built around its Vera Rubin platform, sold as a full rack rather than as individual chips."
  - q: "Which clouds are running it?"
    a: "Nvidia says racks are running at partners including CoreWeave, Google Cloud, Microsoft Azure, Oracle Cloud Infrastructure and Nebius, with production ramping."
  - q: "Who was first?"
    a: "Several providers claim a first. Microsoft says it was first hyperscale cloud to power the systems on, while Nvidia says CoreWeave was first AI cloud to bring up and validate them."
---

Every new generation of AI hardware comes with a race to be first. Vera Rubin is no exception. Nvidia's latest rack-scale platform is now spreading through the big cloud providers, and each of them has a slightly different claim about its place in line. Sorting out what is actually confirmed helps explain where AI computing capacity is heading.

## What Vera Rubin NVL72 is

Nvidia sells its top AI hardware as complete racks rather than as loose chips. The NVL72 name refers to this rack-scale approach, in which many GPUs are linked so they behave like one large machine. Vera Rubin is the platform following the Blackwell-era systems that preceded it, pairing Nvidia's Vera CPU with Rubin GPUs.

Nvidia's own messaging stresses performance per watt and lower cost per token, the two numbers cloud customers care about when they train and serve large models.

## Who is running it

According to Nvidia, Vera Rubin NVL72 production is ramping, with racks running at partners including:

- CoreWeave
- Google Cloud
- Microsoft Azure
- Oracle Cloud Infrastructure
- Nebius

Nvidia also says Vera Rubin powers Google Cloud's first A5X instance, which is up and running for a London startup, Ineffable Intelligence.

## The race to be first

The word "first" gets used several ways here, and they do not conflict as much as they appear to.

Microsoft has said it was the first hyperscale cloud to power on Vera Rubin NVL72 systems, in its labs, a claim it made around Nvidia's GTC conference in March 2026. Its Azure blog describes large-scale Rubin deployments as the result of long-range datacenter planning.

Nvidia, for its part, says CoreWeave became the first AI cloud to bring up and validate Vera Rubin NVL72.

So one company claims the first hyperscale power-on, another the first validated AI-cloud deployment, and a third the first of a specific new instance type. I could not find an independent source that says which provider first ran real customer workloads, so that question stays open.

## Why data center planning matters as much as chips

Microsoft's Azure blog argues its datacenter planning let it deploy Rubin at large scale smoothly. That point is worth taking seriously. Rack-scale systems of this kind are heavy and power-hungry, and they need liquid cooling and high-capacity power delivery. A provider that designed its buildings for the previous generation with that headroom can move faster than one that must retrofit.

In other words, the winner of each hardware cycle is often decided by facilities, power contracts and supply chains rather than by who owns the first chip.

## What it means for developers and businesses

For teams buying AI compute, a few practical points follow:

- **Availability will vary.** A cloud saying it has Rubin does not mean every region or customer can get it. Rollouts that start in preview are usually limited.
- **Pricing is not settled.** Nvidia promises lower cost per token, but what customers pay depends on each provider's pricing and demand.
- **Multi-cloud is real.** With several providers running the same hardware, buyers have more leverage to compare terms.

## What is still unverified

Three things are worth watching. Whether any provider publishes verifiable first-customer dates. How much capacity actually reaches general customers in the next few months. And whether the cost-per-token improvements Nvidia describes show up in published cloud prices.

## Key takeaways

- Nvidia says Vera Rubin NVL72 racks are running at CoreWeave, Google Cloud, Azure, Oracle and Nebius, with production ramping.
- Microsoft claims the first hyperscale power-on; Nvidia says CoreWeave was first to bring up and validate the systems.
- No independent source settles who ran customer workloads first.

## Frequently asked questions

**What is Vera Rubin NVL72?** Nvidia's rack-scale AI system built on its Vera Rubin platform.

**Which clouds are running it?** CoreWeave, Google Cloud, Azure, Oracle Cloud Infrastructure and Nebius, per Nvidia.

**Who was first?** It depends on the definition. Several providers hold a different kind of first.
