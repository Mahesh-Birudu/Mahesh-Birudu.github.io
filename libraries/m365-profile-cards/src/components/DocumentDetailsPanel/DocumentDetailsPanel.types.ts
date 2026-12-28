import { DocumentDetails } from '../../models/DocumentDetails';
import type { PreviewProvider } from '../../services/DocumentPreviewService';

export interface DocumentMetadataField {
  key: string;
  label: string;
  /** A normalized document key or a property in document.properties. */
  property: string;
  format?: 'text' | 'date' | 'resultDate' | 'link';
}
export interface DocumentActionOptions { view?: boolean; open?: boolean; download?: boolean; copyLink?: boolean; }
/** Optional controlled adapter. No favourite state is invented or persisted by the panel. */
export interface DocumentFavourites {
  isFavourite: boolean;
  onToggle: (document: DocumentDetails) => void | Promise<void>;
}
export interface DocumentDetailsPanelProps {
  previewService?: PreviewProvider;
  document: DocumentDetails;
  isOpen?: boolean;
  onDismiss?: () => void;
  /** Compatibility only: the selected document title takes precedence. */
  headerTitle?: string;
  metadataFields?: DocumentMetadataField[];
  panelWidth?: number;
  enablePreview?: boolean;
  actions?: DocumentActionOptions;
  favourites?: DocumentFavourites;
  previewTimeoutMs?: number;
  returnFocus?: HTMLElement;
  /** Compatibility with the existing 1.5.3 React API. */
  onClose?: () => void;
  url?: string;
}
export const defaultDocumentMetadata: DocumentMetadataField[] = [
  { key: 'kind', label: 'Type', property: 'kind' },
  { key: 'date', label: 'Date', property: 'createdDate', format: 'resultDate' },
  { key: 'category', label: 'Document Category', property: 'category' },
  { key: 'department', label: 'Department', property: 'department' },
  { key: 'owner', label: 'Document Owner', property: 'owner' },
  { key: 'status', label: 'Document Status', property: 'status' },
  { key: 'confidentiality', label: 'Confidentiality Level', property: 'confidentiality' },
  { key: 'keywords', label: 'Document Keywords', property: 'keywords' },
  { key: 'review', label: 'Review Date', property: 'reviewDate', format: 'date' },
  { key: 'contentType', label: 'Content Type', property: 'contentType' },
  { key: 'created', label: 'Created', property: 'createdDate', format: 'date' },
  { key: 'published', label: 'Published', property: 'publishedDate', format: 'date' },
  { key: 'modified', label: 'Modified', property: 'modifiedDate', format: 'date' },
  { key: 'fileType', label: 'File Type', property: 'fileType' },
  { key: 'site', label: 'Site', property: 'siteTitle' },
  { key: 'path', label: 'Path', property: 'url', format: 'link' }
];
