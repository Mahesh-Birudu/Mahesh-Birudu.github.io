import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { DisplayMode } from '@microsoft/sp-core-library';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { IPropertyPaneConfiguration, PropertyPaneTextField, PropertyPaneDropdown, IPropertyPaneDropdownOption, PropertyPaneSlider, PropertyPaneToggle, PropertyPaneButton, PropertyPaneButtonType } from '@microsoft/sp-property-pane';
import { initializeIcons } from '@fluentui/react';
import { PromotedCards, Settings } from './PromotedCards';
import { PromotedCardsService } from './service';
import { CardItem } from './model';
export default class PromotedCardsWebPart extends BaseClientSideWebPart<Settings> {
    private service!: PromotedCardsService;
    private options: IPropertyPaneDropdownOption[] = [];
    private listError = ''; private request = 0;
    private revision = 0;
    private loaderKey = ''; private loader!: () => Promise<CardItem[]>;
    protected async onInit(): Promise<void> { await super.onInit(); initializeIcons(); this.service = new PromotedCardsService(this.context.spHttpClient, `${new URL(this.context.pageContext.web.absoluteUrl).origin}|${this.context.pageContext.user.loginName}`); }
    private site(): string { const u = new URL(this.properties.siteUrl || this.context.pageContext.web.absoluteUrl); if (u.origin !== new URL(this.context.pageContext.web.absoluteUrl).origin) throw new Error('Use a source site in this SharePoint tenant.'); return u.href.replace(/\/$/, ''); }
    protected onPropertyPaneConfigurationStart(): void { void this.loadLists(); }
    private async loadLists(): Promise<void> { const request = ++this.request; try { const items = await this.service.lists(this.site()); if (request === this.request) { this.options = items; this.listError = ''; } } catch (e) { if (request === this.request) { this.options = []; this.listError = e instanceof Error ? e.message : 'Unable to load lists.'; } } if (request === this.request) this.context.propertyPane.refresh(); }
    protected onPropertyPaneFieldChanged(path: string, oldValue: unknown, newValue: unknown): void { super.onPropertyPaneFieldChanged(path, oldValue, newValue); if (path === 'siteUrl') { this.properties.listId = ''; this.options = []; void this.loadLists(); } this.render(); }
    public render(): void {
        const key = JSON.stringify([this.properties.siteUrl, this.properties.listId, this.properties.maxItems, this.revision]);
        if (key !== this.loaderKey || !this.loader) { this.loaderKey = key; this.loader = async () => { if (!this.properties.listId) return []; return this.service.load(this.site(), this.properties.listId, Math.max(1, Math.min(6, this.properties.maxItems || 1))); }; }
        ReactDOM.render(<PromotedCards settings={this.properties} load={this.loader} editMode={this.displayMode === DisplayMode.Edit} />, this.domElement);
    }
    protected onDispose(): void { ReactDOM.unmountComponentAtNode(this.domElement); }
    protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration { return { pages: [{ header: { description: 'Promoted Cards' }, groups: [{ groupName: 'Content source', groupFields: [PropertyPaneTextField('siteUrl', { label: 'Source site URL' }), PropertyPaneDropdown('listId', { label: 'Source list', options: this.options.length ? this.options : [{ key: this.properties.listId || '', text: this.properties.listId || 'Choose a source site' }] }), PropertyPaneButton('refresh', { text: 'Refresh source lists and cards', buttonType: PropertyPaneButtonType.Normal, onClick: () => { this.service.refresh(); this.revision++; void this.loadLists(); this.render(); } }), PropertyPaneTextField('sourceStatus', { label: 'Source status', value: this.listError || 'Readers need access to the source list.', disabled: true }), PropertyPaneSlider('maxItems', { label: 'Number of promoted cards', min: 1, max: 6, value: this.properties.maxItems || 1 })] }, { groupName: 'Headings and links', groupFields: [PropertyPaneTextField('webpartTitle', { label: 'Web part title' }), PropertyPaneTextField('webpartSubtitle', { label: 'Web part subtitle' }), PropertyPaneTextField('buttonLabel', { label: 'Card button label' }), PropertyPaneTextField('ctaLabel', { label: 'View more label' }), PropertyPaneTextField('ctaLink', { label: 'View more URL' }), PropertyPaneToggle('openInNewTab', { label: 'Open links in a new tab' })] }] }] }; }
}
