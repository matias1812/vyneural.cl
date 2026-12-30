import { BREATHING_PROTOCOLS } from '../core/breathing.js';
import { breathingTitle } from '../core/breathing-language.js';
import { tr, onLanguageChange } from '../core/language.js';
import './jam-config.css';

const fields = {
  name: ['Nombre de sesión', 'Session name'],
  base: ['Portadora (Hz)', 'Carrier (Hz)'],
  beat: ['Ritmo (Hz)', 'Beat (Hz)'],
  wave: ['Forma de onda', 'Waveform'],
  condition: ['Condición', 'Condition'],
  duration: ['Duración en segundos (0 = sin límite)', 'Duration in seconds (0 = unlimited)'],
  breathing: ['Respiración guiada', 'Guided breathing'],
  ambientVolume: ['Volumen de ambientes (%)', 'Ambient volume (%)'],
};
const waves = [['sine','Senoidal','Sine'],['triangle','Triangular','Triangle'],['square','Cuadrada','Square'],['sawtooth','Diente de sierra','Sawtooth']];
const conditions = [['binaural','Binaural','Binaural'],['pure-tone','Tono puro','Pure tone'],['noise','Ruido','Noise'],['amplitude-modulation','Modulación de amplitud','Amplitude modulation'],['none','Sin estímulo','No stimulus']];
const ambient = [['lluvia','Lluvia','Rain'],['rio','Río','River'],['bosque','Bosque','Forest'],['pajaros','Pájaros','Birds'],['oceano','Océano','Ocean'],['fuego','Fuego','Fire']];

