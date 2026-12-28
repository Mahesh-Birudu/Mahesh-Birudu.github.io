/** Public React entry point for other SPFx consumers; PnP uses m365-document-details. */
export { DocumentDetails, DocumentDetailsPanel } from './components/DocumentDetails';
export type { DocumentDetailsProps, DocumentDetailsPanelProps } from './components/DocumentDetails';
export type { DocumentDetails as DocumentDetailsModel } from './models/DocumentDetails';
export { DocumentPreviewService, PreviewAccessError, graphPreviewFrame } from './services/DocumentPreviewService';
export type { PreviewProvider, DocumentIdentity, DocumentPreview, PreviewFrame, PreviewRequest, GraphPreviewClient } from './services/DocumentPreviewService';
export type { DocumentMetadataField, DocumentActionOptions, DocumentFavourites } from './components/DocumentDetailsPanel';
export { defaultDocumentMetadata } from './components/DocumentDetailsPanel';

export {BrandedDetailsPanel} from './brandedDetails';
export type {BrandedDetailsPanelProps} from './brandedDetails';
