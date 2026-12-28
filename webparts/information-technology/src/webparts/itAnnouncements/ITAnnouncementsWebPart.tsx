import * as React from 'react';import * as ReactDOM from 'react-dom';import {BaseClientSideWebPart} from '@microsoft/sp-webpart-base';import {IPropertyPaneConfiguration,PropertyPaneTextField} from '@microsoft/sp-property-pane';import {initializeIcons} from '@fluentui/react';import {DataClient} from '../informationTechnology/services/DataClient';import {AnnouncementSettings,ITAnnouncements} from './ITAnnouncements';
export default class ITAnnouncementsWebPart extends BaseClientSideWebPart<AnnouncementSettings>{
 private data!:DataClient;
 protected async onInit():Promise<void>{await super.onInit();initializeIcons();this.data=new DataClient(this.context);}
 public render():void{ReactDOM.render(<ITAnnouncements settings={Object.assign({title:'IT Announcements',siteUrl:'',listName:'IT Announcements'},this.properties)} data={this.data}/>,this.domElement);}
 protected onDispose():void{ReactDOM.unmountComponentAtNode(this.domElement);}
 protected getPropertyPaneConfiguration():IPropertyPaneConfiguration{return{pages:[{header:{description:'Latest five IT announcements'},groups:[{groupName:'Content',groupFields:[PropertyPaneTextField('title',{label:'Title'}),PropertyPaneTextField('siteUrl',{label:'Source site URL (blank = current site)'}),PropertyPaneTextField('listName',{label:'List name'})]}]}]};}
}
