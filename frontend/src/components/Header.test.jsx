import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';

import Header from './Header';
import { hospital } from '../config/hospital';

function CurrentLocation() {
  const location = useLocation();

  return (
    <span data-testid="current-location">
      {location.pathname}
    </span>
  );
}

function renderHeader(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
      <CurrentLocation />
    </MemoryRouter>
  );
}

function getMenuButton() {
  return screen.getByRole('button', {
    name: /navigation menu/i,
  });
}

function getNavigation() {
  return screen.getByRole('navigation', {
    name: 'Main navigation',
  });
}

describe('Hospital header', () => {
  it('displays the configured hospital branding', () => {
    renderHeader();

    expect(screen.getByText(hospital.name))
      .toBeInTheDocument();

    expect(screen.getByText(hospital.subtitle))
      .toBeInTheDocument();
  });

  it('renders both navigation links', () => {
    renderHeader();

    expect(
      screen.getByRole('link', { name: 'Home' })
    ).toHaveAttribute('href', '/');

    expect(
      screen.getByRole('link', {
        name: 'Book Appointment',
      })
    ).toHaveAttribute('href', '/appointment');
  });

  it('starts with the mobile menu collapsed', () => {
    renderHeader();

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'false');

    expect(getNavigation())
      .not.toHaveClass('open');
  });

  it('associates the menu button with navigation', () => {
    renderHeader();

    expect(getMenuButton())
      .toHaveAttribute(
        'aria-controls',
        getNavigation().id
      );
  });

  it('opens the mobile navigation menu', async () => {
    const user = userEvent.setup();

    renderHeader();

    await user.click(getMenuButton());

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'true');

    expect(getMenuButton())
      .toHaveAccessibleName('Close navigation menu');

    expect(getNavigation()).toHaveClass('open');
  });

  it('closes the menu when the toggle is clicked again', async () => {
    const user = userEvent.setup();

    renderHeader();

    await user.click(getMenuButton());
    await user.click(getMenuButton());

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'false');

    expect(getNavigation())
      .not.toHaveClass('open');
  });

  it('closes the menu when Escape is pressed', async () => {
    const user = userEvent.setup();

    renderHeader();

    await user.click(getMenuButton());
    await user.tab();
    await user.keyboard('{Escape}');

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'false');

    expect(getMenuButton()).toHaveFocus();

    expect(getNavigation())
      .not.toHaveClass('open');
  });

  it('navigates to the appointment page and closes the menu', async () => {
    const user = userEvent.setup();

    renderHeader();

    await user.click(getMenuButton());

    await user.click(
      screen.getByRole('link', {
        name: 'Book Appointment',
      })
    );

    expect(screen.getByTestId('current-location'))
      .toHaveTextContent('/appointment');

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'false');
  });

  it('navigates home and closes the menu', async () => {
    const user = userEvent.setup();

    renderHeader('/appointment');

    await user.click(getMenuButton());

    await user.click(
      screen.getByRole('link', { name: 'Home' })
    );

    expect(screen.getByTestId('current-location').textContent)
      .toBe('/');

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the menu when hospital branding is selected', async () => {
    const user = userEvent.setup();

    renderHeader('/appointment');

    await user.click(getMenuButton());

    await user.click(
      screen.getByRole('link', {
        name: new RegExp(hospital.name, 'i'),
      })
    );

    expect(screen.getByTestId('current-location').textContent)
      .toBe('/');

    expect(getMenuButton())
      .toHaveAttribute('aria-expanded', 'false');
  });

  it('identifies Home as the active navigation link', () => {
    renderHeader();

    expect(
      screen.getByRole('link', { name: 'Home' })
    ).toHaveAttribute('aria-current', 'page');

    expect(
      screen.getByRole('link', {
        name: 'Book Appointment',
      })
    ).not.toHaveAttribute('aria-current');
  });

  it('identifies Book Appointment as the active navigation link', () => {
    renderHeader('/appointment');

    expect(
      screen.getByRole('link', {
        name: 'Book Appointment',
      })
    ).toHaveAttribute('aria-current', 'page');

    expect(
      screen.getByRole('link', { name: 'Home' })
    ).not.toHaveAttribute('aria-current');
  });
});