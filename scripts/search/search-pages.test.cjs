const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createPlan, readCanvas, writeCanvas } = require('./search-pages.cjs');
const config = require('./document-management.config.json');
const copy = value => JSON.parse(JSON.stringify(value));
function fixture() {
  const canvas = [
    { controlType: 3, position: { zoneIndex: 1, sectionIndex: 1 }, webPartData: { id: 'de5f6892-399e-4eb3-a824-799915c6cc49', instanceId: 'navigation', properties: {
      title: 'News', description: 'Existing description', showTitle: true, showDescription: true, defaultVertical: 'news',
      verticals: [{ key: 'people', tabName: 'All people', iconName: 'People', isLink: true, linkUrl: '/sites/metrics/SitePages/ModernPnp.aspx' }, { key: 'news', tabName: 'News', iconName: 'News', isLink: false, tabValue: '*' }]
    } } },
    { controlType: 3, position: { zoneIndex: 2, sectionIndex: 1 }, webPartData: { instanceId: 'filters', properties: {
      selectedLayoutKey: 'M365SoftFilters', filtersConfiguration: [{ filterName: 'RefinableString54', displayValue: 'Channel', maxBuckets: 50 }],
      dataResultsDataSourceReferences: ['WebPart.results:pnPSearchResultsWebPart'], extensibilityLibraryConfiguration: [{ id: 'filter-library', enabled: true }]
    } } },
    { controlType: 3, position: { zoneIndex: 2, sectionIndex: 2 }, webPartData: { instanceId: 'results', dynamicDataPaths: { queryText: 'PageContext:UrlData:queryParameters.k' }, properties: {
      dataSourceKey: 'SharePointSearch', dataSourceProperties: { queryTemplate: '{searchTerms} PromotedState:2', selectedProperties: ['Title'], trimDuplicates: false },
      useFilters: true, filtersDataSourceReference: 'WebPart.filters:pnpSearchFiltersWebPart',
      queryText: { __type: 'DynamicProperty', reference: { _reference: 'PageContext:UrlData:queryParameters.k' } },
      paging: { showPaging: true, itemsCountPerPage: 5, pagingRange: 4 }
    } } },
    { controlType: 3, webPartData: { instanceId: 'layout', properties: { showFilters: true, gap: 20, mobileBreakpoint: 760 } } }
  ];
  return { people: { itemId: 1, title: 'All people', canvas: copy(canvas) }, news: { itemId: 2, title: 'News', canvas: copy(canvas) } };
}
test('existing pages only gain Document Management navigation, retaining all other controls and existing tabs', () => {
  const input = fixture(), before = JSON.stringify(input), plan = createPlan(input, config);
  assert.equal(JSON.stringify(input), before);
  for (const [index, key] of ['people', 'news'].entries()) {
    assert.deepEqual(plan.pages[index].canvas.slice(1), input[key].canvas.slice(1));
    assert.deepEqual(plan.pages[index].canvas[0].webPartData.properties.verticals.slice(0, 2), input[key].canvas[0].webPartData.properties.verticals);
    assert.equal(plan.pages[index].canvas[0].webPartData.properties.verticals[2].linkUrl, config.siteUrl + '/SitePages/DocumentManagement.aspx');
  }
});
test('document page retains layout, native k query, bidirectional filter connections and pagination', () => {
  const input = fixture(), plan = createPlan(input, config), canvas = plan.document.canvas;
  assert.deepEqual(canvas[3], input.news.canvas[3]);
  assert.deepEqual(canvas[2].position, input.news.canvas[2].position);
  const props = canvas[2].webPartData.properties, original = input.news.canvas[2].webPartData.properties;
  for (const key of ['queryText', 'filtersDataSourceReference', 'paging']) assert.deepEqual(props[key], original[key]);
  assert.deepEqual(canvas[2].webPartData.dynamicDataPaths, input.news.canvas[2].webPartData.dynamicDataPaths);
  assert.match(props.dataSourceProperties.queryTemplate, /ContentType:IntranetDocuments/);
  assert.doesNotMatch(props.dataSourceProperties.queryTemplate, /PromotedState/);
  assert.equal(canvas[1].webPartData.properties.selectedLayoutKey, 'M365SoftFilters');
  assert.equal(canvas[1].webPartData.properties.filtersConfiguration[0].filterName, 'IntranetCategory');
  const nav = canvas[0].webPartData.properties;
  assert.equal(nav.defaultVertical, 'document-management');
  assert.equal(nav.verticals.find(r => r.tabName === 'News').isLink, true);
  assert.equal(nav.verticals.find(r => r.tabName === 'Document Management').isLink, false);
});
test('reapplying a plan does not duplicate the navigation tab', () => {
  const input = fixture(), first = createPlan(input, config);
  input.people.canvas = first.pages[0].canvas; input.news.canvas = first.pages[1].canvas;
  const second = createPlan(input, config);
  assert.equal(second.pages[0].canvas[0].webPartData.properties.verticals.length, 3);
});
test('unknown page layouts and missing filter connections fail before page mutations', () => {
  const noNav = fixture(); noNav.news.canvas.shift(); assert.throws(() => createPlan(noNav, config), /navigation/);
  const disconnected = fixture(); disconnected.news.canvas[2].webPartData.properties.useFilters = false;
  assert.throws(() => createPlan(disconnected, config), /connections/);
});
test('live SharePoint HTML canvases preserve all layout markup and unrelated encoded controls', () => {
  const input = fixture();
  const encode = value => JSON.stringify(value).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/:/g,'&#58;').replace(/\{/g,'&#123;').replace(/\}/g,'&#125;');
  const asHtml = canvas => '<div data-original-layout="retained">' + canvas.map(control => {
    const meta = copy(control); delete meta.webPartData;
    return '<div data-sp-canvascontrol="" data-sp-controldata="' + encode(meta) + '"><div data-sp-webpart="" data-sp-webpartdata="' + encode(control.webPartData) + '"></div></div>';
  }).join('') + '</div>';
  for (const key of ['people','news']) {
    input[key].canvasJson = asHtml(input[key].canvas); delete input[key].canvas;
    const parsed = readCanvas(input[key].canvasJson);
    assert.equal(writeCanvas(input[key].canvasJson, parsed.canvas), input[key].canvasJson);
  }
  const plan = createPlan(input,config);
  for (const [index,key] of ['people','news'].entries()) {
    const before = input[key].canvasJson, after = plan.pages[index].canvasContent;
    assert.equal(before.slice(before.indexOf('</div></div>')), after.slice(after.indexOf('</div></div>')));
    assert.deepEqual(readCanvas(after).canvas, plan.pages[index].canvas);
  }
  assert.deepEqual(readCanvas(plan.document.canvasContent).canvas,plan.document.canvas);
});
