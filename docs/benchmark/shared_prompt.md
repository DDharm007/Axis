Build **TaskFlow**, a modern, responsive project-management web application for individuals and small development teams.

### Functional requirements

**1. Dashboard**
- Overview of total projects.
- Total tasks.
- Completed tasks.
- Pending tasks.
- Overdue tasks.
- Progress indicators.
- Recently updated projects.
- Upcoming deadlines.

**2. Project management**
- Create a project.
- Edit project details.
- Delete a project with confirmation.
- Assign a project color.
- Set project descriptions and deadlines.
- Display project completion progress.

**3. Task management**
- Create tasks.
- Edit tasks.
- Delete tasks.
- Set task titles and descriptions.
- Set priority: Low, Medium, High.
- Set status: Todo, In Progress, Completed.
- Set due dates.
- Assign tasks to projects.
- Mark tasks as completed.

**4. Task organization**
- Search tasks.
- Filter by status.
- Filter by priority.
- Filter by project.
- Sort by due date and priority.
- Display overdue tasks correctly.

**5. Persistence**
- Application data must survive a page refresh.
- Use a suitable local persistence approach if no backend is explicitly required.
- Prevent accidental data loss.
- Handle empty and invalid states.

**6. Interface**
- Professional, modern SaaS design.
- Responsive desktop, tablet, and mobile layouts.
- Clear navigation.
- Consistent typography and spacing.
- Functional dialogs and interactive controls.
- Accessible labels and keyboard navigation.
- Loading, empty, and error states where relevant.

**7. Initial data**
- Include realistic sample projects and tasks.
- Make sure the dashboard contains meaningful data on first launch.
- Provide enough sample records to exercise search, filtering, priority, completion, and overdue states.

### Technical constraints

- Stack: React, TypeScript, Vite, CSS (or an appropriate styling library already available in the environment).
- No backend, external paid service, or external API requirement.
- Verify that TypeScript type-checking (`tsc --noEmit`) and production build (`npm run build`) pass cleanly.
