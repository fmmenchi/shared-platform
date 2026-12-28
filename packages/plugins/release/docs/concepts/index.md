---
title: Concepts
sidebar_label: 🏗 Concepts
sidebar_position: 3
---

# Core Concepts

## nx decides how, `onlyChanged` decides who

`nx release` attributes a commit to every project that depends on the one it touched. That is the
graph `nx affected` uses, where being generous costs one extra test run. It does not distinguish a
dependency you ship from one only your tests import, so a fix in a private package can publish
several others with nothing different inside.

`onlyChanged` picks the projects first and hands nx the list. The bump, the tag, the notes and the
publish are still nx's.

It is off by default. What a release covers is the workspace's policy, and installing a plugin should
not change it.

## Why a target, and not `nx release`

nx gives plugins no way to take part in choosing the projects. A target is the next best place: it
appears in every workspace that registers the plugin, and it reads its options from `nx.json`, so a
preview on a laptop and the release in CI are the same code with the same settings.

It also does three things the command does not. It keeps the tags and notes as a record, instead of
discarding them. It writes that record before publishing, because nx exits the process when a registry
refuses. And it releases a workspace whose packages are all private, where nx fails after tagging.

## What it costs

It composes nx's own steps through nx's internal modules, so an nx upgrade can break it. A type error
or the contract suite should say so first: the suite runs this target and `nx release` on throwaway
workspaces and compares the `git` commands, in order.
