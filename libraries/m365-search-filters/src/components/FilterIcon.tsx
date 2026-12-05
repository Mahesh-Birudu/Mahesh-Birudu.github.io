import * as React from 'react';
export const FilterIcon:React.FC<{name:'filter'|'search'|'close'|'reset'|'check'}>=({name})=>{
 const paths={filter:'M3 4h18l-7 8v7l-4 2v-9Z',search:'m16.5 16.5 4 4M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',close:'m5 5 14 14M19 5 5 19',reset:'M3 4h18l-7 8v7l-4 2v-9M3 3l18 18',check:'m5 12 4 4L19 6'};
 return <svg className="m365-filter-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d={paths[name]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
};
