import React from 'react';
import { useOrbit } from '../../store/OrbitContext';
import { Modal } from '../ui/Primitives';

const SHORTCUTS = [
  { keys: ['⌘ / Ctrl', 'K'], label: 'Open global command palette & search' },
  { keys: ['C'], label: 'Create a new engineering task' },
  { keys: ['1 – 8'], label: 'Switch between main ORBIT views' },
  { keys: ['?'], label: 'Toggle this keyboard shortcuts modal' },
  { keys: ['Esc'], label: 'Close open drawer, modal, or palette' },
];

export const ShortcutsModal: React.FC = () => {
  const { isShortcutsOpen, setShortcutsOpen } = useOrbit();
  return (
    <Modal
      open={isShortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      title="Keyboard Shortcuts"
      subtitle="Navigate ORBIT at full velocity without leaving your keyboard."
      maxWidthClass="max-w-md"
    >
      <div className="divide-y orbit-border">
        {SHORTCUTS.map((s) => (
          <div key={s.label} className="py-2.5 flex items-center justify-between gap-4">
            <span className="text-xs orbit-text-secondary">{s.label}</span>
            <div className="flex items-center gap-1 shrink-0">
              {s.keys.map((k) => (
                <kbd
                  key={k}
                  className="px-2 py-0.5 rounded-md orbit-elevated border orbit-border font-mono text-[11px] orbit-text-primary"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
};
