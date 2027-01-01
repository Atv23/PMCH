import { LanguageProvider } from "../i18n/LanguageProvider";
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';

import ScrollToSection from './ScrollToSection';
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
      <LanguageProvider><ScrollToSection /><Header /></LanguageProvider>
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
  it('shows the reception number and the language options', () => {
    renderHeader();
    const receptionLinks = screen.getAllByRole('link', { name: /Reception/ });
    expect(receptionLinks).toHaveLength(1);
    for (const link of receptionLinks) {
      expect(link).toHaveAttribute('href', `tel:+91${hospital.contact.phone}`);
    }
    const desktop = within(screen.getAllByRole('group', { name: 'Language' })[0]);
    expect(desktop.getByText('English')).toHaveAttribute('aria-pressed', 'true');
    expect(desktop.getByText('हिन्दी')).toHaveAttribute('aria-pressed', 'false');
  });

  it('shares language across desktop, hamburger and More without navigating', async () => {
    const user = userEvent.setup();
    renderHeader('/appointment');
    const desktop = within(screen.getAllByRole('group', { name: 'Language' })[0]);
    desktop.getByText('हिन्दी').focus();
    await user.keyboard('{Enter}');
    expect(desktop.getByText('हिन्दी')).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.lang).toBe('hi');
    expect(document.title).toContain('प्रज्ञा');
    expect(screen.getByAltText('प्रज्ञा मदर एंड चाइल्ड केयर हॉस्पिटल'))
      .toHaveAttribute('src', '/branding/name/PMCCH_Hindi_web.png');
    await user.click(screen.getByRole('button', { name: 'मेन्यू खोलें' }));
    const mobile = within(screen.getByRole('navigation', { name: 'मुख्य मेन्यू' }));
    expect(mobile.getByRole('group', { name: 'भाषा' })).toBeVisible();
    expect(mobile.getByText('हिन्दी')).toHaveAttribute('aria-pressed', 'true');
    await user.click(mobile.getByText('English'));
    expect(desktop.getByText('English')).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');
    expect(getMenuButton()).toHaveFocus();
    await user.click(screen.getByText('More'));
    expect(mobile.getByText('English')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('current-location')).toHaveTextContent('/appointment');
  });

  it('switches desktop dropdowns and restores focus on Escape', async () => {
    const user = userEvent.setup();
    renderHeader();
    const branches = within(getNavigation()).getByRole('button', { name: 'Branches' });
    const care = within(getNavigation()).getByRole('button', { name: 'Specialities' });
    await user.click(branches);
    expect(screen.getByText('Lanka')).toHaveAttribute('href', '/branches/lanka');
    expect(screen.getByText('Ramnagar')).toHaveAttribute('href', '/branches/ramnagar');
    await user.click(care);
    expect(branches).toHaveAttribute('aria-expanded', 'false');
    await user.tab();
    await user.keyboard('{Escape}');
    expect(care).toHaveFocus();
    expect(care).toHaveAttribute('aria-expanded', 'false');
  });

  it('dismisses on outside clicks and opens the specialities overview', async () => {
    const user = userEvent.setup();
    renderHeader();
    const care = within(getNavigation()).getByRole('button', { name: 'Specialities' });
    await user.click(care);
    await user.click(document.body);
    expect(care).toHaveAttribute('aria-expanded', 'false');
    await user.click(care);
    await user.tab();
    expect(document.activeElement).toHaveAttribute('href', '/specialities');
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

  it('shares the short Updates label and omits duplicate mobile destinations', () => {
    renderHeader();
    const nav = within(getNavigation());
    expect(nav.getByRole('link', { name: 'Updates' })).toHaveAttribute('href', '/news');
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
  it('opens About Us from More with the keyboard and closes the menu', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByText('More'));
    const about = within(getNavigation()).getByRole('link', { name: 'About Us' });
    expect(about).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('current-location')).toHaveTextContent('/about');
    expect(getNavigation()).not.toHaveClass('open');
    expect(about).toHaveAttribute('aria-current', 'page');
    await user.click(getMenuButton());
    await user.click(about);
    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
  });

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
    expect(bar.getByText('Lanka')).toHaveAttribute('href', '/branches/lanka');
    expect(bar.getByText('Ramnagar')).toHaveAttribute('href', '/branches/ramnagar');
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