export function mountJamConfiguration(parent, submit) {
  const section = document.createElement('section');
  section.className = 'jam-configuration';
  section.dataset.jamConfig = '';
  section.hidden = true;
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.dataset.configSummary = '';
  details.append(summary);
  const text = document.createElement('p');
  text.className = 'jam-config-description';
  details.append(text);
  const status = document.createElement('p');
  status.setAttribute('role','status');
  status.className = 'jam-config-status';
  details.append(status);
  const form = document.createElement('form');
  form.dataset.configForm = '';
  const fieldset = document.createElement('fieldset');
  const grid = document.createElement('div');
  grid.className = 'jam-config-grid';
  const inputs = {}, labels = {};
  const make = (key, element) => {
    const label = document.createElement('label');
    const title = document.createElement('span');
    labels[key] = title;
    label.append(title, element);
    element.name = key;
    inputs[key] = element;
    grid.append(label);
  };
  const input = (key, type, props={}) => {
    const element = document.createElement('input');
    element.type=type; Object.assign(element,props);
    make(key,element);
  };
  input('name','text',{required:true,maxLength:120});
  input('base','number',{required:true,min:'2',max:'19999',step:'any'});
  input('beat','number',{required:true,min:'0',max:'499',step:'any'});
  for (const key of ['wave','condition','breathing']) make(key,document.createElement('select'));
  input('duration','number',{required:true,min:'0',max:'86400',step:'1'});
  input('ambientVolume','number',{required:true,min:'0',max:'100',step:'1'});
  fieldset.append(grid);
  const legend=document.createElement('p');
  legend.className='jam-config-ambient-title';
  fieldset.append(legend);
  const layers=document.createElement('div'); layers.className='jam-config-layers';
  const layerInputs = {};
  for (const [id] of ambient) {
    const row=document.createElement('div'); row.className='jam-config-layer';
    const label=document.createElement('label');
    const check=document.createElement('input'); check.type='checkbox'; check.name='ambient-'+id;
    const title=document.createElement('span'); label.append(check,title);
    const level=document.createElement('input'); level.type='number'; level.name='level-'+id; level.min='0'; level.max='100'; level.step='1'; level.required=true;
    row.append(label,level);layers.append(row); layerInputs[id]={check,title,level};
  }
  fieldset.append(layers);
  const apply = document.createElement('button');
  apply.className='cuenta-btn'; apply.type='submit'; apply.dataset.applyConfig='';
  fieldset.append(apply);form.append(fieldset); details.append(form); section.append(details);
  parent.before(section);

  const options = (key, rows) => {
    const current=inputs[key].value;
    inputs[key].replaceChildren(...rows.map(([value,es,en])=>{
      const option=document.createElement('option'); option.value=value;option.textContent=tr(es,en);return option;
    }));
    if (current) inputs[key].value=current;
  };
  function localize() {
    summary.textContent=tr('Configuración compartida','Shared configuration');
    text.textContent=tr('Los cambios se aplican a todos los dispositivos compatibles al mismo tiempo. El volumen principal sigue siendo personal.','Changes apply to all compatible devices at the same time. Master volume stays personal.');
    for (const key of Object.keys(fields)) labels[key].textContent=tr(...fields[key]);
    options('wave',waves);options('condition',conditions);
    options('breathing',[['','Desactivada','Off'],...BREATHING_PROTOCOLS.map(p=>[p.id,breathingTitle(p),breathingTitle(p)])]);
    legend.textContent=tr('Mezcla de ambientes','Ambient mix');
    for (const [id,es,en] of ambient) {
      layerInputs[id].title.textContent=tr(es,en);
      layerInputs[id].level.setAttribute('aria-label',tr('Nivel de '+es+' (%)',en+' level (%)'));
    }
    apply.textContent=tr('Aplicar cambios a todos','Apply changes for everyone');
  }
  localize();onLanguageChange(localize);

  let key, snapshot, revision, busy=false, lastRender=[];
  function render(active, pending, connected) {
    lastRender=[active,pending,connected];

    const allowed = Boolean(active?.can_configure);
    section.hidden = !allowed;
    if (!allowed) {
      key=undefined;snapshot=undefined;details.open=false;return;
    }
    const nextKey = active.config_revision ?? 0;
    if (!snapshot || key !== nextKey) {
      key=nextKey;revision=nextKey;snapshot=active.snapshot;
      for(const k of ['name','base','beat','wave','condition','duration']) inputs[k].value=snapshot[k];
      inputs.breathing.value=snapshot.breathing ?? '';
      inputs.ambientVolume.value=Math.round((snapshot.ambientVolume ?? .7)*100);
      for(const [id] of ambient) {
        layerInputs[id].check.checked=snapshot.ambient?.includes(id) ?? false;
        layerInputs[id].level.value=Math.round((snapshot.layerVolumes?.[id] ?? 1)*100);
      }
    }
    fieldset.disabled = Boolean(pending || busy || !connected);
    const message = pending ? tr('Cambios programados…','Changes scheduled…') :
      busy ? tr('Guardando…','Saving…') :
      !connected ? tr('Sin conexión. Espera para editar.','Offline. Wait before editing.') : '';
    if(status.textContent!==message) status.textContent=message;
  }
  form.addEventListener('submit', async event=>{
    event.preventDefault();
    if (!snapshot || busy || fieldset.disabled || !form.reportValidity()) return;
    const base=inputs.base.valueAsNumber, beat=inputs.beat.valueAsNumber;
    if(base+beat>20000) {
      inputs.beat.setCustomValidity(tr('La frecuencia combinada no puede superar 20000 Hz.','Combined frequency must not exceed 20000 Hz.'));
      inputs.beat.reportValidity(); return;
    }
    const body={...snapshot,name:inputs.name.value.trim(),base,beat,wave:inputs.wave.value,
      condition:inputs.condition.value,duration:inputs.duration.valueAsNumber,
      breathing:inputs.breathing.value || null,
      ambient:ambient.filter(([id])=>layerInputs[id].check.checked).map(([id])=>id),
      ambientVolume:inputs.ambientVolume.valueAsNumber/100,
      layerVolumes:Object.fromEntries(ambient.map(([id])=>[id,layerInputs[id].level.valueAsNumber/100]))
    };
    busy=true;fieldset.disabled=true;
    try {await submit({expected_revision:revision,snapshot:body});}
    finally {busy=false;render(...lastRender);}
  });
  for (const key of ['base','beat']) inputs[key].addEventListener('input',()=>inputs.beat.setCustomValidity(''));
  return {render};
}
