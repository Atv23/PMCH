import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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
  it('shows the reception number and the pending Hindi option', () => {
    renderHeader();
    const receptionLinks = screen.getAllByRole('link', { name: /Reception/ });
    expect(receptionLinks).toHaveLength(1);
    for (const link of receptionLinks) {
      expect(link).toHaveAttribute('href', `tel:+91${hospital.contact.phone}`);
    }
    expect(screen.getByText('English')).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'हिन्दी' }))
      .toHaveAttribute('aria-disabled', 'true');
  });

  it('switches desktop dropdowns and restores focus on Escape', async () => {
    const user = userEvent.setup();
    renderHeader();
    const branches = within(getNavigation()).getByRole('button', { name: 'Branches' });
    const care = within(getNavigation()).getByRole('button', { name: 'Specialities' });
    await user.click(branches);
    expect(screen.getByText('Lanka')).toBeVisible();
    expect(screen.getByText('Ramnagar')).toBeVisible();
    await user.click(care);
    expect(branches).toHaveAttribute('aria-expanded', 'false');
    await user.tab();
    await user.keyboard('{Escape}');
    expect(care).toHaveFocus();
    expect(care).toHaveAttribute('aria-expanded', 'false');
  });

  it('dismisses on outside clicks and follows existing care anchors', async () => {
    const user = userEvent.setup();
    renderHeader();
    const care = within(getNavigation()).getByRole('button', { name: 'Specialities' });
    await user.click(care);
    await user.click(document.body);
    expect(care).toHaveAttribute('aria-expanded', 'false');
    await user.click(care);
    await user.tab();
    expect(document.activeElement).toHaveAttribute('href', '/#mother-care');
    await user.keyboard('{Enter}');
    expect(within(getNavigation()).getByRole('button', { name: 'Specialities' })).toHaveClass('active');
    expect(within(getNavigation()).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('provides an accessible hospital branding link to the homepage', () => {
    renderHeader();

    expect(
      screen.getByRole('link', {
        name: hospital.name,
      })
    ).toHaveAttribute('href', '/');
  });

  it('renders both navigation links', () => {
    renderHeader();

    expect(
      within(getNavigation()).getByRole('link', { name: 'Home' })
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

  it('shares the short News label and omits duplicate mobile destinations', () => {
    renderHeader();
    const nav = within(getNavigation());
    expect(nav.getByRole('button', { name: 'News' })).toBeInTheDocument();
    expect(nav.queryByText(/Reception|Manage Appointment|News & Announcements/)).toBeNull();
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
      within(getNavigation()).getByRole('link', { name: 'Home' })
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
      within(getNavigation()).getByRole('link', { name: 'Home' })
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
      within(getNavigation()).getByRole('link', { name: 'Home' })
    ).not.toHaveAttribute('aria-current');
  });
});
describe('Phone quick navigation', () => {
  it('keeps Home centred and navigates to booking and back', async () => {
    const user = userEvent.setup();
    renderHeader();
    const bar = screen.getByRole('navigation', { name: 'Quick navigation' });
    expect(Array.from(bar.children, item => item.textContent))
      .toEqual(['Branches', 'Book', 'Home', 'Specialities', 'More']);
    await user.click(within(bar).getByText('Book'));
    expect(screen.getByTestId('current-location')).toHaveTextContent('/appointment');
    expect(within(bar).getByText('Book')).toHaveAttribute('aria-current', 'page');
    await user.click(within(bar).getByText('Home'));
    expect(screen.getByTestId('current-location').textContent).toBe('/');
  });

  it('switches panels and dismisses More with Escape', async () => {
    const user = userEvent.setup();
    renderHeader();
    const bar = within(screen.getByRole('navigation', { name: 'Quick navigation' }));
    await user.click(bar.getByText('Branches'));
    expect(bar.getByText('Lanka')).toBeVisible();
    await user.click(bar.getByRole('button', { name: 'Specialities' }));
    expect(bar.queryByText('Lanka')).toBeNull();
    await user.click(bar.getByText('Child Care'));
    expect(bar.queryByText('Child Care')).toBeNull();
    const more = bar.getByText('More');
    await user.click(more);
    expect(getNavigation()).toHaveClass('open');
    await user.keyboard('{Escape}');
    expect(more).toHaveFocus();
    expect(getNavigation()).not.toHaveClass('open');
  });
});
