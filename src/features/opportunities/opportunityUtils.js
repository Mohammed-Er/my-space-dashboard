export const OPPORTUNITY_TYPES = [
  { value: 'competition', label: 'Competition' },
  { value: 'scholarship', label: 'Scholarship' },
  { value: 'research', label: 'Research' },
  { value: 'internship', label: 'Internship' },
  { value: 'other', label: 'Other' },
];

export const OPPORTUNITY_STATUSES = [
  { value: 'researching', label: 'Researching' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'closed', label: 'Closed' },
];

export function formatOpportunityType(type) {
  const found = OPPORTUNITY_TYPES.find((item) => item.value === type);
  return found ? found.label : 'Other';
}

export function formatOpportunityStatus(status) {
  const found = OPPORTUNITY_STATUSES.find((item) => item.value === status);
  return found ? found.label : 'Researching';
}

/**
 * Validates that a URL is empty/null OR uses strictly http/https.
 * Blocks javascript:, data:, and malformed URLs.
 */
export function isValidHttpUrl(value) {
  if (!value || !String(value).trim()) return true;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSafeExternalUrl(value) {
  if (!value || !String(value).trim()) return null;
  const trimmed = String(value).trim();
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

export function normalizeChecklist(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item.text === 'string' && item.text.trim())
    .map((item, index) => ({
      id: item.id || `req-${index}-${Date.now()}`,
      text: item.text.trim(),
      is_completed: Boolean(item.is_completed),
    }));
}

export function computeChecklistProgress(list) {
  const items = normalizeChecklist(list);
  const total = items.length;
  const completed = items.filter((item) => item.is_completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percent };
}

export function createChecklistItem(text) {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    text: text.trim(),
    is_completed: false,
  };
}

export function filterOpportunities(opportunities, { typeFilter = 'all', statusFilter = 'all' } = {}) {
  return opportunities.filter((opp) => {
    if (typeFilter !== 'all' && opp.opportunity_type !== typeFilter) return false;
    if (statusFilter !== 'all' && opp.status !== statusFilter) return false;
    return true;
  });
}

export function isDeadlinePast(deadline, todayString) {
  return Boolean(deadline && deadline < todayString);
}
