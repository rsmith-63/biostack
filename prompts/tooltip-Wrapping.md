# Tooltip Wrapping Modification for Citation Cards

## Overview

Update the tooltip component so its text wraps within the width of its parent `.citation-card` (or respects a bounded max width) instead of overflowing horizontally or clipping.

## Root Cause

Tooltips frequently use `white-space: nowrap`, unconstrained flex/grid shrinking, or `position: fixed` / viewport-wide max-widths without inheriting or matching the `.citation-card` width constraint.

## CSS / Styling Changes

Apply the following rules to the tooltip container and text wrapper inside `.citation-card` contexts:

```css
.citation-card {
  position: relative;
  min-width: 0;
}

.citation-card .tooltip,
.citation-card [role="tooltip"] {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere; /* or break-word for long URLs/tokens */
  word-break: normal;
}