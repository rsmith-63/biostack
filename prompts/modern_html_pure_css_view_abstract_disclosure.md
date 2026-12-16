# Modern HTML & Pure CSS: "View Abstract" `<details>` & `<summary>`

If you want to keep the native `<details>` and `<summary>` disclosure pattern with the text **"View Abstract"** while giving it a clean, modern look (and smooth open/close transitions) using only modern HTML and pure CSS, you can replace default browser styles with the setup below.

## 1. Modern HTML Structure

Use standard semantic `<details>` and `<summary>` elements, optionally paired with your `<Tooltip>` component or `aria-label`:

```html
<details class="abstract-details">
  <summary class="abstract-summary">
    <span class="abstract-summary-label">View Abstract</span>
    <span class="abstract-summary-icon" aria-hidden="true"></span>
  </summary>

  <div class="abstract-content">
    <p>
      Your NCBI abstract text, language audio controls, save button, and 3D
      protein visualization panel go here.
    </p>
  </div>
</details>
```

*Note: If you are still wrapping `<summary>` in your `<Tooltip>` component, place `<Tooltip>` around `<summary class="abstract-summary">...</summary>`.*

---

## 2. Pure CSS Styling (Modern HTML & CSS)

This pure CSS removes the default browser disclosure triangle, styles `<summary>` like an interactive button/header, rotates a custom chevron on `[open]`, and smoothly animates the content reveal using modern `interpolate-size` / `@starting-style` (with automatic fallback for older browsers).

```css
/* Enable smooth height: auto animations in modern browsers */
:root {
  interpolate-size: allow-keywords;
}

.abstract-details {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background-color: #ffffff;
  overflow: hidden;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.abstract-details[open] {
  border-color: #9ca3af;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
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
  cursor: pointer;
  user-select: none;
  list-style: none; /* Removes default marker in modern browsers */
  transition: background-color 0.15s ease;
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

---

## Key Features Included

* **Keeps "View Abstract" Visible:** Preserves the clear `"View Abstract"` label on the `<summary>` bar whether expanded or collapsed (or you can add a CSS `::after` / swap text if you want it to toggle to `"Hide Abstract"`).
* **Custom Accessible Chevron:** Uses `list-style: none` and `::-webkit-details-marker` to hide inconsistent browser arrows and replaces them with a crisp pure-CSS rotating chevron.
* **Modern `::details-content` Animation:** Smoothly expands and fades the abstract panel in modern browsers while degrading gracefully in older ones.