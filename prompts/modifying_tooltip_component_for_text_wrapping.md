# Modifying `Tooltip.jsx` to Wrap Text and Expand Box Size (Pure CSS)

When displaying longer descriptions—such as the NCBI abstract and 3D protein structure summary—default tooltips often clip text or keep it on a single horizontal line (`white-space: nowrap`).

Follow these steps to update `/Users/robsmith/biostack/src/client/components/Tooltip.jsx` and its pure CSS stylesheet so `.tooltip-box` wraps text naturally and adjusts its width and height to fit.

## 1. Update Pure CSS for `.tooltip-container` and `.tooltip-box`

In your pure CSS file (for example, `Tooltip.css` or your main stylesheet), configure `.tooltip-box` to allow wrapping, expand to fit its text, and stay within a readable width:

```
.tooltip-container {
  position: relative;
  display: inline-block;
}

.tooltip-box {
  /* Allow text to wrap onto multiple lines */
  white-space: normal;
  word-wrap: break-word;
  overflow-wrap: break-word;

  /* Expand width and height automatically to fit longer text */
  width: max-content;
  max-width: 340px; /* Increase or decrease as needed for longer copy */
  min-width: 220px;
  height: auto;

  /* Readability & spacing */
  padding: 10px 14px;
  line-height: 1.45;
  text-align: left;
  font-size: 0.875rem;

  /* Pure CSS visual styling & positioning */
  background-color: #1f2937;
  color: #ffffff;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  position: absolute;
  bottom: 125%; /* Adjust if your tooltip renders below or to the side */
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
}

/* Optional: size modifier classes for pure CSS without inline styles */
.tooltip-box--wide {
  max-width: 420px;
}

```

### Key Pure CSS Changes Explained

* **`white-space: normal;`**: Overrides `white-space: nowrap` so multi-word and multi-sentence text wraps across lines.

* **`width: max-content;` + `max-width: 340px;`**: Lets shorter tooltips fit their text while capping wider tooltips at `340px` so longer descriptions form a clean block instead of a single wide line.

* **`height: auto;`**: Lets the tooltip box grow taller automatically as lines wrap.

* **`overflow-wrap: break-word;`**: Ensures long identifiers, URLs, or technical terms don't overflow outside the box edges.

## 2. Update `Tooltip.jsx` Using Pure CSS

Update `/Users/robsmith/biostack/src/client/components/Tooltip.jsx` to import your pure CSS stylesheet and support an optional `maxWidth` or `variant` class:

```
import React, { useState } from 'react';
import './Tooltip.css'; // Update to match your pure CSS file path

export default function Tooltip({
  children,
  text,
  content,
  maxWidth = '340px',
  className = '',
}) {
  const [visible, setVisible] = useState(false);
  const tooltipMessage = text || content;

  return (
    <div
      className="tooltip-container"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && tooltipMessage && (
        <div
          className={`tooltip-box ${className}`.trim()}
          role="tooltip"
          style={{ maxWidth }}
        >
          {tooltipMessage}
        </div>
      )}
    </div>
  );
}

```

## 3. Usage with Your `<summary>` Element

Wrap `<summary>` inside `<Tooltip>` with your full description:

```
<Tooltip
  maxWidth="360px"
  text="View the NCBI abstract, save or listen to the abstract in your chosen language, and view the associated 3D protein structure (if available)."
>
  <summary>NCBI Summary &amp; Actions</summary>
</Tooltip>

```