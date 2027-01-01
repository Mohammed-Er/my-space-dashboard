export const NOTE_TYPES = [
  { value: 'note', label: 'Note' },
  { value: 'journal', label: 'Journal' },
];

export const MOOD_OPTIONS = [
  { value: 'great', label: 'Great' },
  { value: 'good', label: 'Good' },
  { value: 'regular', label: 'Regular' },
  { value: 'low', label: 'Low' },
];

export function formatMoodLabel(mood) {
  const found = MOOD_OPTIONS.find((item) => item.value === mood);
  return found ? found.label : '';
}

export function filterNotes(notes, { typeFilter = 'all', categoryFilter = 'all', search = '' } = {}) {
  const query = search.trim().toLowerCase();
  return notes.filter((note) => {
    if (typeFilter !== 'all' && note.entry_type !== typeFilter) return false;
    if (categoryFilter !== 'all' && note.category_id !== categoryFilter) return false;
    if (query) {
      const hay = `${note.title || ''} ${note.content || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}
