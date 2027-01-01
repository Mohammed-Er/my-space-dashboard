import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getLocalTodayString } from '../../lib/dates';
import { MOOD_OPTIONS, NOTE_TYPES } from './noteUtils';

export function NoteFormModal({
  editingNote,
  defaultType = 'note',
  defaultDate = '',
  categories = [],
  onClose,
  onSubmit,
}) {
  const today = getLocalTodayString();
  const [entryType, setEntryType] = useState(editingNote?.entry_type || defaultType);
  const [title, setTitle] = useState(editingNote?.title || '');
  const [content, setContent] = useState(editingNote?.content || '');
  const [entryDate, setEntryDate] = useState(
    editingNote?.entry_date || defaultDate || today,
  );
  const [categoryId, setCategoryId] = useState(editingNote?.category_id || '');
  const [mood, setMood] = useState(editingNote?.mood || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() && !content.trim()) {
      setError('Enter a title or some content.');
      return;
    }

    setSaving(true);
    const result = await onSubmit({
      entryType,
      title: title.trim(),
      content: content.trim(),
      entryDate: entryDate || today,
      categoryId: categoryId || null,
      mood: entryType === 'journal' ? mood || null : null,
    });
    setSaving(false);

    if (result?.error) {
      setError(result.error.message || 'Could not save entry.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card modal-card" role="dialog" aria-modal="true" aria-labelledby="note-modal-title">
        <div className="modal-header">
          <h2 id="note-modal-title" className="card-title">
            {editingNote
              ? 'Edit entry'
              : entryType === 'journal'
                ? 'New journal entry'
                : 'New note'}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="error-box" role="alert" style={{ marginBottom: '14px' }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-row-2">
            <div className="field">
              <label htmlFor="note-type">Type</label>
              <select
                id="note-type"
                className="input"
                value={entryType}
                onChange={(e) => setEntryType(e.target.value)}
              >
                {NOTE_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="note-date">Date</label>
              <input
                id="note-date"
                className="input tabular-nums"
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="note-title">Title</label>
            <input
              id="note-title"
              className="input"
              type="text"
              placeholder={entryType === 'journal' ? 'Daily Reflection' : 'Note title'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="note-content">Content</label>
            <textarea
              id="note-content"
              className="input task-textarea"
              rows={6}
              placeholder={
                entryType === 'journal'
                  ? 'Write your reflection for the day...'
                  : 'Write your quick note...'
              }
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="note-category">Category</label>
              <select
                id="note-category"
                className="input"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {entryType === 'journal' && (
              <div className="field">
                <label htmlFor="note-mood">Mood (optional)</label>
                <select
                  id="note-mood"
                  className="input"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                >
                  <option value="">No mood</option>
                  {MOOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingNote ? 'Save changes' : 'Save entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
