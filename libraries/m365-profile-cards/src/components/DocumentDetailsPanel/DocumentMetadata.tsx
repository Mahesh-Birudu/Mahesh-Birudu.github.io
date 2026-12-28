import * as React from 'react';
import { DocumentDetails, documentDate, documentDisplayDate, documentLabels } from '../../models/DocumentDetails';
import { DocumentMetadataField } from './DocumentDetailsPanel.types';

export const DocumentMetadata: React.FC<{ document: DocumentDetails; fields: DocumentMetadataField[] }> = ({ document: item, fields }) =>
  <dl className="m365-document-metadata">{fields.map(field => {
    const resultDate = field.format === 'resultDate' ? documentDisplayDate(item) : undefined;
    const raw = Object.prototype.hasOwnProperty.call(item, field.property)
      ? (item as unknown as Record<string, unknown>)[field.property] : item.properties?.[field.property];
    const text = typeof raw === 'string' || typeof raw === 'number' ? String(raw) : Array.isArray(raw) ? raw.filter(x => typeof x === 'string').join(';#') : '';
    const value = field.format === 'resultDate' ? resultDate?.value : field.format === 'date' ? documentDate(text) : documentLabels(text);
    if (!value) return null;
    if (field.format === 'date' && field.label === documentDisplayDate(item)?.label && value === documentDisplayDate(item)?.value) return null;
    return <div key={field.key}><dt>{resultDate?.label || field.label}:</dt><dd>{field.property === 'fileType' ? value.toUpperCase() : value}</dd></div>;
  })}</dl>;
