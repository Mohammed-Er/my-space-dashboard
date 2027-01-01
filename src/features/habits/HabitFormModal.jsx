import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WEEKDAY_OPTIONS } from './habitUtils';

export function HabitFormModal({
  editingHabit,
  categories,
  existingCustomRoutines,
  onClose,
  onSubmit,
}) {
  const [name, setName] = useState(editingHabit?.name || '');
  const [categoryId, setCategoryId] = useState(editingHabit?.category_id || '');
  const [routinePeriod, setRoutinePeriod] = useState(
    editingHabit?.routine_period || 'morning',
  );
  const [routineName, setRoutineName] = useState(editingHabit?.routine_name || '');
  const [recurrenceType, setRecurrenceType] = useState(
    editingHabit?.recurrence_type || 'daily',
  );
  const [recurrenceDays, setRecurrenceDays] = useState(
    editingHabit?.recurrence_type === 'selected_weekdays' &&
      Array.isArray(editingHabit.recurrence_days)
      ? [...editingHabit.recurrence_days]
      : [1, 3, 5],
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const toggleDay = (dayValue) => {
    setRecurrenceDays((prev) =>
      prev.includes(dayValue)
        ? prev.filter((item) => item !== dayValue)
        : [...prev, dayValue].sort((a, b) => a - b),
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a habit name.');
      return;
    }

    if (routinePeriod === 'custom' && !routineName.trim()) {
      setError('Please enter a name for the custom routine.');
      return;
    }

    if (recurrenceType === 'selected_weekdays' && recurrenceDays.length === 0) {
      setError('Select at least one weekday for this schedule.');
      return;
    }

    setSaving(true);
    const result = await onSubmit({
      name: trimmedName,
      categoryId: categoryId || null,
      routinePeriod,
      routineName: routinePeriod === 'custom' ? routineName.trim() : null,
      recurrenceType,
      recurrenceDays: recurrenceType === 'selected_weekdays' ? recurrenceDays : [],
    });
    setSaving(false);

    if (result?.error) {
      setError(result.error.message || 'Could not save habit. Please try again.');
      return;
    }

    onClose();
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
        aria-labelledby="habit-modal-title"
      >
        <div className="modal-header">
          <h2 id="habit-modal-title" className="card-title">
            {editingHabit ? 'Edit habit' : 'New habit'}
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
          <div className="error-box" role="alert" style={{ marginBottom: '14px' }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="habit-name">Habit name</label>
            <input
              id="habit-name"
              className="input"
              type="text"
              placeholder="e.g., Morning walk (20 min)"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="habit-routine">Routine</label>
              <select
                id="habit-routine"
                className="input"
                value={routinePeriod}
                onChange={(event) => setRoutinePeriod(event.target.value)}
              >
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
                <option value="custom">Custom routine</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="habit-category">Category</label>
              <select
                id="habit-category"
                className="input"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {routinePeriod === 'custom' && (
            <div className="field">
              <label htmlFor="habit-routine-name">Custom routine name</label>
              <input
                id="habit-routine-name"
                className="input"
                type="text"
                list="custom-routine-suggestions"
                placeholder="e.g., Afternoon, Workday Start"
                value={routineName}
                onChange={(event) => setRoutineName(event.target.value)}
                required
              />
              {existingCustomRoutines.length > 0 && (
                <datalist id="custom-routine-suggestions">
                  {existingCustomRoutines.map((label) => (
                    <option key={label} value={label} />
                  ))}
                </datalist>
              )}
            </div>
          )}

          <div className="field">
            <label htmlFor="habit-recurrence">Recurrence</label>
            <select
              id="habit-recurrence"
              className="input"
              value={recurrenceType}
              onChange={(event) => setRecurrenceType(event.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="selected_weekdays">Selected weekdays</option>
            </select>
          </div>

          {recurrenceType === 'selected_weekdays' && (
            <div className="field">
              <span className="field-label">Repeat on</span>
              <div className="weekday-picker" role="group" aria-label="Select weekdays">
                {WEEKDAY_OPTIONS.map((day) => {
                  const selected = recurrenceDays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      className={`weekday-btn${selected ? ' active' : ''}`}
                      onClick={() => toggleDay(day.value)}
                      aria-pressed={selected}
                      aria-label={day.label}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
              <p className="empty-state-hint">
                Select one day for a weekly habit, or multiple days for a custom schedule.
              </p>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingHabit ? 'Save changes' : 'Add habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
