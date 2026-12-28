export interface HomepageOptions { maxWidth?:number; pagePadding?:number; sectionSpacing?:number; columnGap?:number; }
export declare const homepageDefaults:Readonly<Required<HomepageOptions>>;
export declare function isHomepage(path:string):boolean;
export declare function homepageTokens(input?:HomepageOptions):Record<string,string>;
export declare const homepageCss:string;

/** Same horizontal calculation used by the existing homepage row. */
export declare function responsiveContentCss(selector:string):string;
