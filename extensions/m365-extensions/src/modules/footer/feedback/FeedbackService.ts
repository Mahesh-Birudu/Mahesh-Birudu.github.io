import { SPHttpClient } from '@microsoft/sp-http';
import { FeedbackTerm, FeedbackValues } from './Feedback.props';
interface Field { Title: string; InternalName: string; TypeAsString: string; TermSetId?: string; }
interface Term { id: string; labels: { name: string; isDefault: boolean; languageTag: string }[]; }
export class FeedbackService {
    private root: string;
    constructor(private client: SPHttpClient, private site: string) { this.root = site.replace(/\/$/, '') + "/_api/web/lists/getByTitle('Feedback Form')"; }
    private async get<T>(url: string): Promise<T> { const r = await this.client.get(url, SPHttpClient.configurations.v1); if (!r.ok) throw new Error(`Feedback request failed (${r.status}).`); return r.json(); }
    private async fields(): Promise<Field[]> { return (await this.get<{ value: Field[] }>(this.root + '/fields?$select=Title,InternalName,TypeAsString')).value; }
    private field(fields: Field[], title: string): Field { const f = fields.find(x => x.Title === title); if (!f) throw new Error('Missing feedback column: ' + title); return f; }
    private async terms(field: Field): Promise<FeedbackTerm[]> {
        const info = await this.get<{ TermSetId: string; AnchorId?: string }>(this.root + `/fields/getByInternalNameOrTitle('${field.InternalName}')`);
        if (!info.TermSetId) throw new Error('No term set configured for ' + field.Title);
        if (field.TypeAsString !== 'TaxonomyFieldTypeMulti') throw new Error('Enable multiple values for ' + field.Title);
        const base = this.site.replace(/\/$/, '') + `/_api/v2.1/termStore/sets/${info.TermSetId}`;
        const anchor = info.AnchorId?.replace(/[{}]/g, '');
        const readChildren = async (parent?: string): Promise<FeedbackTerm[]> => {
            let next: string | undefined = base + (parent ? `/terms/${parent}/children` : '/children') + '?$top=100';
            const result: FeedbackTerm[] = [];
            while (next) {
                const page: { value: Term[]; '@odata.nextLink'?: string; 'odata.nextLink'?: string } = await this.get(next);
                for (const term of page.value) { const label = term.labels.find(x => x.isDefault && x.languageTag.toLowerCase() === navigator.language.toLowerCase()) || term.labels.find(x => x.isDefault) || term.labels[0]; if (label) result.push({ id: term.id, label: label.name }); }
                const link = page['@odata.nextLink'] || page['odata.nextLink'];
                if (link && new URL(link, this.site).origin !== new URL(this.site).origin) throw new Error('Invalid term continuation');
                next = link ? new URL(link, this.site).href : undefined;
            }
            return result;
        };
        const expected = field.Title === 'Feedback Positives' ? 'positives' : 'negatives';
        const anchored = anchor && anchor !== '00000000-0000-0000-0000-000000000000' ? anchor : undefined;
        const terms = await readChildren(anchored);
        const parent = terms.find(t => t.label.trim().toLowerCase() === expected);
        if (parent) return readChildren(parent.id);
        if (terms.some(t => ['positives', 'negatives'].includes(t.label.trim().toLowerCase()))) throw new Error('Missing ' + expected + ' parent term for ' + field.Title);
        return terms;
    }

    async load(): Promise<{ positives: FeedbackTerm[]; negatives: FeedbackTerm[] }> { const fields = await this.fields(); const [positives, negatives] = await Promise.all([this.terms(this.field(fields, 'Feedback Positives')), this.terms(this.field(fields, 'Feedback Negatives'))]); return { positives, negatives }; }
    async submit(values: FeedbackValues): Promise<void> {

        const fields = await this.fields();

        const field = (title: string): Field =>
            this.field(fields, title);

        const taxonomy = (terms: FeedbackTerm[]): string =>
            terms.map(term => `${term.label}|${term.id};`).join('');

        const url = field('Feedback PageUrl');

        const formValues = [
            {
                FieldName: field('Title').InternalName,
                FieldValue: 'Intranet feedback'
            },
            {
                FieldName: field('Feedback Rating').InternalName,
                FieldValue: String(values.rating)
            },
            {
                FieldName: field('Feedback Positives').InternalName,
                FieldValue: taxonomy(values.positives)
            },
            {
                FieldName: field('Feedback Negatives').InternalName,
                FieldValue: taxonomy(values.negatives)
            },
            {
                FieldName: field('Feedback Comments').InternalName,
                FieldValue: values.comments
            },
            {
                FieldName: url.InternalName,
                FieldValue: url.TypeAsString === 'URL'
                    ? `${values.pageUrl}, Feedback page`
                    : values.pageUrl
            }
        ];

        const folder = await this.get<{
            ServerRelativeUrl: string;
        }>(
            this.root + '/RootFolder?$select=ServerRelativeUrl'
        );

        const payload = {
            listItemCreateInfo: {
                FolderPath: {
                    DecodedUrl: folder.ServerRelativeUrl
                },
                UnderlyingObjectType: 0
            },
            formValues,
            bNewDocumentUpdate: false
        };

        console.log('[Feedback] List folder:', folder.ServerRelativeUrl);
        console.log('[Feedback] Submission payload:', payload);

        const r = await this.client.post(
            this.root + '/AddValidateUpdateItemUsingPath',
            SPHttpClient.configurations.v1,
            {
                headers: {
                    'Content-Type': 'application/json;odata=nometadata',
                    'Accept': 'application/json;odata=nometadata'
                },
                body: JSON.stringify(payload)
            }
        );

        if (!r.ok) {
            const responseText = await r.text();

            console.error('[Feedback] Submission failed', {
                status: r.status,
                response: responseText
            });

            throw new Error(
                `Feedback submission failed (${r.status}): ${responseText}`
            );
        }

        const data: {
            value?: {
                FieldName: string;
                HasException: boolean;
                ErrorMessage: string;
            }[];
        } = await r.json();

        if (!Array.isArray(data.value)) {
            throw new Error(
                'Unexpected submission response. Check the list before retrying.'
            );
        }

        const errors = data.value.filter(item => item.HasException);

        if (errors.length) {
            console.error('[Feedback] Field validation errors:', errors);

            throw new Error(
                errors.map(item =>
                    `${item.FieldName}: ${item.ErrorMessage}`
                ).join('; ')
            );
        }

        console.log('[Feedback] Submission successful');
    }
}
