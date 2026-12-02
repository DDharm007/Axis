# Product UI Patterns — Category-Specific Composition

> Different products need different interfaces. Never apply the same dashboard to every category.

For each category: what to emphasize, the layout instinct, key components, and the failure to avoid. Pair with a design language from [design-language-selection.md](design-language-selection.md).

## SaaS Dashboards
- **Emphasize**: the primary workflow, current state at a glance, quick action.
- **Layout**: a real workspace shell — navigation, primary surface, contextual detail.
- **Key components**: meaningful KPIs (only if top-line metrics are the content), activity, primary CTA.
- **Avoid**: the default four-stat-card + chart + table template that says nothing about the product.

## Developer Tools
- **Emphasize**: information density, navigation speed, code-oriented content, operational feedback.
- **Layout**: dense multi-region shell, keyboard-first, command palette, clear status.
- **Key components**: code blocks with copy, logs, tables, filters, diff/compare, status badges.
- **Avoid**: marketing-style spaciousness that wastes an expert's time.

## Admin Panels
- **Emphasize**: CRUD efficiency, search/filter, bulk actions, auditability.
- **Layout**: table-driven with detail views; strong filters; clear destructive-action safeguards.
- **Key components**: data tables, forms, confirmations, bulk selection, empty states.
- **Avoid**: hiding essential admin actions behind decoration; unguarded destructive actions.

## Marketplaces
- **Emphasize**: discovery, filtering, comparison, product presentation, purchasing.
- **Layout**: search + faceted filters + grid/list of results + strong detail pages.
- **Key components**: product cards with real imagery/pricing, filter rails, reviews, trust signals.
- **Avoid**: a single generic card grid with no filtering or comparison.

## E-Commerce
- **Emphasize**: product detail, cart, checkout clarity, trust, low-friction purchase.
- **Layout**: category browsing → product detail → cart → checkout; persistent cart affordance.
- **Key components**: galleries, variants, quantity, cart, checkout steps, order summary.
- **Avoid**: a checkout that hides costs or demands unnecessary fields.

## Portfolio Websites
- **Emphasize**: identity, editorial storytelling, projects, visual presentation.
- **Layout**: editorial/canvas; strong type; case studies with real visuals.
- **Key components**: project showcases, about, contact, clear navigation.
- **Avoid**: template hero + identical project cards with no point of view.

## Landing Pages
- **Emphasize**: value proposition, proof, single conversion goal.
- **Layout**: strong hero → evidence/sections → repeated CTA; fast, scannable.
- **Key components**: real product imagery, benefits, testimonials/proof, one primary CTA.
- **Avoid**: generic headline + two buttons + floating blob with no proof.

## Productivity Tools
- **Emphasize**: speed of task loops, focus, minimal chrome, keyboard support.
- **Layout**: primary workspace + minimal chrome; fast create/edit; clear state.
- **Key components**: inline editing, shortcuts, undo, command palette, empty-state guidance.
- **Avoid**: heavy chrome that slows the core loop.

## Analytics Platforms
- **Emphasize**: data comprehension, comparison, drill-down, time ranges.
- **Layout**: filters/time controls → key charts → breakdowns/tables; consistent chart language.
- **Key components**: varied real charts (line/area/bar/donut/sparkline), legends, tooltips, tables.
- **Avoid**: decorative charts without data or a question they answer.

## CRM Systems
- **Emphasize**: pipeline visibility, records, activities, follow-ups.
- **Layout**: pipeline/board + record detail + activity timeline; strong search.
- **Key components**: kanban pipelines, contact/deal records, activity feeds, quick actions.
- **Avoid**: burying records behind deep navigation; missing activity context.

## Creative Applications
- **Emphasize**: the canvas/work, direct manipulation, tool discovery, performance.
- **Layout**: canvas-first with floating tool chrome; property inspectors; layers/objects.
- **Key components**: toolbars, color/material controls, layers, properties, undo/redo.
- **Avoid**: heavy modal flows interrupting direct manipulation.

## Educational Platforms
- **Emphasize**: progress, structure, comprehension, motivation.
- **Layout**: course/module structure + lesson content + progress indicators.
- **Key components**: progress, lesson nav, exercises/quizzes, clear next step.
- **Avoid**: unstructured content dumps without progression.

## Financial Dashboards
- **Emphasize**: accuracy, legibility, trustworthy numerics, time context, risk clarity.
- **Layout**: dense, tabular, precise; strong numeric alignment; clear status/risk.
- **Key components**: tabular figures, time ranges, comparisons, status/risk indicators, exports.
- **Avoid**: playful styling that undermines trust; color-only meaning.

## Social Platforms
- **Emphasize**: content flow, identity, interaction, notifications, timely updates.
- **Layout**: feed/composition + profiles + interactions; fast, readable cards.
- **Key components**: feed items, composer, reactions, notifications, profiles.
- **Avoid**: identical card feed with no hierarchy or media handling.

## Documentation Websites
- **Emphasize**: findability, scannable structure, code examples, navigation.
- **Layout**: sidebar nav + measured content + on-page TOC + search.
- **Key components**: search, sidebar tree, code blocks with copy, callouts, prev/next.
- **Avoid**: unreadable measure, missing search, broken anchors.

## Cross-Category Rules

- Choose layout from the information architecture, not from habit.
- Match the design language to the category and audience.
- Ensure the primary workflow is obvious and fast.
- Keep one hierarchy per screen; make real data and states present.
- Validate the result against [visual-quality-checklist.md](visual-quality-checklist.md).

## Checklist

- [ ] The layout archetype matches the category's workflow.
- [ ] Key category components are present and functional.
- [ ] The category-specific failure mode is avoided.
- [ ] Composition differs appropriately from unrelated categories.
