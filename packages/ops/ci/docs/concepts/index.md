---
title: Concepts
sidebar_label: 🏗 Concepts
sidebar_position: 3
---

# Core Concepts

## Announcing is not releasing

A release cannot be undone and a message can be sent again. They are separate steps, ideally separate
jobs, so a message that fails is retried without releasing anything twice. What joins them is a file:
the [record](../../../plugins/nx-release/reference/targets.md#the-record) the release leaves behind.

## "Nothing to send" and "nobody told me" must not look the same

The one case that skips in green is missing Slack secrets, and it says so. A missing input, a malformed
event or a message that did not arrive fails the step.

## Not here

**Message building.** `fmmenchi-notify` delivers and counts; `@fmmenchi/notify` builds.
