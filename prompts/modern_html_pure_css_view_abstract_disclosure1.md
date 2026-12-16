# Modern HTML & Pure CSS: Dynamic "View / Hide Abstract" with `Tooltip`

This guide integrates your `<Tooltip>` wrapper directly around `<summary>`, removes the static `"View Abstract"` text from the markup, and uses pure CSS (`::before` with `[open]`) to dynamically switch the label between **"View Abstract"** and **"Hide Abstract"**.

## 1. JSX / Modern HTML Structure with `<Tooltip>`

Remove the static `"View Abstract"` text from `<summary>` and wrap `<summary>` inside your `<Tooltip>` component:

```jsx
import React from 'react';
import Tooltip from './components/Tooltip'; // Adjust path to src/client/components/Tooltip.jsx
import './AbstractDetails.css';

export function AbstractDisclosure({ children }) {
  const tooltipText =
    'View the NCBI abstract, save or listen to the abstract in your chosen language, and view the associated 3D protein structure (if available).';

  return (
    <details className="abstract-details">
      <Tooltip text={tooltipText} maxWidth="360px">
        <summary
          className="abstract-summary"
          aria-label="Toggle Abstract"
        >
          <span className="abstract-summary-label" aria-hidden="true"></span>
          <span className="abstract-summary-icon" aria-hidden="true"></span>
        </summary>
      </Tooltip>

      <div className="abstract-content">
        {children}
      </div>
    </details>
  );
}
```

## 2. Pure CSS Styling (Dynamic Label & Smooth Open/Close)

This pure CSS injects **"View Abstract"** by default, swaps it to **"Hide Abstract"** when `<details>` has the `[open]` attribute, ensures the `<Tooltip>` container stretches properly if needed, and smoothly animates the panel reveal:

```css
/* Enable smooth height: auto animations in modern browsers */
:root {
  interpolate-size: allow-keywords;
}

.abstract-details {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background-color: #ffffff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.abstract-details[open] {
  border-color: #9ca3af;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

/* Ensure Tooltip container spans full width of the summary header */
.abstract-details > .tooltip-container {
  display: block;
  width: 100%;
}

/* Style the <summary> element */
.abstract-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  font-weight: 600;
  font-size: 0.95rem;
  color: #111827;
  background-color: #f9fafb;
  border-radius: 8px;
  cursor: pointer;
  user-select: none;
  list-style: none;
  transition: background-color 0.15s ease;
}

.abstract-details[open] .abstract-summary {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

/* Remove default disclosure triangle in Safari / WebKit */
.abstract-summary::-webkit-details-marker {
  display: none;
}

.abstract-summary:hover {
  background-color: #f3f4f6;
}

.abstract-summary:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: -2px;
}

/* Dynamic Label: "View Abstract" when closed */
.abstract-summary-label::before {
  content: "View Abstract";
}

/* Dynamic Label: "Hide Abstract" when open */
.abstract-details[open] .abstract-summary-label::before {
  content: "Hide Abstract";
}

/* Custom CSS chevron icon */
.abstract-summary-icon {
  width: 0.55rem;
  height: 0.55rem;
  border-right: 2px solid #4b5563;
  border-bottom: 2px solid #4b5563;
  transform: rotate(45deg);
  transition: transform 0.2s ease;
  margin-right: 0.25rem;
}

/* Rotate chevron when <details> is open */
.abstract-details[open] .abstract-summary-icon {
  transform: rotate(225deg);
}

/* Content area inside <details> */
.abstract-content {
  padding: 1rem;
  border-top: 1px solid #e5e7eb;
  color: #374151;
  line-height: 1.6;
}

/* Modern CSS smooth open/close transition */
.abstract-details::details-content {
  block-size: 0;
  opacity: 0;
  overflow: hidden;
  transition:
    block-size 0.25s ease,
    opacity 0.2s ease,
    content-visibility 0.25s allow-discrete;
}

.abstract-details[open]::details-content {
  block-size: auto;
  opacity: 1;
}
```

## How It Works

* **No Hardcoded Label in HTML:** The `<span class="abstract-summary-label">` is empty in JSX, and CSS `::before` dynamically displays `"View Abstract"` when closed and `"Hide Abstract"` when `[open]`.
* **Integrated `<Tooltip>`:** `<summary>` is wrapped inside `<Tooltip>` with your description, and `.abstract-details > .tooltip-container` ensures the summary bar fills the container width cleanly without clipping the tooltip popup (note: `overflow: hidden` was removed from `.abstract-details` so `.tooltip-box` can extend outside the border).