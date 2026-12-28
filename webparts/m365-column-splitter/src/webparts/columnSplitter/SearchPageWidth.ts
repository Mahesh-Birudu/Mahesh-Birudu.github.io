import {responsiveContentCss} from '@mahesh/m365-search-brand/homepage';

/** Deliberately restricted to the four existing Metrics search pages. */
export function isSearchPage(path:string):boolean {
 try{return /^\/sites\/metrics\/sitepages\/(news|modernpnp|documentmanagement|informationtechnology)\.aspx$/i.test(decodeURIComponent(path));}catch{return false;}
}
const scope='[data-ds-search-layout]';
// All horizontal calculations come from the same brand utility as Home(1).
// Keep the banner row full-bleed; inset its content children instead of its background.
export const searchPageWidthCss=`
${scope}{container:ds-search / inline-size;box-sizing:border-box;width:100%!important;max-width:none!important;min-width:0}
${responsiveContentCss(scope+' [data-ds-search-row]:not([data-ds-search-banner-row])')}
${scope} [data-ds-search-row]{min-width:0}
${scope} [data-ds-search-row] .CanvasZoneSectionContainer{box-sizing:border-box;width:100%!important;max-width:none!important;padding-inline:0!important;margin-inline:0!important;min-width:0}
${scope} [data-ds-search-row] .CanvasSection{box-sizing:border-box;padding-inline:0!important;min-width:0}
${scope} [data-ds-search-row] :is(.ControlZone,[data-automation-id="CanvasControl"]){padding-inline:0!important;margin-inline:0!important;min-width:0}
${scope} [data-ds-search-banner-row]{box-sizing:border-box;width:100%!important;max-width:none!important;padding-inline:0!important;margin-inline:0!important}
${scope} .m365-verticals{width:100%;min-width:0}
${responsiveContentCss(scope+' [data-ds-search-banner-row] :is(.m365-verticals-header,.m365-verticals-nav,.m365-verticals-description)')}
${responsiveContentCss(scope+' [data-ds-search-banner-row] [data-ds-search-inset]')}

/* Like the homepage: a full-bleed backdrop behind an inset, white content band.
   Inherit the existing configured banner image, including custom images. The
   pseudo-element's containing block is the natural verticals section, so its
   bottom follows wrapped descriptions without measuring or fixing a height.
   The original banner keeps its flow space; only its paint moves behind content. */
${scope} .m365-verticals:has(>.m365-verticals-banner){position:relative;isolation:isolate;background:transparent!important}
${scope} .m365-verticals>.m365-verticals-banner{position:static!important;background-size:0 0!important;border-radius:0}
${scope} .m365-verticals>.m365-verticals-banner::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:inherit;background-position:center;background-size:cover!important;background-repeat:no-repeat}
${scope} .m365-verticals:has(>.m365-verticals-banner)>:is(.m365-verticals-header,.m365-verticals-nav,.m365-verticals-description){background:var(--m365-surface,#fff)}
`;
