import {HomepageOptions} from '@mahesh/m365-search-brand/homepage';
import {HomePageAlignment} from './HomePageAlignment';
import * as React from 'react';
import * as ReactDom from 'react-dom';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { DisplayMode } from '@microsoft/sp-core-library';
import { IPropertyPaneConfiguration, PropertyPaneButton, PropertyPaneButtonType, PropertyPaneTextField, PropertyPaneToggle, PropertyPaneSlider } from '@microsoft/sp-property-pane';
import { brandStyle, SearchTheme } from '@mahesh/m365-search-brand';
import { ConfigurationEditor } from './ConfigurationEditor';
import { PageLayoutView } from './PageLayoutView';
import { discoverWebParts } from './PageAdapter';
import { emptyOptions, LayoutOptions } from './model';
import './pageLayout.css';

interface IProperties { enabled:boolean; groupName:string; layoutOptions?:LayoutOptions; homepageLayout?:HomepageOptions; }
export default class ColumnSplitterWebPart extends BaseClientSideWebPart<IProperties> {
  private theme:SearchTheme|undefined;
  private hasRendered=false;
  private editorOpen=false;
  private homeAlignment:HomePageAlignment|undefined;
  private get options():LayoutOptions{return {...emptyOptions(),...this.properties.layoutOptions};}
  protected onThemeChanged(theme:SearchTheme|undefined):void {this.theme=theme;if(this.hasRendered)this.render();}
  public render():void {
    this.hasRendered=true;
    // Restore moved native nodes before SharePoint/React replaces our own rendering tree.
    this.homeAlignment?.dispose();this.homeAlignment=undefined;
    ReactDom.unmountComponentAtNode(this.domElement);
    const options=this.options;
    const editing=this.displayMode===DisplayMode.Edit;
    this.domElement.closest('[data-automation-id="CanvasControl"]')?.classList.toggle('m365-layout-controller-host',!editing);
    const refresh=():ReturnType<typeof discoverWebParts>=>discoverWebParts(this.domElement.ownerDocument,this.domElement,options.webPartClass);
    const children:React.ReactNode[]=[];
    if(editing){
      children.push(React.createElement('div',{className:'m365-layout-edit-summary',key:'summary'},
        React.createElement('h2',null,this.properties.groupName||'Page column controller'),
        React.createElement('p',null,`${options.rows.length} web-part assignments. Original web-part positions are retained while editing.`),
        React.createElement('button',{type:'button',onClick:()=>{this.editorOpen=true;this.render();}},'Manage columns'),
        React.createElement('p',{className:'m365-layout-notice'},'Configure containers and percentages, then save/publish the page to apply the layout. This compatibility adapter depends on SharePoint page markup.')));
      if(this.editorOpen)children.push(React.createElement(ConfigurationEditor,{key:'editor',options,choices:refresh(),onRefresh:refresh,
        onCancel:()=>{this.editorOpen=false;this.render();},
        onSave:(value:LayoutOptions)=>{this.properties.layoutOptions=value;this.editorOpen=false;this.context.propertyPane.refresh();this.render();}}));
    }else if(this.properties.enabled!==false&&options.rows.length){
      children.push(React.createElement(PageLayoutView,{key:'runtime',options,controller:this.domElement}));
    }
    ReactDom.render(React.createElement('div',{className:'m365-page-controller',style:brandStyle(this.theme) as React.CSSProperties},children),this.domElement);
    if(!editing&&this.properties.enabled!==false){this.homeAlignment=new HomePageAlignment(this.domElement,this.properties.homepageLayout);this.homeAlignment.start();}
  }
  protected onDisplayModeChanged(_oldDisplayMode:DisplayMode):void {this.render();}
  protected onDispose():void {this.homeAlignment?.dispose();this.domElement.closest('[data-automation-id="CanvasControl"]')?.classList.remove('m365-layout-controller-host');ReactDom.unmountComponentAtNode(this.domElement);}
  protected getPropertyPaneConfiguration():IPropertyPaneConfiguration {return {pages:[{header:{description:'Arrange selected existing page web parts into your named containers. Configure all widths and orders yourself.'},groups:[{groupName:'Page layout',groupFields:[
    PropertyPaneToggle('enabled',{label:'Enable configured layout',onText:'On',offText:'Off'}),
    PropertyPaneTextField('groupName',{label:'Controller label'}),
    PropertyPaneSlider('homepageLayout.maxWidth',{label:'Homepage maximum content width (Home(1).aspx only)',min:960,max:2400,step:40,value:this.properties.homepageLayout?.maxWidth??1600}),
    PropertyPaneSlider('homepageLayout.pagePadding',{label:'Homepage horizontal padding',min:16,max:96,step:4,value:this.properties.homepageLayout?.pagePadding??32}),
    PropertyPaneSlider('homepageLayout.sectionSpacing',{label:'Homepage section spacing',min:0,max:96,step:4,value:this.properties.homepageLayout?.sectionSpacing??32}),
    PropertyPaneSlider('homepageLayout.columnGap',{label:'Homepage column gap',min:0,max:64,step:4,value:this.properties.homepageLayout?.columnGap??28}),
    PropertyPaneButton('manageColumns',{text:'Manage columns',buttonType:PropertyPaneButtonType.Primary,onClick:()=>{this.editorOpen=true;this.render();}})
  ]}]}]};}
}
