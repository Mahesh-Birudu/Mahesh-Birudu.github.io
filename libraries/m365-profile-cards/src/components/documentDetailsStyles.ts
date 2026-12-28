/** Scoped to the reusable document component; uses the existing search brand tokens. */
export const documentDetailsStyles = `
.m365-document-details{font-family:var(--m365-font);color:var(--m365-ink);min-width:0}
.m365-document-details .m365-document-title{display:inline;padding:0;border:0;border-radius:0;margin:0;background:none;color:var(--m365-primary);font:600 18px/1.45 var(--m365-font);text-align:left;text-decoration:none;overflow-wrap:anywhere;cursor:pointer;appearance:none}
.m365-document-details .m365-document-title:hover{text-decoration:underline}
.m365-document-details a:focus-visible,.m365-document-details button:focus-visible{outline:2px solid var(--m365-focus);outline-offset:3px}
.m365-document-result{padding:20px 0;border-bottom:1px solid var(--m365-border)}
.m365-document-result h3{margin:0 0 8px;font-size:18px;line-height:1.45}
.m365-document-description{margin:0 0 10px;color:var(--m365-ink);font-size:14px;line-height:1.6;overflow-wrap:anywhere;white-space:pre-line}
.m365-document-meta{display:flex;flex-wrap:wrap;gap:5px 0;margin:0;color:var(--m365-muted);font-size:12px;line-height:1.6}
.m365-document-meta>span+span:before{content:'|';padding:0 9px;color:var(--m365-muted)}
.m365-document-panel{color:var(--m365-ink);font-family:var(--m365-font)}
.m365-document-panel .m365-branded-panel-header{position:relative;flex:none;min-height:88px;width:100%;background-size:cover;background-position:center;color:white}
.m365-document-panel .m365-profile-panel-eyebrow{display:block;padding:24px 66px 24px 24px;font-size:20px;line-height:1.4;font-weight:600;overflow-wrap:anywhere}
.m365-document-panel .m365-branded-panel-close{position:absolute;right:18px;top:18px;display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid #ffffff60;border-radius:50%;background:#ffffff20;color:white;cursor:pointer}
.m365-document-identity{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.m365-document-action-buttons{display:flex;flex-wrap:nowrap;align-items:center;gap:2px}
.m365-document-action-buttons .ms-Button{flex:none;min-width:0;height:32px;padding:0 7px;border:0;background:transparent;color:var(--m365-ink);font-size:13px}
.m365-document-action-buttons .ms-Button:hover{background:var(--m365-soft,#f4f4f2);color:var(--m365-primary)}
.m365-document-action-buttons .ms-Button.is-disabled{opacity:.5;cursor:default}
.m365-document-action-buttons .ms-Button:focus-visible{outline:2px solid var(--m365-focus);outline-offset:1px}
.m365-document-action-buttons .ms-Button-icon{font-size:16px;margin:0 5px 0 0}.m365-document-action-buttons .ms-Button-label{margin:0;white-space:nowrap}
.m365-document-actions{margin:10px 0 16px}
.m365-document-action-status{display:block;margin-top:8px;font-size:12px}.m365-document-actions input{width:100%;box-sizing:border-box}
.m365-document-preview{position:relative;overflow:hidden;border:1px solid var(--m365-border);border-radius:6px;padding:12px;margin:16px 0;background:var(--m365-surface,#fff)}
.m365-document-preview-controls{display:flex;align-items:center;gap:4px;justify-content:flex-end;margin-bottom:8px}
.m365-document-preview-controls .ms-Button{background:transparent;border:0;min-width:0}
.m365-document-text{white-space:pre-wrap;overflow:auto;max-height:460px;margin:0;line-height:1.6;overflow-wrap:anywhere}
.m365-document-pdf-scroll{max-height:540px;overflow:auto;background:#f4f4f2;padding:8px}
.m365-document-pdf-scroll canvas{display:block;background:white;max-width:none}
.m365-document-pdf .m365-document-preview-controls{flex-wrap:wrap;justify-content:center;font-size:12px}
.m365-document-preview-expanded .m365-document-pdf-scroll,.m365-document-preview:fullscreen .m365-document-pdf-scroll{max-height:75vh}
.m365-document-image-scroll{max-height:460px;overflow:auto}.m365-document-preview-help{border:0;background:none;color:var(--m365-muted);font:inherit;font-size:12px;cursor:pointer}
.m365-document-preview-expanded iframe,.m365-document-preview:fullscreen iframe{height:70vh}
.m365-document-preview-expanded .m365-document-text,.m365-document-preview-expanded .m365-document-image-scroll,.m365-document-preview:fullscreen .m365-document-text,.m365-document-preview:fullscreen .m365-document-image-scroll{max-height:75vh}
.m365-document-preview iframe{width:100%;height:460px;border:0}.m365-document-preview img{max-width:100%;max-height:460px;object-fit:contain}
.m365-document-preview-fallback{font-size:12px;line-height:1.5}
.m365-document-panel::backdrop{background:#2d2d2d66}
.m365-document-panel-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:24px 28px;background:var(--m365-ink);color:var(--m365-surface)}
.m365-document-close{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:1px solid #ffffff60;border-radius:50%;background:#ffffff20;color:white;cursor:pointer}
.m365-document-close:focus-visible{outline:2px solid white;outline-offset:3px}
.m365-document-panel-content{padding:28px}
.m365-document-panel h2{margin:0 0 14px;font-size:26px;line-height:1.3;overflow-wrap:anywhere}
.m365-document-panel dl{margin:24px 0;padding:0}
.m365-document-panel dl>div{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:14px 0;border-bottom:1px solid var(--m365-border)}
.m365-document-panel dt{margin:0;font-size:14px;font-weight:600;color:var(--m365-ink)}
.m365-document-panel dd{margin:0;min-width:0;font-size:14px;font-weight:400;line-height:1.6;overflow-wrap:anywhere}
.m365-document-open{display:inline-block;padding:9px 16px;border:1px solid var(--m365-primary);border-radius:4px;color:var(--m365-primary);font-size:14px;text-decoration:none}
@keyframes m365-document-enter{from{transform:translateX(100%)}to{transform:translateX(0)}}
@media(max-width:540px){.m365-document-panel-header,.m365-document-panel-content{padding:22px}.m365-document-panel h2{font-size:24px}}
@media(max-width:420px){.m365-document-action-buttons{flex-wrap:wrap}.m365-document-action-buttons .ms-Button{padding:0 5px}}
@media(prefers-reduced-motion:reduce){.m365-document-panel{animation:none}}
`;
