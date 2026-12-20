import {SPHttpClient} from '@microsoft/sp-http';
export interface FeedbackProps { isOpen:boolean; onDismiss:()=>void; site:string; client:SPHttpClient; }
export interface FeedbackTerm { id:string; label:string; }
export interface FeedbackValues { rating:number; positives:FeedbackTerm[]; negatives:FeedbackTerm[]; comments:string; pageUrl:string; }
