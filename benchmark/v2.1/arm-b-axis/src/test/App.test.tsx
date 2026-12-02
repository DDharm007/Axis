import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from '../App';
import { STORAGE_KEY } from '../store/OrbitContext';

describe('ORBIT V2.1 interactive workflows', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Command Center hero, KPIs, and navigates across routes cleanly', () => {
    render(<App />);
    expect(screen.getByText(/Cycle 28 · Telemetry & Failover Hardening/i)).toBeInTheDocument();
    expect(screen.getByTestId('kpi-projects')).toHaveTextContent('4');

    fireEvent.click(screen.getByRole('button', { name: /Kanban Board/i }));
    expect(screen.getByRole('heading', { name: /Kanban Board/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Analytics/i }));
    expect(screen.getByRole('heading', { name: /Engineering Analytics/i })).toBeInTheDocument();
  });

  it('validates new task creation and persists new task', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /New Task/i })[0]);

    // Blank submission triggers accessible validation error
    fireEvent.click(screen.getByRole('button', { name: /^Create Task$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/cannot be empty/i);

    fireEvent.change(screen.getByLabelText(/Task Title \*/i), {
      target: { value: 'Verify multi-region quorum retry' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Create Task$/i }));

    fireEvent.click(screen.getByRole('button', { name: /Task Table/i }));
    expect(screen.getByText(/Verify multi-region quorum retry/i)).toBeInTheDocument();
  });

  it('switches workspaces and isolates project metrics cleanly', () => {
    render(<App />);
    const switcher = screen.getByLabelText(/Switch active workspace/i);
    fireEvent.change(switcher, { target: { value: 'ws-runtime' } });
    expect(screen.getByText(/Cycle 14 · Gateway v3 Rollout/i)).toBeInTheDocument();
    expect(screen.getByTestId('kpi-projects')).toHaveTextContent('1');
  });

  it('recovers gracefully when persisted localStorage payload is corrupted', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not valid json');
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Corrupted localStorage JSON/i);
  });
});
