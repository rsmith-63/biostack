import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import React from 'react';
import Tooltip from './Tooltip';

describe('Tooltip', () => {
  it('renders children correctly', () => {
    render(
      <Tooltip text="Tooltip description">
        <button>Hover Me</button>
      </Tooltip>
    );
    expect(screen.getByRole('button', { name: /Hover Me/i })).toBeInTheDocument();
  });

  it('renders tooltip box with text', () => {
    render(
      <Tooltip text="View the NCBI abstract description">
        <span>View Abstract</span>
      </Tooltip>
    );
    expect(screen.getByText('View the NCBI abstract description')).toBeInTheDocument();
  });
});
