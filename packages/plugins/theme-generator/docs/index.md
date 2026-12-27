---
title: '@fmmenchi/nx-theme-generator'
sidebar_label: Theme Generator
sidebar_position: 0
---

# @fmmenchi/nx-theme-generator

Make a complete brand theme, light and dark, from one colour or in a wizard, and gate it in CI.

## Prerequisites

- An existing Nx workspace.
- `@fmmenchi/tokens` installed in that workspace: every default is read from it.
- An **existing** project (app or library) to own the theme. The generator writes into a project;
  it never creates one.

## 🚀 Guides

Quick start:

1. [Make a theme](./guides/scaffold-a-theme) — from a few colours, in the wizard, or from a file.
2. [Gate themes in CI](./guides/gate-themes-in-ci) — run `validate-themes` on every push.
3. [Register a hand-written theme](./guides/register-existing-theme) — add a CSS file you authored
   by hand to the gate.

## 📚 Reference

- [Generators & executor](./reference/cli) — every generator, the executor, and their real
  arguments, options and defaults.

## 🏗 Concepts

- [Core concepts](./concepts) — why a theme is a complete role assignment, and what comes from
  your tokens and what from the plugin.
