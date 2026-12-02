import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

describe('ORBIT Platform integration workflows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Command Center with workspace KPIs and allows switching workspaces', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    expect(screen.getByText(/Command Center · Core Platform/i)).toBeInTheDocument();
    expect(screen.getAllByText('Edge Gateway v3').length).toBeGreaterThan(0);

    // Open workspace switcher
    const wsButton = screen.getByRole('button', { name: /Core Platform/i });
    await user.click(wsButton);

    const aiOption = screen.getByRole('option', { name: /AI Inference/i });
    await user.click(aiOption);

    expect(screen.getByText(/Command Center · AI Inference/i)).toBeInTheDocument();
    expect(screen.getAllByText('vLLM Router & Batcher').length).toBeGreaterThan(0);
  });

  it('validates and creates a new task, then persists it across views', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    // Click New Task in top bar
    await user.click(screen.getByRole('button', { name: /New Task/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Create Engineering Task')).toBeInTheDocument();

    // Attempt empty submit to verify validation
    await user.click(within(dialog).getByRole('button', { name: /Create Task/i }));
    expect(
      within(dialog).getByText(/Enter a descriptive title of at least 3 characters/i),
    ).toBeInTheDocument();

    // Fill valid title and submit
    const titleInput = within(dialog).getByLabelText(/Task Title/i);
    await user.type(titleInput, 'Implement HTTP/3 0-RTT replay guard');
    await user.click(within(dialog).getByRole('button', { name: /Create Task/i }));

    // Navigate to Engineering Tasks -> Table
    await user.click(screen.getByRole('button', { name: /Engineering Tasks/i }));
    await user.click(screen.getByRole('tab', { name: /Table/i }));

    const table = screen.getByRole('table');
    expect(within(table).getByText('Implement HTTP/3 0-RTT replay guard')).toBeInTheDocument();

    // Verify localStorage persistence
    const saved = window.localStorage.getItem('orbit_platform_state_v1');
    expect(saved).toContain('Implement HTTP/3 0-RTT replay guard');
  });

  it('navigates across Projects, Workload, Analytics, Activity, and Settings', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    // Projects & Milestones detail
    await user.click(screen.getByRole('button', { name: /Projects & Milestones/i }));
    expect(screen.getByRole('heading', { name: /Projects & Milestones/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Edge Gateway v3/i }));
    expect(screen.getByText(/M1 · QUIC Handshake & Canary/i)).toBeInTheDocument();

    // Workload
    await user.click(screen.getByRole('button', { name: /Team Workload/i }));
    expect(screen.getByRole('heading', { name: /Team Workload & Capacity/i })).toBeInTheDocument();

    // Analytics
    await user.click(screen.getByRole('button', { name: /^Analytics$/i }));
    expect(screen.getByRole('heading', { name: /Engineering Analytics/i })).toBeInTheDocument();

    // Activity
    await user.click(screen.getByRole('button', { name: /Activity Feed/i }));
    expect(screen.getByRole('heading', { name: /Activity & Audit Feed/i })).toBeInTheDocument();

    // Settings & Theme switch
    await user.click(screen.getByRole('button', { name: /^Settings$/i }));
    expect(screen.getByRole('heading', { name: /Workspace Settings/i })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Appearance/i }));
    await user.click(screen.getByRole('button', { name: /^light$/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('opens the Command Palette with Ctrl+K and navigates via search', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    await user.keyboard('{Control>}k{/Control}');
    const palette = screen.getByRole('dialog', { name: /Global Command Palette/i });
    expect(palette).toBeInTheDocument();

    const searchInput = within(palette).getByPlaceholderText(/Search tasks, keys/i);
    await user.type(searchInput, 'Roadmap');
    await user.click(within(palette).getByRole('option', { name: /Roadmap Timeline/i }));

    expect(screen.getByRole('region', { name: /Engineering roadmap timeline/i })).toBeInTheDocument();
  });
});
