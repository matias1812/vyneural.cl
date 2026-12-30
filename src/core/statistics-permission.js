import { STATISTICS_CONSENT_KEY, STATISTICS_NO_REMINDER_KEY, writeStatisticsChoice } from './stats-consent.js';

export const STATISTICS_DIAGNOSTICS_KEY='vy-measure-diagnostics-v3';
export function statisticsPermissionState(storage){
  try {
    const choice=storage.getItem(STATISTICS_CONSENT_KEY);
    if(choice==='accepted'){
      let delivery='none';
      try {
        const status=JSON.parse(storage.getItem(STATISTICS_DIAGNOSTICS_KEY)||'{}').lastStatus;
        const dev=storage.getItem('vy-measure-device');
        const queue=dev?JSON.parse(storage.getItem('vy-measure-v3:'+dev+':queue')||'[]'):[];
        const queued=Array.isArray(queue)&&queue.length>0;
        if(typeof status==='number'&&status!==200)delivery='retry';
        else if(queued)delivery='queued';else if(status===200)delivery='sent';
      } catch { /* A missing diagnostic never changes consent. */ }
      return {mode:'active',delivery};
    }
    if(choice==='rejected_durable'||(choice===null&&storage.getItem(STATISTICS_NO_REMINDER_KEY)==='1'))return {mode:'off',delivery:'none'};
    if(choice==='rejected')return {mode:'visit',delivery:'none'};
    return {mode:'pending',delivery:'none'};
  } catch {return {mode:'unavailable',delivery:'none'};}
}
export function setStatisticsPermission(storage,accepted){
  const expected=accepted?'accepted':'rejected_durable';
  try {writeStatisticsChoice(storage,accepted?'accepted':'rejected',!accepted);} catch {
    // If storage is full, removing the accepted canonical key is fail-closed.
    // Never report a durable refusal as saved when it was not persisted.
    if(!accepted)try {if(storage.getItem(STATISTICS_CONSENT_KEY)==='accepted')storage.removeItem(STATISTICS_CONSENT_KEY);}catch{}
  }
  try{return storage.getItem(STATISTICS_CONSENT_KEY)===expected;}catch{return false;}
}
