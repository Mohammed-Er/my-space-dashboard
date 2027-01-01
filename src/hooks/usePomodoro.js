import { useEffect, useState } from 'react';

export function formatTimerSeconds(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Pure client-side Pomodoro timer hook (no session history database).
 */
export function usePomodoro({ focusMinutes = 25, breakMinutes = 5 } = {}) {
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'
  const [customFocus, setCustomFocus] = useState(focusMinutes);
  const [customBreak, setCustomBreak] = useState(breakMinutes);
  const [remainingSeconds, setRemainingSeconds] = useState(focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return undefined;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const start = () => {
    if (remainingSeconds === 0) {
      setRemainingSeconds((mode === 'focus' ? customFocus : customBreak) * 60);
    }
    setIsRunning(true);
  };

  const pause = () => setIsRunning(false);

  const reset = (nextMode = mode) => {
    setIsRunning(false);
    setMode(nextMode);
    setRemainingSeconds((nextMode === 'focus' ? customFocus : customBreak) * 60);
  };

  const switchMode = (nextMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setRemainingSeconds((nextMode === 'focus' ? customFocus : customBreak) * 60);
  };

  const applyDurations = (nextFocus, nextBreak) => {
    const safeFocus = Math.max(1, Math.min(180, Number(nextFocus) || 25));
    const safeBreak = Math.max(1, Math.min(60, Number(nextBreak) || 5));
    setCustomFocus(safeFocus);
    setCustomBreak(safeBreak);
    setIsRunning(false);
    setRemainingSeconds((mode === 'focus' ? safeFocus : safeBreak) * 60);
  };

  return {
    mode,
    customFocus,
    customBreak,
    remainingSeconds,
    isRunning,
    start,
    pause,
    reset,
    switchMode,
    applyDurations,
  };
}
