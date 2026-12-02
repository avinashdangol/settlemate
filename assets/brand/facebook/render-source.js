const { chromium } = require('playwright');
const fs = require('fs');
const NAVY='#0f2a4f', NAVY9='#0a1d38', GREEN='#16a05a', WHITE='#fff';
const OUT='/mnt/project-files/brand/facebook/';
fs.mkdirSync(OUT,{recursive:true});
// mark paths in 32-unit space
const paths=(roof,check,sw=1)=>`<path d="M7.5 15.5 16 8.5l8.5 7" fill="none" stroke="${roof}" stroke-width="${2.6*sw}" stroke-linecap="round" stroke-linejoin="round"/><path d="m11.5 19.5 3.2 3.2 6-6.2" fill="none" stroke="${check}" stroke-width="${2.8*sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const tile=(size)=>`<svg width="${size}" height="${size}" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="${NAVY}"/>${paths(WHITE,GREEN)}</svg>`;
const wordmark=(px,dark=true)=>`<span style="font:800 ${px}px Inter;letter-spacing:-0.02em;color:${dark?NAVY9:WHITE}">Settle<span style="color:${dark?GREEN:'#3ccf82'}">Mate</span></span>`;
const page=(w,h,body,bg='transparent')=>`<html><body style="margin:0;width:${w}px;height:${h}px;background:${bg};display:flex;align-items:center;justify-content:center;font-family:Inter">${body}</body></html>`;
const jobs={
 // Profile: full-bleed navy, mark sized for circle crop
 'settlemate-fb-profile-720.png':[720,720,`<svg width="720" height="720" viewBox="0 0 32 32"><defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#1a3a66"/><stop offset="1" stop-color="${NAVY9}"/></radialGradient></defs><rect width="32" height="32" fill="url(#g)"/><g transform="translate(16 15.6) scale(1.12) translate(-16 -15.6)">${paths(WHITE,GREEN)}</g></svg>`],
 'settlemate-fb-cover-1640x624.png':[1640,624,`<div style="position:relative;width:1640px;height:624px;overflow:hidden;background:linear-gradient(120deg,${NAVY9} 0%,${NAVY} 55%,#1a3a66 100%);display:flex;align-items:center;justify-content:center">
   <svg style="position:absolute;right:-120px;top:-140px;opacity:.07" width="760" height="760" viewBox="0 0 32 32">${paths(WHITE,WHITE)}</svg>
   <svg style="position:absolute;left:-160px;bottom:-260px;opacity:.06" width="620" height="620" viewBox="0 0 32 32">${paths(WHITE,WHITE)}</svg>
   <div style="display:flex;flex-direction:column;align-items:center;gap:26px;position:relative">
     <div style="display:flex;align-items:center;gap:30px"><svg width="120" height="120" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#fff"/>${paths(NAVY,GREEN)}</svg>${wordmark(112,false)}</div>
     <div style="font:500 44px Inter;color:#ccd7e7;letter-spacing:-0.01em">Your life in Poland, made easier.</div>
     <div style="margin-top:8px;font:600 26px Inter;color:#a5b7d1;letter-spacing:.04em">PESEL · Residence card · Housing · Banking · Health</div>
   </div></div>`],
 'settlemate-icon-1024-transparent.png':[1024,1024,tile(1024)],
 'settlemate-icon-512-transparent.png':[512,512,tile(512)],
 'settlemate-logo-horizontal-dark-transparent.png':[1800,520,`<div style="display:flex;align-items:center;gap:48px">${tile(300)}${wordmark(220,true)}</div>`],
 'settlemate-logo-horizontal-white-transparent.png':[1800,520,`<div style="display:flex;align-items:center;gap:48px"><svg width="300" height="300" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#fff"/>${paths(NAVY,GREEN)}</svg>${wordmark(220,false)}</div>`],
};
(async()=>{const b=await chromium.launch();
for(const [name,[w,h,body]] of Object.entries(jobs)){const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent(page(w,h,body));await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:OUT+name,omitBackground:true});await p.close();}
// circle-crop preview of profile
const p=await b.newPage({viewport:{width:1000,height:420}});
await p.setContent(`<body style="margin:0;background:#f0f2f5;display:flex;gap:40px;align-items:center;justify-content:center;height:420px;font-family:Inter"><img src="data:image/png;base64,${fs.readFileSync(OUT+'settlemate-fb-profile-720.png').toString('base64')}" style="width:320px;border-radius:50%;border:6px solid #fff"><img src="data:image/png;base64,${fs.readFileSync(OUT+'settlemate-fb-profile-720.png').toString('base64')}" style="width:40px;border-radius:50%"><img src="data:image/png;base64,${fs.readFileSync(OUT+'settlemate-fb-profile-720.png').toString('base64')}" style="width:24px;border-radius:50%"></body>`);
await p.screenshot({path:'/tmp/claude-0/logo/circle-preview.png'});
await b.close();})();
