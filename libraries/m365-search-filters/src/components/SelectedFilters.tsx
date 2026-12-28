import {filterLabel} from './filterLabel';
import * as React from 'react';
import { FilterGroup,FilterCallbacks } from './types';
export const SelectedFilters:React.FC<{filters:FilterGroup[];onChange:FilterCallbacks['onChange']}> = ({filters,onChange}) => <div className="m365-filters-chips" role="group" aria-label="Selected filter values">
  {filters.flatMap(f=>f.values.filter(v=>v.selected).map(v=><button type="button" key={f.filterName+':'+v.value} className="m365-filters-chip" aria-label={'Remove '+f.displayName+': '+filterLabel(f,v)} onClick={()=>onChange(f,v,false)}>{filterLabel(f,v)}<span aria-hidden="true">Ã—</span></button>))}
</div>;
