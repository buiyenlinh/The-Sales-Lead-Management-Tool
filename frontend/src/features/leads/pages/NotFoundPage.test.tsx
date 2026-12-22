import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import NotFoundPage from '@/features/leads/pages/NotFoundPage';

describe('NotFoundPage', () => {
  it('explains the missing page and links back to the lead inbox', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('PAGE NOT FOUND')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'That lead isn’t here.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to leads' })).toHaveAttribute('href', '/');
  });
});
