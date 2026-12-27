// 'cc/env' build-time constants, driven per scenario process so the
// test can prove actual-target binding and DEBUG invariance.
export const WECHAT=process.env.E4_WECHAT==='1';
export const DEBUG=process.env.E4_DEBUG==='1';
export const DEV=DEBUG; export const BUILD=true; export const PREVIEW=false;
export const EDITOR=false; export const NATIVE=false; export const HTML5=!WECHAT;
