import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { PROJECT_COLORS, type Project } from '../types';

interface ProjectModalProps {
  open: boolean;
  initialProject: Project | null;
  onSave: (data: { name: string; description: string; color: string; deadline: string }) => void;
  onClose: () => void;
}

export function ProjectModal({ open, initialProject, onSave, onClose }: ProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0].value);
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initialProject?.name ?? '');
    setDescription(initialProject?.description ?? '');
    setColor(initialProject?.color ?? PROJECT_COLORS[0].value);
    setDeadline(initialProject?.deadline ?? '');
    setError('');
  }, [open, initialProject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Project name is required.');
      return;
    }
    onSave({
      name: trimmed,
      description: description.trim(),
      color,
      deadline,
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="project-modal-title" className="modal-title">
            {initialProject ? 'Edit Project' : 'New Project'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div>
              <label className="field-label" htmlFor="proj-name">
                Project Name
              </label>
              <input
                id="proj-name"
                className="field-input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Platform Release v2"
                autoFocus
              />
              {error && <div className="field-error">{error}</div>}
            </div>

            <div>
              <label className="field-label" htmlFor="proj-desc">
                Description
              </label>
              <textarea
                id="proj-desc"
                className="field-textarea"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of goals and scope"
              />
            </div>

            <div>
              <span className="field-label">Color</span>
              <div className="color-swatches" role="radiogroup" aria-label="Project color">
                {PROJECT_COLORS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-label={opt.name}
                    aria-checked={color === opt.value}
                    role="radio"
                    className={`color-swatch ${color === opt.value ? 'selected' : ''}`}
                    style={{ backgroundColor: opt.value }}
                    onClick={() => setColor(opt.value)}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="proj-deadline">
                Deadline
              </label>
              <input
                id="proj-deadline"
                type="date"
                className="field-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {initialProject ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
