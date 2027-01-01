
# MY SPACE — PROJECT RULES

## 1. Project identity

My Space is a private, customizable personal productivity and life-management application.

It manages:
- Daily routines and habits
- Tasks
- Daily, weekly and monthly planning
- Goals and projects
- Competitions and applications
- Learning and skills
- Notes and journal

The goal is to create a practical personal workspace, not a complicated project-management platform.

## 2. Required technology

- React + JavaScript
- Vite
- Regular CSS
- ESLint
- Lucide icons
- React Router
- Supabase PostgreSQL
- Supabase Auth
- GitHub
- Vercel

Do not migrate to TypeScript or introduce Tailwind CSS or unnecessary libraries/infrastructure.

## 3. Design system

The supplied screenshot at:

design-references/dashboard-reference.png

is the primary visual reference.

Visual direction:
- Warm off-white background: #F5F4F1
- White cards
- Dark charcoal text
- Muted gray secondary text
- Burnt orange accent: #F36B16
- Subtle borders and shadows
- 12–16px card radii
- Compact typography
- Balanced card layouts
- Clean Lucide icons

Avoid:
- Purple and blue gradients
- Glassmorphism
- Glowing borders
- Excessive rounded pills
- Large empty hero sections
- Generic AI SaaS templates
- Unnecessary animations
- Decorative AI illustrations

The application should look like a carefully designed productivity product.

## 4. Architecture

- Use reusable components.
- Keep pages and database logic organized.
- Keep ESLint passing with zero errors.
- Avoid unnecessary dependencies.
- Avoid oversized components.
- Separate frontend and database responsibilities.
- Follow accessible HTML practices.

## 5. Database and security

- Use Supabase PostgreSQL and Auth.
- Associate every personal record with its owner.
- Enable Row Level Security on every user-owned table.
- Keep database migrations in GitHub.
- Never expose secret or service-role keys.
- Never commit environment files or personal data.
- Use synthetic sample data.
- Do not allow unrestricted public registration.

## 6. Product behavior

Every interactive element must work.

All records must persist after refreshing.

Implement basic create, view, edit and delete functionality where appropriate.

Recurring habits must have separate completion records for individual dates.

Do not build complex notification systems, learning-resource databases, practice-session history, advanced analytics or unnecessary tracking systems.

The Pomodoro timer does not need session history.

Archive should use a simple archived status or timestamp.

Use the user's local timezone consistently.

## 7. Personal wellbeing

Support customizable personal routines, exercise attendance and general wellbeing check-ins.

Do not implement calorie counting, weight tracking or body-measurement targets.

## 8. Development workflow

- Read docs/PRODUCT_SPEC.md before implementation.
- Implement one milestone at a time.
- Explain architectural decisions.
- Test important functions.
- Run the production build.
- Inspect browser errors.
- Keep documentation updated.
- Do not silently remove existing functionality.

## 9. Git workflow

- Keep main stable.
- Use feature branches for major changes.
- Make focused commits.
- Review changes before merging.
- Never commit secrets or personal data.

## 10. Agent behavior

Before large changes:
1. Inspect existing files.
2. Read relevant documentation.
3. Explain intended changes.
4. Identify risks.
5. Implement only the approved scope.

Never implement unnecessary features simply because they are technically possible.

Prioritize simplicity, functionality, security and visual consistency.
