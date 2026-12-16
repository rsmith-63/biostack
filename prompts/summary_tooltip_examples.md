# Adding a Tooltip to a `<summary>` Element

To place the `<summary>` element inside a `tooltip-container` using your existing `Tooltip` component (`src/client/components/Tooltip.jsx`), import the component and wrap `<summary>` directly.

## Implementation Example

```jsx
import React from 'react';
// Adjust the relative path depending on where your current component lives
import Tooltip from './components/Tooltip';

export function NcbiSummaryDetails() {
  const tooltipText =
    'View the NCBI abstract, save or listen to the abstract in your chosen language, and view the associated 3D protein structure (if available).';

  return (
    <details>
      {/* Tooltip renders the tooltip-container and tooltip-box */}
      <Tooltip text={tooltipText} content={tooltipText}>
        <summary>NCBI Summary &amp; Actions</summary>
      </Tooltip>

      <div>
        {/* Your detailed abstract content and action buttons go here... */}
      </div>
    </details>
  );
}
```

## Notes

* **Container & Box Structure:** Wrapping `<summary>` directly in `<Tooltip>` places it inside the component's `.tooltip-container` wrapper, while the string is rendered inside the `.tooltip-box`.
* **Prop Name:** In `src/client/components/Tooltip.jsx`, check whether your tooltip box reads `text`, `content`, or `message`, and keep only the matching prop on `<Tooltip>`.
* **Import Path:** Update `'./components/Tooltip'` to match the exact relative path to `/Users/robsmith/biostack/src/client/components/Tooltip.jsx` from the file you are editing.