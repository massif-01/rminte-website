export const pageCSS = `
 .brand-page{overflow-x:clip}
 .brand-mark svg,.footer-brand img,.footer--standard .inception-logo img{display:block}
 .brand-mark svg{width:100%;height:auto}
 .ota-main{width:calc(100% - var(--section-x)*2);max-width:var(--section-w);margin:var(--page-top) auto 0;padding-bottom:56px}
 .ota-hero{max-width:900px}.ota-hero h1{margin:0;font-size:clamp(44px,6.1vw,88px);font-weight:500;letter-spacing:-.05em;line-height:1}
 .ota-lead{max-width:640px;margin:28px 0 0;color:var(--text-2);font-size:var(--fs-body);line-height:1.85}
 .ota-address{margin:48px 0 0;padding:40px 44px}.ota-address label{display:block;color:var(--text-3);font-size:var(--fs-label);line-height:1.2;letter-spacing:.14em}
 .ota-url{display:flex;align-items:center;justify-content:space-between;gap:40px}.ota-url code{display:block;margin-top:18px;font:400 clamp(20px,3.05vw,44px)/1 var(--font-mono);letter-spacing:-.03em;overflow-wrap:anywhere}.ota-url .brand-button{flex:none;min-height:52px;padding:0 28px}
 .copy-feedback{margin:14px 0 0;color:var(--text-2);font-size:var(--fs-caption);line-height:1.5}.copy-feedback:empty{margin:0}
 .ota-columns{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);column-gap:clamp(40px,6.7vw,96px);margin-top:80px}
 .ota-columns h2{margin:0 0 28px;font-size:clamp(26px,2.23vw,32px);font-weight:500;letter-spacing:-.03em;line-height:1.2}
 .ota-steps{list-style:none;margin:0;padding:0;counter-reset:step;border-bottom:1px solid var(--line-1)}
 .ota-steps li{counter-increment:step;display:grid;grid-template-columns:56px minmax(0,1fr);align-items:center;padding:22px 0;border-top:1px solid var(--line-1);color:var(--text-2);font-size:var(--fs-body);line-height:1.7}
 .ota-steps li:before{content:counter(step);color:var(--text-1);font:400 32px/1 var(--font-pixel)}
 .ota-steps strong{font-weight:500;color:var(--text-1)}
 .ota-guide{margin-top:28px}
 #current-release{scroll-margin-top:calc(112px + var(--safe-top))}
 .release-label{display:block;margin:0 0 12px;color:var(--text-3);font-size:var(--fs-label);letter-spacing:.06em}
 .release-version{margin:0 0 28px;font:400 clamp(18px,1.67vw,24px)/1.3 var(--font-mono);letter-spacing:-.02em;overflow-wrap:anywhere}.release-version .build{color:var(--text-3)}
 .release-list{display:grid;grid-template-columns:minmax(72px,max-content) minmax(0,1fr) auto;column-gap:12px;margin:0;border-bottom:1px solid var(--line-1)}.release-list div{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:center;padding:18px 0;border-top:1px solid var(--line-1)}
 .release-list dt{color:var(--text-3);font-size:var(--fs-label);letter-spacing:.06em}.release-list dd{margin:0}.release-list .file{font:400 var(--fs-small)/1.5 var(--font-mono);overflow-wrap:anywhere}.release-list .size{color:var(--text-3);font:400 var(--fs-caption)/1.5 var(--font-mono);white-space:nowrap}
 .ota-links{display:flex;gap:0 12px;flex-wrap:wrap;margin-top:12px;color:var(--text-2);font-size:var(--fs-caption)}
 .ota-links :is(a,button){display:inline-flex;align-items:center;gap:5px;min-height:44px;font:inherit}
 .ota-links button{padding:0;border:0;background:transparent;color:inherit}
 .ota-links :is(a,button):hover{color:var(--text-1)}
 .ota-links svg{flex:none}
 .brand-name{font-family:var(--font-brand);font-weight:700;letter-spacing:.035em;text-transform:none;white-space:nowrap}
 @media(max-width:900px){.ota-columns{grid-template-columns:1fr;row-gap:56px}.ota-address{padding:28px 24px}.ota-url{align-items:flex-start;flex-direction:column;gap:24px}}
 @media(max-width:767px){.ota-main{padding-bottom:36px}.ota-lead{margin-top:20px;font-size:var(--fs-compact)}.ota-address{margin-top:36px}.ota-columns{margin-top:56px}.ota-steps li{grid-template-columns:44px minmax(0,1fr)}.ota-steps li:before{font-size:28px}.release-list{grid-template-columns:minmax(60px,max-content) minmax(0,1fr) auto;column-gap:8px}}

.release-notes {
  position: fixed; width: min(640px, calc(100% - 48px)); max-height: min(760px, calc(100dvh - 64px));
  padding: 0; border: 1px solid var(--line-3); border-radius: var(--radius-panel);
  background: var(--n-3); color: var(--text-1); overflow: hidden;
}
.release-notes[open] { display: flex; flex-direction: column; }
.release-notes::backdrop { background: rgba(0, 0, 0, .55); }
.brand-page:has(.release-notes[open]) { overflow: hidden; }
.release-notes-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
  padding: 24px 20px 20px 32px; border-bottom: 1px solid var(--line-1);
}
.release-notes-head h2 { margin: 0; font: 500 28px/1.3 var(--font-ui); letter-spacing: -.025em; }
.release-notes-head p { margin: 8px 0 0; color: var(--text-2); font: 400 var(--fs-caption)/1.5 var(--font-mono); }
.release-notes .contact-close { margin-top: -4px; }
html[data-input="pointer"] :is(.ota-links button, .release-notes .contact-close, .contact-popover :is(a, button), .footer--standard :is(a, button)):focus { outline: none; }
.release-notes-scroll { min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 22px 32px 30px; }
.release-notes-scroll:focus-visible { outline-offset: -4px; }
.release-notes article { color: var(--text-2); font: 400 var(--fs-body)/1.8 var(--font-ui); overflow-wrap: anywhere; }
.release-notes article h3 { margin: 22px 0 6px; color: var(--text-1); font: 500 var(--fs-compact)/1.5 var(--font-ui); }
.release-notes article p, .release-notes article ul { margin: 0 0 12px; }
.release-notes article ul { padding-inline-start: 1.25em; }
.release-notes article li + li { margin-top: 5px; }
.release-notes article strong { font-weight: 600; color: var(--text-1); }
.release-notes article a { text-decoration: underline; text-decoration-color: var(--sapphire-300); text-underline-offset: 3px; }
.release-notes article a:hover { color: var(--text-1); }
.release-notes article > :last-child { margin-bottom: 0; }
@media (max-width: 700px) {
  .release-notes {
    width: calc(100% - 32px); max-width: none; max-height: min(760px, 84dvh);
    margin: auto 16px max(16px, env(safe-area-inset-bottom));
  }
  .release-notes-head { padding: 18px 12px 14px 20px; }
  .release-notes-head h2 { font-size: var(--fs-h4); }
  .release-notes-scroll { padding: 17px 20px 24px; }
}
.release-notes article :is(h3,h4,h5,h6) { margin: 22px 0 6px; color: var(--text-1); }
.release-notes article :is(img, pre, table) { max-width: 100%; }
.release-notes article :is(pre, table) { overflow: auto; }
.release-notes article table { display: block; border-collapse: collapse; }
.release-notes article :is(th, td) { border: 1px solid var(--line-2); padding: 6px 10px; }
.release-notes article blockquote { margin: 12px 0; border-inline-start: 2px solid var(--line-2); padding-inline-start: 16px; }
.release-notes-actions:not([hidden]) { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; }
.release-notes-status { margin: 0 0 12px; color: var(--text-2); }
.release-notes-status[hidden] { display: none; }
`;
