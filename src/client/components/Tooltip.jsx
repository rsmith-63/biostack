import React from 'react';
import './Tooltip.css';

export default function Tooltip({
  children,
  text,
  content,
  maxWidth = '340px',
  className = '',
}) {
  const tooltipMessage = text || content;

  return (
    <div className="tooltip-container">
      {children}
      {tooltipMessage && (
        <div
          className={`tooltip-box ${className}`.trim()}
          role="tooltip"
          style={{ maxWidth }}
        >
          {tooltipMessage}
          <div className="tooltip-arrow" />
        </div>
      )}
    </div>
  );
}
