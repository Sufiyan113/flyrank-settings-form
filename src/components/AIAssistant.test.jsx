import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AIAssistant from './AIAssistant';

const sampleSettings = {
  fullName: 'Suff Sufiyan',
  email: 'suff@example.com',
  theme: 'dark',
  language: 'en',
  emailNotifications: true,
  pushNotifications: false,
  quietHours: false,
  largerText: false,
  highContrast: false,
  reducedMotion: false,
};

const validAiResponse = {
  summary: 'Your notification and accessibility settings look mostly balanced.',
  recommendations: [
    {
      title: 'Consider enabling Quiet Hours',
      description: 'Email notifications are on without a quiet period.',
      priority: 'medium',
      action: 'Enable Quiet Hours',
    },
  ],
};

function mockFetchOnce(implementation) {
  global.fetch = vi.fn(implementation);
}

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AIAssistant', () => {
  it('shows the empty state and a disabled button when there are no settings yet', () => {
    render(<AIAssistant settings={null} />);

    expect(
      screen.getByText(/complete your settings first/i)
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: /analyze my settings/i })
    ).toBeDisabled();
  });

  it('enables the Analyze button once settings are provided', () => {
    render(<AIAssistant settings={sampleSettings} />);

    expect(
      screen.getByRole('button', { name: /analyze my settings/i })
    ).toBeEnabled();
  });

  it('shows a loading state while the request is in flight', async () => {
    let resolveFetch;
    mockFetchOnce(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    expect(
      screen.getByText(/reviewing your preferences/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /analyzing settings/i })
    ).toBeDisabled();

    resolveFetch({
      ok: true,
      json: async () => validAiResponse,
    });

    await waitFor(() =>
      expect(
        screen.queryByText(/reviewing your preferences/i)
      ).not.toBeInTheDocument()
    );
  });

  it('renders structured recommendations on a successful AI response', async () => {
    mockFetchOnce(async () => ({
      ok: true,
      json: async () => validAiResponse,
    }));

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    expect(
      await screen.findByText(/consider enabling quiet hours/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/your notification and accessibility settings/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/medium/i)).toBeInTheDocument();
  });

  it('falls back to local recommendations when the API call fails', async () => {
    mockFetchOnce(async () => ({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Internal error' }),
    }));

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    expect(
      await screen.findByText(/temporarily unavailable/i)
    ).toBeInTheDocument();

    // Fallback recommendations should still render.
    expect(
      screen.getByText(/consider enabling quiet hours/i)
    ).toBeInTheDocument();
  });

  it('falls back to local recommendations on a network error', async () => {
    mockFetchOnce(async () => {
      throw new Error('Network request failed');
    });

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    expect(
      await screen.findByText(/temporarily unavailable/i)
    ).toBeInTheDocument();
  });

  it('falls back to local recommendations when the AI response is malformed', async () => {
    mockFetchOnce(async () => ({
      ok: true,
      json: async () => ({ nonsense: true }),
    }));

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    expect(
      await screen.findByText(/unexpected format/i)
    ).toBeInTheDocument();
  });

  it('falls back to local recommendations when recommendations array is empty', async () => {
    mockFetchOnce(async () => ({
      ok: true,
      json: async () => ({ summary: 'All good.', recommendations: [] }),
    }));

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    expect(
      await screen.findByText(/unexpected format/i)
    ).toBeInTheDocument();
  });

  it('exposes dynamic AI state changes through an aria-live region', async () => {
    mockFetchOnce(async () => ({
      ok: true,
      json: async () => validAiResponse,
    }));

    const user = userEvent.setup();
    const { container } = render(<AIAssistant settings={sampleSettings} />);

    await user.click(
      screen.getByRole('button', { name: /analyze my settings/i })
    );

    await screen.findByText(/consider enabling quiet hours/i);

    const liveRegion = container.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeInTheDocument();
    expect(liveRegion).toContainElement(
      screen.getByText(/consider enabling quiet hours/i)
    );
  });

  it('does not fire a second request while one is already loading', async () => {
    let resolveFetch;
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );
    global.fetch = fetchMock;

    const user = userEvent.setup();
    render(<AIAssistant settings={sampleSettings} />);

    const button = screen.getByRole('button', {
      name: /analyze my settings/i,
    });

    await user.click(button);
    await user.click(button);
    await user.click(button);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch({ ok: true, json: async () => validAiResponse });
    await screen.findByText(/consider enabling quiet hours/i);
  });
});