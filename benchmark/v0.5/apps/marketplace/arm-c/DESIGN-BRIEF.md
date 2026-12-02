# DEPOT — design brief (Arm C, AXIS V0.5.0)

Product: a curated marketplace for working objects — tools, instruments, furniture from small makers. Buyers browse by category and city; sellers list items and see their tray.

## Spine

Swiss market catalogue: bright paper, ink type, one cobalt accent, catalogue plate numbers, price blocks set like tickets. Editorial masthead above a product grid; no rounded cards, no shadows. Georgia for object names, Segoe UI for everything structural, monospaced prices.

## Foundations

- Colour: paper `#faf8f2`, white sheet `#fffefb`, ink `#17191c`, muted `#5d5a51`, line `#ddd8ca`, cobalt `#1e40af`, cobalt wash `#e8ecfb`, stamp red `#b91c1c`.
- Type: Georgia 22–26px for listing names; Segoe UI 15px body; 34–42px h1; prices 15px Consolas. Caps labels 10.5px tracking .12em.
- Layout: 8px rhythm; masthead rule under header; plate numbers 01–N in the top-left of each listing; price anchored bottom-right.

## Composition contract

- Desktop: masthead with lede left, primary action right; feature strip (one large listing + catalogue facts) above a 3-column catalogue; category chips on a rule.
- Tablet: 2-column catalogue, feature strip stacks.
- Mobile: two-tier header, full-width search, category chips scroll, 2-column compact listings (name, maker, price visible without truncation), sell CTA full-width; drawer nav. 320: listings drop to 1 column to keep prices and names intact.
- Sellers route: ranked roster with rating/volume columns (scroll container at narrow widths).
- Sell route: numbered steps + "your tray" list.

## Interaction & a11y

Create-listing bottom sheet dialog on mobile with focus trap, Escape close, focus restore. Listing submit prepends a new plate to the catalogue and persists in localStorage. Visible focus rings, `aria-current`, live status region, 44px targets, reduced motion honoured.

## Verification plan

Capture browse/sellers/sell at four viewports; measure overflow, contrast, clipping, touch targets, console/network errors, functional contract; correct findings and re-capture before publishing.
