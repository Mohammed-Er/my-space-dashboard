
# MY SPACE — PRODUCT SPECIFICATION

## 1. Product overview

My Space is a private personal productivity and life-management web application.

It provides one central place to manage:
- Daily routines
- Tasks and deadlines
- Weekly and monthly plans
- Personal goals
- Projects
- Competitions and applications
- Skills being learned
- Notes and journal entries

The application should be customizable, easy to use and visually appealing.

It should not become an unnecessarily complicated project-management system.

## 2. Visual design

Use the screenshot:

design-references/dashboard-reference.png

as the primary visual reference.

Design characteristics:
- Warm off-white background.
- White cards.
- Dark charcoal text.
- Muted gray secondary text.
- Burnt orange accent (#F36B16).
- Subtle borders and shadows.
- Compact information-rich dashboard.
- Permanent desktop sidebar.
- Asymmetric card grid.
- Responsive mobile layout.

Avoid generic AI-generated SaaS styling, gradients, glassmorphism, oversized headings and excessive animation.

## 3. Main navigation

1. Today
2. Planner
3. Habits & Routines
4. Tasks
5. Projects & Goals
6. Opportunities
7. Learning
8. Notes & Journal
9. Archive
10. Settings

## 4. Dashboard

Display:
- Current date and greeting.
- Today's habit progress.
- Today's tasks.
- Monthly calendar.
- Upcoming deadlines.
- Weekly goals.
- Monthly goals.
- Active projects.
- Daily reflection.
- Pomodoro timer.

Use real user data.

The first version can have a predefined dashboard layout. Advanced widget resizing and drag-and-drop can be added later.

## 5. Habits and routines

Users can:
- Add, edit and delete habits.
- Create custom categories.
- Create morning, evening and custom routines.
- Choose daily, weekly or selected-weekday recurrence.
- Mark habits complete for a particular date.
- View previous completion records.
- Reorder habits.

Store habit definitions separately from completion logs.

## 6. Tasks

Every task supports:
- Title.
- Description.
- Due date.
- Optional time.
- Priority.
- Category.
- Status.
- Optional project association.

Support:
- Today.
- Upcoming.
- Overdue.
- Completed.

Users can create, edit, delete and complete tasks.

## 7. Planner

Provide:
- Daily view.
- Weekly view.
- Monthly calendar.

Display tasks, goals, deadlines and project milestones in the appropriate periods.

Support daily, weekly and monthly goals through one simple goals system.

## 8. Projects and goals

Projects support:
- Name.
- Description.
- Start date.
- Deadline.
- Status.
- Tasks.
- Milestones.
- Notes.

Project progress should reflect actual completed project tasks and milestones (milestones stored via `tasks.is_milestone` so nothing is counted twice).

Goals support:
- Title.
- Description.
- Period: daily, weekly or monthly.
- Start and end dates.
- Completion status.

## 9. Opportunities and applications

Track:
- Competitions.
- Scholarships.
- Research programs.
- Internships.

Each opportunity supports:
- Name.
- Organization.
- Type.
- Official URL.
- Deadline.
- Status.
- Requirements checklist.
- Notes.
- Next action.

## 10. Learning

A simple list of skills being learned.

Each skill supports:
- Name.
- Short description.
- Learning goal.
- Current status.
- Optional notes.

Do not build a learning-resource management system or practice-session history.

## 11. Notes and journal

Provide:
- Simple editable notes.
- Daily journal entries.
- Titles and content.
- Dates.
- Basic categories.
- Search.
- Delete and archive.

Use one simple notes system with a type field to distinguish notes from journal entries.

## 12. Pomodoro

A simple working timer:
- Start.
- Pause.
- Resume.
- Reset.
- Custom focus and break durations.

No session-history database is required.

## 13. Settings

Provide:
- Light and dark themes.
- Custom categories.
- Basic account settings.
- Data export to JSON or CSV.

Advanced dashboard customization can be added in a later version.

## 14. Mobile

The application must work on:
- Desktop.
- Tablet.
- Mobile.

Use a collapsible sidebar on smaller screens.

## 15. Technical architecture

Use:
- React
- JavaScript
- Vite
- Regular CSS (CSS custom properties)
- Lucide icons
- React Router
- Supabase Auth
- Supabase PostgreSQL

Use GitHub for version control and Vercel for deployment.

Avoid unnecessary libraries and backend services.

## 16. Database

Use these core tables:

- categories
- habits
- habit_logs
- tasks (includes `is_milestone` for project milestones)
- goals
- projects
- opportunities (includes `requirements_checklist` JSONB and `'other'` type)
- skills (includes `milestones` and `resource_links` JSONB)
- notes (includes optional `mood` on journal entries)
- user_settings

Use appropriate foreign keys and ownership relationships.

Use archived_at or an equivalent status field to archive records instead of a separate archive database.

Every personal record must belong to its authenticated user.

## 17. Security

- Authentication is required.
- The initial application is private.
- Enable Row Level Security on all user-owned tables.
- Never expose service-role keys.
- Never commit secrets.
- Do not enable unrestricted public registration.
- Test actual database access policies.

## 18. Scope control

The first version must focus on working daily routines, tasks, planning, projects and applications.

Do not implement:
- Calorie tracking.
- Weight tracking.
- Learning-resource databases.
- Practice-session history.
- Complex notifications.
- Advanced analytics.
- Complex calendar scheduling.
- Advanced drag-and-drop dashboard editing.
- Unnecessary integrations.
- AI features.

Any new feature must be reviewed before implementation.

## 19. Definition of done

The application is ready for its first release when:
- Users can sign in securely.
- All core records can be created and edited.
- Data persists after refreshing.
- Habit completion history works.
- Planner dates are correct.
- Project milestones work.
- Applications and checklists work.
- The dashboard uses real data.
- Mobile layout works.
- No major browser or build errors remain.
