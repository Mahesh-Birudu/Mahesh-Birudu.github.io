import {taxonomyLabel} from './taxonomyLabels';
import {FilterGroup,FilterValue} from './types';
/** Format labels only. Keep PnP's opaque range tokens unchanged for filtering. */
export function filterLabel(filter:FilterGroup,value:FilterValue):string{
 if(!/date|created|modified|published/i.test(filter.filterName)&&filter.selectedTemplate!=='DateRangeFilterTemplate')return taxonomyLabel(value.value)||taxonomyLabel(value.name)||value.name;
 return value.name.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g,iso=>{const date=new Date(iso);return Number.isNaN(date.getTime())?iso:new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(date);});
}
