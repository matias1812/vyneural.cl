import { tr } from './language.js';
import { breathingProtocol } from './breathing.js';
const names = {
  'steady-3':'Gentle pulse', 'steady-4':'Balance', 'steady-5':'Serenity',
  'long-exhale':'Steady calm', 'gentle-exhale':'Gentle wave',
  'brief-hold':'Quiet pause', 'gentle-box':'Cadence', 'box-4':'Classic box',
  'breeze-2-4':'Breeze', 'flow-3-4':'Flow', 'tide-4-5':'Tide',
  'horizon-5-6':'Horizon', 'descent-3-6':'Descent', 'soft-box-3':'Gentle box',
};
const phaseLabels={inhale:'Inhale',hold:'Hold',exhale:'Exhale',rest:'Rest'};
const phaseHints={inhale:'Follow the rising line',hold:'Only hold if comfortable; breathe if needed.',exhale:'Follow the falling line',rest:'Optional pause; do not force it'};
export const breathingTitle = protocol => tr(protocol.name,names[protocol.id]||protocol.name);
export const breathingPhaseLabel = phase => tr(phase.label,phaseLabels[phase.id]||phase.label);
export const breathingPhaseHint = phase => tr(phase.hint,phaseHints[phase.id]||phase.hint);
export const translatedBreathingLabel = id => {
  const p=breathingProtocol(id);
  return p ? breathingTitle(p) : '';
};
export const translatedProtocolRhythm = p => p.phases.map(phase=>`${breathingPhaseLabel(phase)} ${phase.seconds} s`).join(' · ');
