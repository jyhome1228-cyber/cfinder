// The public site falls back to these settings until an approved backend is connected.
export const publicSettingsEndpoint='';
export const DEFAULT_SETTINGS=Object.freeze({maintenanceEnabled:false,middleUrl:'',highUrl:'',purchaseUrl:''});
export function safeExternalUrl(value){if(value==='')return '';if(typeof value!=='string'||value.length>2048)throw Error('URL을 확인해 주세요.');const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)throw Error('HTTPS 주소만 사용할 수 있습니다.');return u.href;}
export function normalizeSettings(data){if(!data||typeof data.maintenanceEnabled!=='boolean')throw Error('설정 형식을 확인해 주세요.');return {maintenanceEnabled:data.maintenanceEnabled,middleUrl:safeExternalUrl(data.middleUrl),highUrl:safeExternalUrl(data.highUrl),purchaseUrl:safeExternalUrl(data.purchaseUrl)};}
export async function loadPublicSettings(){if(!publicSettingsEndpoint)return DEFAULT_SETTINGS;try{const url=safeExternalUrl(publicSettingsEndpoint);const r=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(2500)});if(!r.ok)throw Error();return normalizeSettings(await r.json());}catch{return DEFAULT_SETTINGS;}}
