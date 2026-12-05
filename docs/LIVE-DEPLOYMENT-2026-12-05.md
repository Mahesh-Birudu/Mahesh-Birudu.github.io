# Live UI refinements — 5 December 2026

Deployed company header 1.8.10.0, search filters 1.0.11.0, and column splitter 2.0.4.0 without changing solution/component IDs or API permissions. The live authenticated assistant transport and billing configuration were preserved.

Changes: desktop show/hide filters button now has a funnel and state chevron; section gap above the cards decreased from approximately 108 px to 52 px at a 1280 px viewport. The mobile drawer matches the portfolio search field, heading icon, inline accordions, Reset and Show results footer, and circular close control. Global option search survives PnP element replacement and retains opaque refiner values. The desktop AI launcher uses the portfolio radial background, circular border and glow. Chat uses the signed-in employee's first name, short suggestion chips, gradient composer and conditional send arrow.

Validation: three type checks passed; 25 header, 19 filter and 20 layout tests passed. Production builds and packages completed. Live browser checks confirmed all three new hashed assets, drawer search, selecting SharePoint Developer and applying it returned the matching profile, Reset restored all 19 profiles, and the close icon had zero horizontal center offset. Desktop button icons, reduced spacing, AI launcher, and mobile chat were visually inspected. Native SharePoint app rendering was not directly tested.

Spacing compatibility uses the existing SharePoint CanvasControl boundary scoped to a rendered m365-page-layout, because the outer host can attach after initial SPFx render. Native page-edit spacing remains unchanged.
