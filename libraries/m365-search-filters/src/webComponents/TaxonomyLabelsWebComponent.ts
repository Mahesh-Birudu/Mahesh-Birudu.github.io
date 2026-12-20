import {BaseWebComponent} from '@pnp/modern-search-extensibility';
import {rememberTaxonomyLabels,taxonomyLabelsChanged} from '../components/taxonomyLabels';
/** An inert bridge from indexed result metadata to filter display labels. */
export class TaxonomyLabelsWebComponent extends BaseWebComponent{
 public static get observedAttributes():string[]{return ['data-values'];}
 public connectedCallback():void{this.updateLabels();}
 public attributeChangedCallback():void{if(this.isConnected)this.updateLabels();}
 private updateLabels():void{
  if(rememberTaxonomyLabels(this.getAttribute('data-values')||''))
   this.ownerDocument.dispatchEvent(new CustomEvent(taxonomyLabelsChanged));
 }
}
