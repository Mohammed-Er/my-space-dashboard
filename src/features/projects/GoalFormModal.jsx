import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getLocalTodayString } from '../../lib/dates';
import {
  GOAL_PERIOD_OPTIONS,
  getDefaultGoalDates,
  isGoalDateRangeValid,
} from './projectUtils';

export function GoalFormModal({ editingGoal, defaultPeriod = 'weekly', onClose, onSubmit }) {
  const today = getLocalTodayString();
  const initialPeriod = editingGoal?.period || defaultPeriod;
  const defaults = getDefaultGoalDates(initialPeriod, today);

  const [title, setTitle] = useState(editingGoal?.title || '');
  const [description, setDescription] = useState(editingGoal?.description || '');
  const [period, setPeriod] = useState(initialPeriod);
  const [startDate, setStartDate] = useState(editingGoal?.start_date || defaults.startDate);
  const [endDate, setEndDate] = useState(editingGoal?.end_date || defaults.endDate);
  const [isCompleted, setIsCompleted] = useState(Boolean(editingGoal?.is_completed));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePeriodChange = (nextPeriod) => {
    setPeriod(nextPeriod);
    if (!editingGoal) {
      const nextDates = getDefaultGoalDates(nextPeriod, today);
      setStartDate(nextDates.startDate);
      setEndDate(nextDates.endDate);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a goal title.');
      return;
    }

    if (!isGoalDateRangeValid(startDate, endDate)) {
      setError('End date must be on or after the start date.');
      return;
    }

    setSaving(true);
    const result = await onSubmit({
      title: trimmedTitle,
      description: description.trim() || null,
      period,
      startDate,
      endDate,
      isCompleted,
    });
    setSaving(false);

    if (result?.error) {
      setError(result.error.message || 'Could not save goal. Please try again.');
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
        aria-labelledby="goal-modal-title"
      >
        <div className="modal-header">
          <h2 id="goal-modal-title" className="card-title">
            {editingGoal ? 'Edit goal' : 'New goal'}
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
            <label htmlFor="goal-title">Goal title</label>
            <input
              id="goal-title"
              className="input"
              type="text"
              placeholder="e.g., Finish wireframe milestone"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label htmlFor="goal-description">Description</label>
            <textarea
              id="goal-description"
              className="input task-textarea"
              rows={2}
              placeholder="Optional context"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="goal-period">Period</label>
            <select
              id="goal-period"
              className="input"
              value={period}
              onChange={(event) => handlePeriodChange(event.target.value)}
            >
              {GOAL_PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="goal-start">Start date</label>
              <input
                id="goal-start"
                className="input tabular-nums"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="goal-end">End date</label>
              <input
                id="goal-end"
                className="input tabular-nums"
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                required
              />
            </div>
          </div>

          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={isCompleted}
              onChange={(event) => setIsCompleted(event.target.checked)}
            />
            <span>Mark as completed</span>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingGoal ? 'Save changes' : 'Add goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
