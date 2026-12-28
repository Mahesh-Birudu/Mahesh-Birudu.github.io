import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { BaseWebComponent } from '@pnp/modern-search-extensibility';
import { DocumentDetails } from '../components/DocumentDetails';
import { documentKind, documentLabels } from '../models/DocumentDetails';
import { documentResult, jsonValue } from './documentResult';
import { DocumentDetailsPanelProps, DocumentMetadataField } from '../components/DocumentDetailsPanel';
import type { ServiceScope } from '@microsoft/sp-core-library';
import type { PreviewProvider } from '../services/DocumentPreviewService';

/** Reusable title/slide-out, optionally rendering the full single-column result row. */
export class DocumentDetailsWebComponent extends BaseWebComponent {
  private generation=0;
  public static get observedAttributes(): string[] { return [
    'data-document', 'data-field-mappings', 'data-metadata-fields', 'data-options',
    'data-title', 'data-url', 'data-description', 'data-is-document', 'data-published-date', 'data-created-date', 'data-modified-date', 'data-category',
    'data-department', 'data-owner', 'data-status', 'data-confidentiality', 'data-keywords', 'data-review-date', 'data-show-summary'
  ]; }
  public connectedCallback(): void { this.mount(); }
  public attributeChangedCallback(): void { if (this.isConnected) this.mount(); }
  private mount(): void {
    const generation=++this.generation;
    const scope=this._serviceScope as ServiceScope | undefined;
    if(scope){scope.whenFinished(()=>{
      void import(/* webpackChunkName: "devstories-sp-preview" */ '../services/SpfxDocumentPreviewService').then(module=>{
        if(this.isConnected && generation===this.generation)this.renderDocument(module.spfxDocumentPreviewService(scope));
      }).catch(()=>{if(this.isConnected && generation===this.generation)this.renderDocument();});
    });}
    else this.renderDocument();
  }
  private renderDocument(previewService?:PreviewProvider):void {
    const text = (name: string): string => this.getAttribute('data-' + name) || '';
    if (this.hasAttribute('data-document')) {
      const parsed = jsonValue(text('options'));
      const input = parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : {};
      const options: Partial<DocumentDetailsPanelProps> = {previewService};
      if (typeof input.headerTitle === 'string') options.headerTitle = input.headerTitle;
      if (typeof input.panelWidth === 'number' && Number.isFinite(input.panelWidth)) options.panelWidth = input.panelWidth;
      if (typeof input.enablePreview === 'boolean') options.enablePreview = input.enablePreview;
      if (input.actions && typeof input.actions === 'object') {
        const actions = input.actions as Record<string, unknown>;
        options.actions = {};
        for (const key of ['view','open','download','copyLink'] as const) if (typeof actions[key] === 'boolean') options.actions[key] = actions[key] as boolean;
      }
      const metadata = jsonValue(text('metadata-fields'));
      if (Array.isArray(metadata)) options.metadataFields = metadata.filter(field =>
        field && typeof field.key === 'string' && typeof field.property === 'string' && typeof field.label === 'string' &&
        (!field.format || ['text','date','resultDate','link'].includes(field.format))).slice(0,50) as DocumentMetadataField[];
      ReactDOM.render(React.createElement(DocumentDetails, {
        document: documentResult(jsonValue(text('document')), jsonValue(text('field-mappings'))),
        showSummary: text('show-summary') === 'true', panelOptions: options
      }), this);
      return;
    }
    ReactDOM.render(React.createElement(DocumentDetails, {
      showSummary: text('show-summary') === 'true',
      panelOptions:{previewService},
      document: {
        title: text('title'), url: text('url'), description: text('description'),
        kind: documentKind(this.getAttribute('data-is-document'), text('url')),
        publishedDate: text('published-date'), createdDate: text('created-date'), modifiedDate: text('modified-date'), category: documentLabels(text('category')),
        department: documentLabels(text('department')), owner: documentLabels(text('owner')),
        status: documentLabels(text('status')), confidentiality: documentLabels(text('confidentiality')),
        keywords: documentLabels(text('keywords')), reviewDate: text('review-date')
      }
    }), this);
  }
  public disconnectedCallback(): void { this.generation++; ReactDOM.unmountComponentAtNode(this); }
}
