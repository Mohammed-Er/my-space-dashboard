export const SKILL_STATUS_OPTIONS = [
  { value: 'queued', label: 'Queued' },
  { value: 'learning', label: 'Learning' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

export function formatSkillStatus(status) {
  const found = SKILL_STATUS_OPTIONS.find((item) => item.value === status);
  return found ? found.label : 'Learning';
}

export function normalizeSkillMilestones(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item.title === 'string' && item.title.trim())
    .map((item, idx) => ({
      id: item.id || `ms-${idx}-${Date.now()}`,
      title: item.title.trim(),
      is_completed: Boolean(item.is_completed),
    }));
}

export function normalizeResourceLinks(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item.url === 'string' && item.url.trim())
    .map((item, idx) => ({
      id: item.id || `lnk-${idx}-${Date.now()}`,
      title: (item.title || item.url).trim(),
      url: item.url.trim(),
    }));
}

export function computeSkillProgress(milestones) {
  const items = normalizeSkillMilestones(milestones);
  const total = items.length;
  const completed = items.filter((item) => item.is_completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percent };
}

export function makeItemId(prefix) {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
