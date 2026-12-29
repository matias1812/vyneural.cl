import { tr } from './language.js';
import { breathingProtocol } from './breathing.js';
const names = {
  'steady-3':'Gentle', 'steady-4':'Balanced', 'steady-5':'Slow',
  'long-exhale':'Long exhale', 'gentle-exhale':'Gentle exhale',
  'brief-hold':'Brief hold', 'gentle-box':'Gentle four-phase', 'box-4':'Box breathing',
};
const phaseLabels={inhale:'Inhale',hold:'Hold',exhale:'Exhale',rest:'Rest'};
const phaseHints={inhale:'Follow the rising line',hold:'Hold without forcing',exhale:'Follow the falling line',rest:'Rest without forcing'};
export const breathingTitle = protocol => tr(protocol.name,names[protocol.id]||protocol.name);
export const breathingPhaseLabel = phase => tr(phase.label,phaseLabels[phase.id]||phase.label);
export const breathingPhaseHint = phase => tr(phase.hint,phaseHints[phase.id]||phase.hint);
export const translatedBreathingLabel = id => {
  const p=breathingProtocol(id);
  return p ? breathingTitle(p) : '';
};
export const translatedProtocolRhythm = p => p.phases.map(phase=>`${breathingPhaseLabel(phase)} ${phase.seconds} s`).join(' · ');
