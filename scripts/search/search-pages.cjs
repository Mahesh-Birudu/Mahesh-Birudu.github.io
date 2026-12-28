const crypto = require('node:crypto');
const clone = value => JSON.parse(JSON.stringify(value));
const name = row => String(row.tabName || '').trim().toLowerCase();
const pageUrl = (config, page) => config.siteUrl.replace(/\/$/, '') + '/SitePages/' + page;
const properties = control => control.webPartData?.properties;
function decodeAttribute(value) {
  const named = {quot:'"',apos:"'",amp:'&',lt:'<',gt:'>'};
  return value.replace(/&(#x[0-9a-f]+|#\d+|quot|apos|amp|lt|gt);/gi, (_, entity) => entity[0] === '#'
    ? String.fromCodePoint(parseInt(entity.slice(entity[1].toLowerCase() === 'x' ? 2 : 1), entity[1].toLowerCase() === 'x' ? 16 : 10))
    : named[entity.toLowerCase()]);
}
function encodeAttribute(value) { return value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
/** SharePoint persists modern canvases as HTML with separately encoded control/web-part JSON. */
function readCanvas(source) {
  if (source.trimStart().startsWith('[')) return { canvas: JSON.parse(source), format: 'json' };
  const attributes = [...source.matchAll(/\bdata-sp-(controldata|webpartdata)\s*=\s*(["'])(.*?)\2/gs)].map(match => ({
    type: match[1], start: match.index + match[0].indexOf(match[3]), length: match[3].length,
    value: JSON.parse(decodeAttribute(match[3]))
  }));
  const controls = attributes.filter(a => a.type === 'controldata');
  if (!controls.length) throw new Error('No encoded SharePoint canvas controls found.');
  const slots = controls.map((control, index) => {
    const next = controls[index + 1]?.start ?? source.length;
    return { control, part: attributes.find(a => a.type === 'webpartdata' && a.start > control.start && a.start < next) };
  });
  return { format: 'html', slots, canvas: slots.map(slot => ({ ...clone(slot.control.value), ...(slot.part ? {webPartData:clone(slot.part.value)} : {}) })) };
}
function writeCanvas(source, updated) {
  const parsed = readCanvas(source);
  if (parsed.format === 'json') return JSON.stringify(updated);
  if (parsed.canvas.length !== updated.length) throw new Error('This deployment only updates existing controls; canvas count changed.');
  const replacements = [];
  parsed.slots.forEach((slot, index) => {
    const control = clone(updated[index]);
    if (slot.part) {
      if (JSON.stringify(control.webPartData) !== JSON.stringify(slot.part.value)) replacements.push({ ...slot.part, text:encodeAttribute(JSON.stringify(control.webPartData)) });
      delete control.webPartData;
    }
    if (JSON.stringify(control) !== JSON.stringify(slot.control.value)) replacements.push({ ...slot.control, text:encodeAttribute(JSON.stringify(control)) });
  });
  for (const change of replacements.sort((a,b) => b.start - a.start)) source = source.slice(0, change.start) + change.text + source.slice(change.start + change.length);
  return source;
}
function navigation(canvas) {
  const matches = canvas.filter(control => {
    const p = properties(control);
    return p && (Array.isArray(p.verticals) || Array.isArray(p.verticalsConfiguration));
  });
  if (matches.length !== 1) throw new Error('Expected exactly one existing search navigation control; inspect the exported page before applying.');
  return matches[0];
}
function rowsKey(control) { return Array.isArray(properties(control).verticals) ? 'verticals' : 'verticalsConfiguration'; }
function addNavigation(canvas, config, documentPage = false) {
  const control = navigation(canvas), p = properties(control), field = rowsKey(control), rows = p[field];
  if (!rows.some(row => name(row) === 'all people') || !rows.some(row => name(row) === 'news')) {
    throw new Error('The existing navigation must contain All people and News. No replacement navigation will be created.');
  }
  let doc = rows.find(row => name(row) === 'document management');
  if (!doc) {
    doc = { ...clone(rows.find(row => name(row) === 'news')), key: 'document-management', tabName: config.title,
      tabValue: '*', iconName: config.iconName, description: config.description, showLinkIcon: false };
    if (rows.some(row => row.key === doc.key)) throw new Error('The document-management key already belongs to another tab.');
    if ('uniqueId' in doc) doc.uniqueId = crypto.randomUUID();
    rows.push(doc);
  }
  doc.isLink = !documentPage;
  doc.linkUrl = pageUrl(config, config.documentPage);
  doc.openBehavior = 'Self';
  if (documentPage) {
    for (const row of rows.filter(row => row !== doc)) {
      if (name(row) === 'all people') row.linkUrl = pageUrl(config, config.peoplePage);
      else if (name(row) === 'news') row.linkUrl = pageUrl(config, config.newsPage);
      else if (!row.isLink) {
        const url = new URL(pageUrl(config, config.newsPage));
        url.searchParams.set(p.selectionParameter || 'v', row.key); row.linkUrl = url.href;
      }
      row.isLink = true;
    }
    p.defaultVertical = doc.key;
    p.title = config.title; p.description = config.description;
    // These are properties of the existing branded search-navigation component.
    if ('showTitle' in p) p.showTitle = true;
    if ('showDescription' in p) p.showDescription = true;
  }
  return control;
}
function withoutNavigation(canvas) {
  const copy = clone(canvas), nav = navigation(copy);
  copy.splice(copy.indexOf(nav), 1);
  return JSON.stringify(copy);
}
function configureDocument(canvas, config, templateUrl) {
  const results = canvas.filter(control => properties(control)?.dataSourceKey === 'SharePointSearch');
  const filters = canvas.filter(control => Array.isArray(properties(control)?.filtersConfiguration));
  if (results.length !== 1 || filters.length !== 1) throw new Error('Expected one connected SharePoint Search Results and Search Filters pair on the source page.');
  const r = properties(results[0]), f = properties(filters[0]);
  if (!r.useFilters || !r.filtersDataSourceReference || !f.dataResultsDataSourceReferences?.length) throw new Error('Source filters/results connections are missing; configure the existing page first.');
  if (f.selectedLayoutKey !== 'M365SoftFilters') throw new Error('Source page is not configured with the existing M365 custom filters.');
  addNavigation(canvas, config, true);
  const nav = navigation(canvas);
  // Reuse any existing text heading instead of introducing an independently styled heading.
  for (const control of canvas) if (typeof control.innerHTML === 'string') {
    control.innerHTML = control.innerHTML.replace(/(<h[1-6]\b[^>]*>)\s*News\s*(<\/h[1-6]>)/gi, '$1Document Management$2');
  }
  if (!('showTitle' in properties(nav)) && !canvas.some(c => /<h[1-6]\b[^>]*>\s*Document Management\s*<\/h[1-6]>/i.test(c.innerHTML || ''))) {
    throw new Error('No existing heading control was found. Inspect the page heading before applying.');
  }
  r.dataSourceProperties = { ...r.dataSourceProperties, queryTemplate: '{searchTerms} (' + config.contentQuery + ')',
    resultSourceId: config.resultSourceId, refinementFilters: '',
    selectedProperties: [...new Set(['Title','Path','IsDocument',...Object.values(config.dateProperties),...Object.values(config.fields)])],
    sortList: [] };
  r.selectedLayoutKey = 'ResultsCustom'; r.layoutRenderType = 'Handlebars';
  r.inlineTemplateContent = ''; r.externalTemplateUrl = templateUrl;
  r.useVerticals = false; r.selectedVerticalKeys = []; r.queryModifierConfiguration = []; r.queryModifierProperties = {};
  r.useInputQueryText = true; r.useDefaultQueryText = true; r.defaultQueryText = '*';
  // Keep the native query-string DynamicProperty and every filter/paging connection intact.
  const libraries = r.extensibilityLibraryConfiguration || [];
  const libraryId = 'e425e0ca-e11c-45c6-80b2-94c5e6b035ae';
  const existing = libraries.find(item => item.id === libraryId);
  if (existing) existing.enabled = true;
  else libraries.push({ uniqueId: crypto.randomUUID(), name: 'M365 profile and document details', id: libraryId, enabled: true, sortIdx: libraries.length + 1 });
  r.extensibilityLibraryConfiguration = libraries;
  const prototype = f.filtersConfiguration[0];
  if (!prototype) throw new Error('The source has no existing refiner configuration to reuse.');
  f.filtersConfiguration = config.refiners.map((refiner, index) => ({ ...clone(prototype), uniqueId: crypto.randomUUID(),
    displayValue: refiner.label, filterName: refiner.property, selectedTemplate: 'M365SoftOptions', filterType: 'Refiner',
    isMulti: true, operator: 'or', showCount: true, sortIdx: index + 1 }));
  f.filterOperator = 'and'; f.useVerticals = false; f.selectedVerticalKeys = [];
  return canvas;
}
function createPlan(input, config) {
  input = clone(input);
  for (const snapshot of Object.values(input)) if (!snapshot.canvas) snapshot.canvas = readCanvas(snapshot.canvasJson).canvas;
  for (const prop of [...Object.values(config.dateProperties), ...Object.values(config.fields), ...config.refiners.map(r => r.property)]) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(prop)) throw new Error('Invalid managed-property name: ' + prop);
  }
  if (!config.contentQuery?.trim()) throw new Error('A document content query is required.');
  const templateUrl = config.siteUrl.replace(/\/$/, '') + '/SiteAssets/DocumentManagement-results.html';
  const pages = [];
  for (const [key, page] of [['people',config.peoplePage],['news',config.newsPage]]) {
    const original = input[key], canvas = clone(original.canvas);
    addNavigation(canvas, config);
    if (withoutNavigation(canvas) !== withoutNavigation(original.canvas)) throw new Error('An existing non-navigation control changed.');
    pages.push({ page, itemId: original.itemId, title: original.title, canvas, canvasContent:writeCanvas(original.canvasJson || JSON.stringify(original.canvas),canvas), original });
  }
  const source = input.document || input.news;
  const document = { page: config.documentPage, title: config.title, canvas: configureDocument(clone(source.canvas), config, templateUrl) };
  document.canvasContent = writeCanvas(source.canvasJson || JSON.stringify(source.canvas), document.canvas);
  return { pages, document, templateUrl, sourcePage: config.newsPage, existingDocument: Boolean(input.document) };
}
module.exports = { createPlan, navigation, withoutNavigation, readCanvas, writeCanvas };
if (require.main === module) {
  const fs = require('node:fs');
  const [inputPath, configPath, outputPath] = process.argv.slice(2);
  const plan = createPlan(JSON.parse(fs.readFileSync(inputPath,'utf8')), JSON.parse(fs.readFileSync(configPath,'utf8')));
  fs.writeFileSync(outputPath, JSON.stringify(plan,null,2));
}
