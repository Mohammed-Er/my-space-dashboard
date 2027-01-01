import {
  Archive,
  BookOpen,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  NotebookPen,
  Repeat,
  Settings,
  Trophy,
} from 'lucide-react';

export const PRIMARY_NAV_ITEMS = [
  { to: '/', label: 'Today', icon: LayoutDashboard, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/habits', label: 'Habits & Routines', icon: Repeat },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
];

export const SECONDARY_NAV_ITEMS = [
  { to: '/projects', label: 'Projects & Goals', icon: FolderKanban },
  { to: '/opportunities', label: 'Opportunities', icon: Trophy },
  { to: '/learning', label: 'Learning', icon: BookOpen },
  { to: '/notes', label: 'Notes & Journal', icon: NotebookPen },
  { to: '/archive', label: 'Archive', icon: Archive },
];

export const SETTINGS_NAV_ITEM = {
  to: '/settings',
  label: 'Settings',
  icon: Settings,
};

export const ROUTE_TITLES = [
  ...PRIMARY_NAV_ITEMS,
  ...SECONDARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
].reduce((acc, item) => {
  acc[item.to] = item.label;
  return acc;
}, {});
