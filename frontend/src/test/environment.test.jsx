import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('Frontend testing environment', () => {
  it('renders a React component successfully', () => {
    render(<h1>PMCH Hospital</h1>);

    expect(
      screen.getByRole('heading', {
        name: 'PMCH Hospital',
      })
    ).toBeInTheDocument();
  });
});
