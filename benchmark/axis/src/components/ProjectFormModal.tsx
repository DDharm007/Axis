import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COLOR_PALETTE, type Project } from '../types';

interface ProjectFormModalProps {
  open: boolean;
  project: Project | null;
  onSave: (payload: { name: string; description: string; color: string; deadline: string }) => void;
  onClose: () => void;
}

function ProjectFormBody({
  project,
  onSave,
  onClose,
}: Omit<ProjectFormModalProps, 'open'>) {
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [color, setColor] = useState(project?.color ?? COLOR_PALETTE[0].hex);
  const [deadline, setDeadline] = useState(project?.deadline ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Project name is required.');
      return;
    }
    onSave({ name: trimmed, description: description.trim(), color, deadline });
  };

  return (
    <div className="tf-backdrop" role="presentation" onClick={onClose}>
      <div
        className="tf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tf-project-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 id="tf-project-modal-title" style={{ margin: 0, fontSize: '1.15rem' }}>
            {project ? 'Edit Project' : 'New Project'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
          <div>
            <label className="tf-field-label" htmlFor="axis-proj-name">
              Project Name
            </label>
            <input
              id="axis-proj-name"
              className="tf-input"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Core Auth Service"
              autoFocus
            />
            {error && <div className="tf-error">{error}</div>}
          </div>

          <div>
            <label className="tf-field-label" htmlFor="axis-proj-desc">
              Description
            </label>
            <textarea
              id="axis-proj-desc"
              className="tf-textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <span className="tf-field-label">Color</span>
            <div className="tf-swatches" role="radiogroup" aria-label="Project color">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  role="radio"
                  aria-label={c.label}
                  aria-checked={color === c.hex}
                  className={`tf-swatch ${color === c.hex ? 'selected' : ''}`}
                  style={{ backgroundColor: c.hex }}
                  onClick={() => setColor(c.hex)}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="tf-field-label" htmlFor="axis-proj-deadline">
              Deadline
            </label>
            <input
              id="axis-proj-deadline"
              type="date"
              className="tf-input"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {project ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProjectFormModal(props: ProjectFormModalProps) {
  if (!props.open) return null;
  return (
    <ProjectFormBody
      key={props.project?.id ?? 'new-project'}
      project={props.project}
      onSave={props.onSave}
      onClose={props.onClose}
    />
  );
}
