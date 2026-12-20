import {test} from 'node:test';
import assert from 'node:assert/strict';
import {footerFields,groupFooter,footerUrl,isMetricsPage} from '../src/modules/footer/model';
const fields={title:'Title',order:'Sort_x0020_Order',url:'URL',group:'GroupHeader'};
test('footer discovers actual internal names from display names',()=>{
 assert.deepEqual(footerFields([{Title:'Title',InternalName:'Title'},{Title:'Sort Order',InternalName:fields.order},{Title:'URL',InternalName:'URL'},{Title:'Group Header',InternalName:'GroupHeader'}]),fields);
 assert.throws(()=>footerFields([]),/column missing/);
});
test('footer groups repeated headings at their first sorted position with numeric order and stable ties',()=>{
 const result=groupFooter([{Id:9,Title:'Later',Sort_x0020_Order:10,GroupHeader:' Help ',URL:'/help/later'},{Id:4,Title:'Privacy',Sort_x0020_Order:2,GroupHeader:'Legal',URL:'/privacy'},{Id:3,Title:'First',Sort_x0020_Order:1,GroupHeader:'Help',URL:'/help'},{Id:8,Title:'Tie',Sort_x0020_Order:10,GroupHeader:'Help'},{Id:10,Title:'No order',GroupHeader:'Other'}],fields,'https://example.test');
 assert.deepEqual(result.map(g=>[g.label,g.links.map(l=>l.id)]),[['Help',[3,8,9]],['Legal',[4]],['Other',[10]]]);
 assert.equal(result[0].links[1].url,undefined);
});
test('footer keeps unavailable links as text and rejects script URLs',()=>{
 assert.equal(footerUrl({Url:'/safe'},'https://example.test'),'https://example.test/safe');
 for(const v of ['',null,'javascript:alert(1)','data:text/html,test','https://exa\nmple.test'])assert.equal(footerUrl(v,'https://example.test'),undefined);
 assert.equal(groupFooter([{Id:1,Title:'',GroupHeader:'Help'},{Id:2,Title:'Contact',GroupHeader:'',URL:''}],fields,'https://example.test').length,1);
});
test('footer is limited to modern Metrics pages and does not leak onto lists or other sites',()=>{
 const site='https://devstories.sharepoint.com/sites/metrics';
 assert.equal(isMetricsPage(site,'/sites/metrics/SitePages/Home(1).aspx'),true);
 assert.equal(isMetricsPage(site,'/sites/metrics/'),true);
 assert.equal(isMetricsPage(site,'/sites/metrics/Lists/Footer/AllItems.aspx'),false);
 assert.equal(isMetricsPage('https://devstories.sharepoint.com/sites/other','/sites/other/SitePages/Home.aspx'),false);
});
