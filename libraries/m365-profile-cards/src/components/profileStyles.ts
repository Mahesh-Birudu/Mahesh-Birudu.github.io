/** Component-owned styles; never targets SharePoint canvas classes. */
export const profileStyles = `
.m365-directory-brand,.m365-profile-panel{--profile-accent:#cb202d;--profile-ink:#2d2d2d;font-family:'Segoe UI',Arial,sans-serif;color:var(--profile-ink)}
.m365-profile-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr))!important;gap:14px!important;padding:4px!important;font-family:'Segoe UI',Arial,sans-serif}
m365-profile-details{display:block;min-width:0}m365-profile-details [hidden]{display:none!important}
.m365-profile-card{overflow:hidden;border:1px solid #e3e3df;border-radius:6px;background:#fff;box-shadow:0 2px 5px #2d2d2d08;transition:box-shadow .2s,border-color .2s}
.m365-profile-card:hover{border-color:#cb202d70;box-shadow:0 5px 18px #2d2d2d12}
.m365-directory-brand .m365-profile-image-button{display:block;position:relative;width:100%;min-height:0;padding:0;border:0;border-radius:0;background:#f4f4f2;cursor:pointer;color:#2d2d2d}
.m365-profile-photo-frame{display:grid;place-items:center;overflow:hidden;width:100%;height:145px;background:radial-gradient(ellipse at 100% 0,#cb202d18,transparent 65%),linear-gradient(135deg,#f4f4f2,#e9e9e5)}
.m365-profile-photo{width:100%;height:100%;object-fit:cover;object-position:center 35%}.m365-profile-initials{font-size:42px;font-weight:600;color:#cb202d}
.m365-profile-image-action{position:absolute;bottom:0;left:0;right:0;padding:9px;background:#2d2d2dd9;color:#fff;font-size:12px;opacity:0;transition:opacity .15s}.m365-profile-image-button:hover .m365-profile-image-action,.m365-profile-image-button:focus-visible .m365-profile-image-action{opacity:1}
.m365-profile-summary{padding:12px;min-width:0}.m365-profile-name{margin:0 0 7px;font-size:14px;line-height:1.4}
.m365-directory-brand .m365-profile-name button{display:flex;align-items:center;gap:6px;width:100%;min-height:0;padding:0;border:0;background:transparent;color:#2d2d2d;font:600 14px/1.4 'Segoe UI',Arial;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.m365-profile-icon{flex:none;font-size:14px;line-height:1}.m365-profile-title{display:inline-block;max-width:100%;box-sizing:border-box;margin:0 0 7px;padding:3px 6px;border-radius:3px;background:#f4f4f2;font-size:11px;line-height:1.4;overflow-wrap:anywhere}
.m365-profile-line{display:flex;align-items:center;gap:7px;margin:5px 0;font-size:11px;line-height:1.5;color:#595956;min-width:0}.m365-profile-line span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.m365-profile-line .m365-profile-icon{font-size:12px;color:#cb202d}
.m365-presence{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#686863;line-height:1.5}.m365-profile-card-presence{margin-top:9px;padding-top:8px;border-top:1px solid #f0f0ed}.m365-presence:before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:#858580;box-shadow:0 0 0 1px #858580}.m365-presence[data-presence=available]:before{background:#107c10;box-shadow:0 0 0 1px #107c10}.m365-presence[data-presence=busy]:before,.m365-presence[data-presence=dnd]:before{background:#c4314b;box-shadow:0 0 0 1px #c4314b}.m365-presence[data-presence=away]:before{background:#9b6c00;box-shadow:0 0 0 1px #9b6c00}.m365-presence[data-presence=offline]:before{background:#fff}
.m365-profile-status{font-size:12px;padding:14px;margin:0;line-height:1.5}.m365-directory-brand .m365-profile-retry{margin:0 14px 14px;padding:6px 12px;border:1px solid #cb202d;background:white;color:#cb202d;border-radius:4px;cursor:pointer}
.m365-profile-dialog.m365-profile-panel{position:fixed;inset:0 0 0 auto;margin:0;width:min(520px,100vw);height:100vh;height:100dvh;max-height:100dvh;max-width:100vw;box-sizing:border-box;padding:0;border:0;border-radius:0;background:#fff;overflow-x:hidden;overflow-y:auto;box-shadow:-12px 0 60px #0003;animation:m365-panel-enter .22s ease-out}
.m365-profile-panel::backdrop{background:#2d2d2d66}.m365-profile-panel-banner{height:176px;position:relative;background-color:#2d2d2d;background-size:cover;background-position:center}
.m365-profile-panel-eyebrow{display:block;padding:25px 28px;color:#fff;font-size:15px;font-weight:600;letter-spacing:.2px}
.m365-profile-panel .m365-profile-close{position:absolute;right:18px;top:18px;display:grid;place-items:center;width:32px;height:32px;min-height:0;padding:0;background:#ffffff20;color:#fff;border:1px solid #ffffff60;border-radius:50%;cursor:pointer}.m365-profile-close .m365-profile-icon{font-size:14px}
.m365-profile-panel-avatar{position:absolute;left:28px;bottom:-52px;width:112px;height:112px;border:4px solid white;border-radius:50%;overflow:hidden;box-shadow:0 3px 12px #2d2d2d22;background:#f4f4f2}.m365-profile-panel-avatar .m365-profile-photo-frame{height:100%;border-radius:50%}.m365-profile-panel-avatar .m365-profile-initials{font-size:35px}
.m365-profile-panel-content{padding:76px 28px 28px}.m365-profile-panel-identity h2{margin:0 0 6px;font-size:26px;line-height:1.25;font-weight:650;overflow-wrap:anywhere}.m365-profile-panel-identity p{font-size:15px;line-height:1.5;margin:0 0 10px;color:#62625d}.m365-profile-panel-company{display:inline-block;background:#f4f4f2;padding:5px 9px;border-radius:4px;font-size:12px;color:#595956}
.m365-profile-details{margin:23px 0 0;padding:0}.m365-profile-detail-row{display:grid;grid-template-columns:22px minmax(0,1fr);gap:13px;padding:16px 0;border-bottom:1px solid #e9e9e5}.m365-profile-detail-row>.m365-profile-icon{color:#cb202d;font-size:19px;margin-top:12px}.m365-profile-details dt{font-size:11px;line-height:1.5;color:#777770;margin:0 0 3px}.m365-profile-details dd{font-size:14px;line-height:1.55;margin:0;overflow-wrap:anywhere}.m365-profile-panel a{color:#a71925;text-decoration:none}.m365-profile-panel a:hover{text-decoration:underline}.m365-profile-panel .m365-presence{font-size:14px;color:#2d2d2d}
.m365-directory-brand button:focus-visible,.m365-profile-panel button:focus-visible,.m365-profile-panel a:focus-visible{outline:2px solid #cb202d;outline-offset:3px}.m365-profile-panel .m365-profile-close:focus-visible{outline-color:white}
@keyframes m365-panel-enter{from{transform:translateX(100%)}to{transform:translateX(0)}}
@media(max-width:540px){.m365-profile-panel-content{padding:72px 22px 22px}.m365-profile-panel-avatar{left:22px;width:104px;height:104px}.m365-profile-panel-eyebrow{padding-left:22px}.m365-profile-panel-identity h2{font-size:24px}}
@media(prefers-reduced-motion:reduce){.m365-profile-panel,.m365-profile-card,.m365-profile-image-action{animation:none!important;transition:none!important}}

@media(max-width:760px){.m365-profile-summary{padding:14px 12px!important}.m365-profile-name{margin:0 0 9px;line-height:1.45;min-height:24px;height:auto;overflow:visible}.m365-profile-name button{display:flex;align-items:flex-start;gap:7px;padding:0;line-height:1.45;font-size:15px;font-weight:600;white-space:normal;overflow-wrap:anywhere;height:auto;min-height:24px;text-align:left}.m365-profile-name button i{flex:none;line-height:1.45}}

.m365-profile-shimmer{display:inline-block;background:linear-gradient(100deg,var(--m365-soft,#f4f4f2) 30%,var(--m365-border,#e3e3df) 50%,var(--m365-soft,#f4f4f2) 70%);background-size:240% 100%;animation:m365-profile-shimmer 1.4s ease-in-out infinite;border-radius:3px;vertical-align:middle}
.m365-profile-skeleton .m365-profile-photo-frame{display:block;border-radius:0;height:145px;width:100%}
.m365-profile-skeleton-name{width:75%;height:20px}.m365-profile-skeleton-title{width:105px;height:15px}.m365-profile-skeleton-line{width:80%;height:16.5px}.m365-profile-skeleton-presence{width:95px;height:16.5px}
.m365-profile-skeleton .m365-profile-title{background:transparent}.m365-profile-details-progress{margin-top:20px}.m365-profile-department{color:var(--m365-muted,#656560)}
.m365-profile-grid[aria-busy=true]{min-height:320px}.m365-profile-loading-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
@keyframes m365-profile-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}
@media(prefers-reduced-motion:reduce){.m365-profile-shimmer{animation:none}}

.m365-profile-photo-frame{position:relative}.m365-profile-photo{position:absolute;inset:0;transition:opacity .15s ease-out}
.m365-profile-title:has(.m365-profile-department){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(prefers-reduced-motion:reduce){.m365-profile-photo{transition:none}}
`;
