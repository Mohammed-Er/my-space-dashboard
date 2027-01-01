import { useEffect, useState } from 'react';
import { Pencil, Trash2, X, Check } from 'lucide-react';
import { CATEGORY_COLOR_SWATCHES } from './habitUtils';

const DEFAULT_SCOPE_OPTIONS = [
  { value: 'habit', label: 'Habits only' },
  { value: 'general', label: 'General (shared)' },
];

export function CategoryManagerModal({
  categories,
  title = 'Habit Categories',
  defaultScope = 'habit',
  scopeOptions = DEFAULT_SCOPE_OPTIONS,
  emptyMessage = 'No habit categories yet.',
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}) {
  const [name, setName] = useState('');
  const [scope, setScope] = useState(defaultScope);
  const [color, setColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const formatCategoryError = (err, fallback) => {
    if (err?.code === '23505') {
      return 'A category with that name already exists in this scope.';
    }
    return err?.message || fallback;
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Enter a category name.');
      return;
    }

    setBusy(true);
    const result = await onCreate({ name: name.trim(), scope, color });
    setBusy(false);

    if (result?.error) {
      setError(formatCategoryError(result.error, 'Could not create category.'));
      return;
    }

    setName('');
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setEditName(category.name);
    setEditColor(category.color || CATEGORY_COLOR_SWATCHES[0]);
    setError('');
  };

  const saveEdit = async (category) => {
    if (!editName.trim()) {
      setError('Category name cannot be empty.');
      return;
    }
    setBusy(true);
    const result = await onUpdate(category.id, {
      name: editName.trim(),
      color: editColor,
    });
    setBusy(false);
    if (result?.error) {
      setError(formatCategoryError(result.error, 'Could not update category.'));
      return;
    }
    setEditingId(null);
  };

  const handleDelete = async (category) => {
    setError('');
    setBusy(true);
    const result = await onDelete(category.id);
    setBusy(false);
    if (result?.error) {
      setError(result.error.message || 'Could not delete category.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
      >
        <div className="modal-header">
          <h2 id="category-modal-title" className="card-title">
            {title}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="error-box" role="alert" style={{ marginBottom: '12px' }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleCreate} noValidate>
          <div className="form-row-2">
            <div className="field">
              <label htmlFor="new-category-name">New category</label>
              <input
                id="new-category-name"
                className="input"
                type="text"
                placeholder="e.g., Wellness"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="new-category-scope">Scope</label>
              <select
                id="new-category-scope"
                className="input"
                value={scope}
                onChange={(event) => setScope(event.target.value)}
              >
                {scopeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="category-swatch-row">
            <span className="field-label">Color</span>
            <div className="swatch-group" role="group" aria-label="Category color">
              {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  className={`swatch-btn${color === swatch ? ' active' : ''}`}
                  style={{ backgroundColor: swatch }}
                  onClick={() => setColor(swatch)}
                  aria-label={`Color ${swatch}`}
                  aria-pressed={color === swatch}
                />
              ))}
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy}
              style={{ marginLeft: 'auto' }}
            >
              Add
            </button>
          </div>
        </form>

        <div className="category-list">
          {categories.length === 0 ? (
            <p className="empty-state-hint">{emptyMessage}</p>
          ) : (
            categories.map((category) => (
              <div key={category.id} className="category-item">
                {editingId === category.id ? (
                  <div className="category-edit-row">
                    <input
                      type="text"
                      className="input"
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                      aria-label="Edit category name"
                    />
                    <div className="swatch-group">
                      {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          className={`swatch-btn swatch-sm${editColor === swatch ? ' active' : ''}`}
                          style={{ backgroundColor: swatch }}
                          onClick={() => setEditColor(swatch)}
                          aria-label={`Select ${swatch}`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="row-icon-btn"
                      onClick={() => saveEdit(category)}
                      disabled={busy}
                      aria-label="Save category"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      className="row-icon-btn"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel edit"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="category-item-main">
                      <span
                        className="category-dot"
                        style={{ backgroundColor: category.color || '#8a857d' }}
                        aria-hidden="true"
                      />
                      <span className="category-item-name">{category.name}</span>
                      <span className="category-scope-tag">{category.scope}</span>
                    </div>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="row-icon-btn"
                        onClick={() => startEdit(category)}
                        disabled={busy}
                        aria-label={`Edit ${category.name}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="row-icon-btn danger"
                        onClick={() => handleDelete(category)}
                        disabled={busy}
                        aria-label={`Delete ${category.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
