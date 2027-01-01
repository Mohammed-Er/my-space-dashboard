import { useState } from 'react';
import { Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { formatTimerSeconds, usePomodoro } from '../../hooks/usePomodoro';

export function PomodoroCard({ defaultFocus = 25, defaultBreak = 5 }) {
  const timer = usePomodoro({ focusMinutes: defaultFocus, breakMinutes: defaultBreak });
  const [showSettings, setShowSettings] = useState(false);
  const [focusInput, setFocusInput] = useState(String(defaultFocus));
  const [breakInput, setBreakInput] = useState(String(defaultBreak));

  const handleApply = (e) => {
    e.preventDefault();
    timer.applyDurations(focusInput, breakInput);
    setShowSettings(false);
  };

  return (
    <section className="card card-accent span-6 pomodoro-card" aria-label="Pomodoro timer">
      <div className="pomodoro-top">
        <div className="pomodoro-mode-tabs" role="tablist" aria-label="Timer mode">
          <button
            type="button"
            role="tab"
            aria-selected={timer.mode === 'focus'}
            className={`pomodoro-mode-btn${timer.mode === 'focus' ? ' active' : ''}`}
            onClick={() => timer.switchMode('focus')}
          >
            Focus
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={timer.mode === 'break'}
            className={`pomodoro-mode-btn${timer.mode === 'break' ? ' active' : ''}`}
            onClick={() => timer.switchMode('break')}
          >
            Break
          </button>
        </div>

        <button
          type="button"
          className="pomodoro-icon-btn"
          onClick={() => {
            setFocusInput(String(timer.customFocus));
            setBreakInput(String(timer.customBreak));
            setShowSettings((prev) => !prev);
          }}
          aria-expanded={showSettings}
          aria-label="Customize timer durations"
          title="Customize durations"
        >
          <SlidersHorizontal size={15} />
        </button>
      </div>

      {showSettings ? (
        <form className="pomodoro-settings" onSubmit={handleApply}>
          <label className="pomodoro-setting-field">
            <span>Focus (min)</span>
            <input
              type="number"
              min="1"
              max="180"
              value={focusInput}
              onChange={(e) => setFocusInput(e.target.value)}
            />
          </label>
          <label className="pomodoro-setting-field">
            <span>Break (min)</span>
            <input
              type="number"
              min="1"
              max="60"
              value={breakInput}
              onChange={(e) => setBreakInput(e.target.value)}
            />
          </label>
          <button type="submit" className="pomodoro-apply-btn">
            Apply
          </button>
        </form>
      ) : (
        <div className="pomodoro-main">
          <div className="pomodoro-digits tabular-nums">
            {formatTimerSeconds(timer.remainingSeconds)}
          </div>
          <div className="pomodoro-actions">
            <button
              type="button"
              className="pomodoro-play-btn"
              onClick={timer.isRunning ? timer.pause : timer.start}
              aria-label={timer.isRunning ? 'Pause timer' : 'Start timer'}
            >
              {timer.isRunning ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button
              type="button"
              className="pomodoro-icon-btn"
              onClick={() => timer.reset()}
              aria-label="Reset timer"
              title="Reset"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
