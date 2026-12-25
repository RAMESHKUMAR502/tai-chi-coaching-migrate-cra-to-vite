import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import App from './App';

it('renders the Tai Chi practice start screen', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /tai chi/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /begin practice/i })).toBeInTheDocument();
});
