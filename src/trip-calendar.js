const short=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'});
const long=new Intl.DateTimeFormat('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const monthTitle=new Intl.DateTimeFormat('en-IN',{month:'long'});
const dateOf=iso=>{const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d);};
const pad=n=>String(n).padStart(2,'0');
const keyOf=d=>[String(d.getFullYear()).padStart(4,'0'),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const firstOf=d=>new Date(d.getFullYear(),d.getMonth(),1);
const advance=(d,step)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+step);
const endOf=d=>new Date(d.getFullYear(),d.getMonth()+1,0);
const jump=(d,y,m)=>{const first=new Date(y,m,1);return new Date(first.getFullYear(),first.getMonth(),Math.min(d.getDate(),endOf(first).getDate()));};
const nextMonth=(d,n)=>jump(d,d.getFullYear(),d.getMonth()+n);
export const plusDays=(value,n)=>keyOf(advance(dateOf(value),n));

export default function mountDates(target){
  const form=target.querySelector('form');
  const panel=document.createElement('div');
  panel.className='trip-calendar trip-calendar--dropdown';panel.id='trip-calendar';panel.hidden=true;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','trip-calendar-title');
  panel.innerHTML=`
   <div class="trip-calendar__head"><h3 id="trip-calendar-title">Choose a date</h3><button class="trip-calendar__icon" type="button" data-close aria-label="Close calendar">×</button></div>
   <div class="trip-calendar__month">
      <button class="trip-calendar__icon" type="button" data-month="-1" aria-label="Previous month">‹</button>
      <div class="trip-calendar__jump"><select aria-label="Month" data-calendar-month></select><select aria-label="Year" data-calendar-year></select></div>
      <button class="trip-calendar__icon" type="button" data-month="1" aria-label="Next month">›</button>
   </div>
   <div class="trip-calendar__week" aria-hidden="true"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div>
   <div class="trip-calendar__days" role="group" aria-label="Days in this month"></div>`;
  target.append(panel);
  const mesh=panel.querySelector('.trip-calendar__days'), month=panel.querySelector('[data-calendar-month]'), year=panel.querySelector('[data-calendar-year]');
  const prev=panel.querySelector('[data-month="-1"]'),next=panel.querySelector('[data-month="1"]');
  const controls=new Map(), labels={departure:'Departure date',returning:'Return date'};
  let current=null,focusDate,shownMonth,raf=0;
  const within=(value,input)=>value>=input.min&&(!input.max||value<=input.max);
  function monthAllowed(y,m,input){
    const d=new Date(y,m,1);
    return keyOf(endOf(d))>=input.min&&(!input.max||keyOf(d)<=input.max);
  }
  for(const field of ['departure','returning']){
    const input=form.elements.namedItem(field), wrapper=input.closest('label');
    const label=document.createElement('span');label.id='trip-label-'+field;label.textContent=labels[field];
    const button=document.createElement('button');button.type='button';button.className='charter-date-trigger';
    button.dataset.dateField=field;button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',panel.id);
    button.setAttribute('aria-labelledby',label.id+' trip-value-'+field);
    button.innerHTML=`<span id="trip-value-${field}"></span><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/></svg>`;
    const host=document.createElement('div');host.className=wrapper.className;host.classList.add('charter-date-field');host.hidden=wrapper.hidden;
    wrapper.replaceWith(host);host.append(label,button,input);
    input.classList.add('charter-date-source');input.tabIndex=-1;input.setAttribute('aria-hidden','true');
    controls.set(field,{input,button,host});
    button.addEventListener('click',()=>current===controls.get(field)?close(true):open(field));
  }
  function sync(){
    for(const {input,button} of controls.values()){
      button.querySelector('span').textContent=input.value?short.format(dateOf(input.value)):'Choose date';
      button.disabled=input.disabled;
    }
    if(current?.input.disabled)close();
  }
  function sizeDropdown(){
    if(!current)return;
    const r=current.button.getBoundingClientRect(), viewport=window.visualViewport;
    const w=document.documentElement.clientWidth, h=viewport?.height||window.innerHeight;
    const width=Math.min(w-24,Math.max(294,Math.min(362,r.width)));
    const x=Math.max(12,Math.min(r.left,w-width-12));
    panel.style.setProperty('--date-width',width+'px');
    panel.style.setProperty('--date-shift',(x-r.left)+'px');
    panel.style.setProperty('--date-max-height',Math.max(120,h-r.bottom-14)+'px');
  }
  function schedule(){
    if(!current||raf)return;
    raf=requestAnimationFrame(()=>{raf=0;sizeDropdown();});
  }
  function render(focusDay=false){
    const {input}=current, first=firstOf(shownMonth), y=first.getFullYear(), m=first.getMonth();
    const firstYear=dateOf(input.min).getFullYear(), lastYear=input.max?dateOf(input.max).getFullYear():Math.min(9998,Math.max(firstYear+15,y+3));
    let years='';
    for(let i=firstYear;i<=lastYear;i++)years+='<option value="'+i+'">'+i+'</option>';
    year.innerHTML=years;year.value=String(y);
    month.innerHTML=Array.from({length:12},(_,i)=>'<option value="'+i+'" '+(!monthAllowed(y,i,input)?'disabled':'')+'>'+monthTitle.format(new Date(y,i,1))+'</option>').join('');
    month.value=String(m);
    prev.disabled=keyOf(endOf(nextMonth(first,-1)))<input.min;
    next.disabled=y>=9998&&m===11||!!input.max&&keyOf(firstOf(nextMonth(first,1)))>input.max;
    const days=[];
    for(let i=0;i<(first.getDay()+6)%7;i++){const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');days.push(blank);}
    for(let d=1;d<=endOf(first).getDate();d++){
      const day=new Date(y,m,d),value=keyOf(day),b=document.createElement('button');
      b.type='button';b.dataset.date=value;b.textContent=String(d);b.disabled=!within(value,input);
      b.setAttribute('aria-label',long.format(day));b.setAttribute('aria-pressed',String(value===input.value));
      if(value===keyOf(new Date()))b.setAttribute('aria-current','date');
      b.tabIndex=!b.disabled&&value===keyOf(focusDate)?0:-1;days.push(b);
    }
    mesh.replaceChildren(...days);
    if(focusDay)mesh.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  }
  function clampDate(d,input){
    const k=keyOf(d);return k<input.min?dateOf(input.min):input.max&&k>input.max?dateOf(input.max):d;
  }
  function open(field){
    if(current)close();
    current=controls.get(field);current.host.append(panel);
    focusDate=clampDate(dateOf(current.input.value||current.input.min),current.input);shownMonth=firstOf(focusDate);
    panel.querySelector('h3').textContent='Choose '+labels[field].toLowerCase();
    current.button.setAttribute('aria-expanded','true');panel.hidden=false;panel.scrollTop=0;render();
    const viewport=window.visualViewport?.height||window.innerHeight;
    if(viewport-current.button.getBoundingClientRect().bottom<Math.min(305,viewport*.62)){
      current.host.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
    }
    sizeDropdown();mesh.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  }
  function close(focus=false){
    if(!current)return;
    const {button}=current;current=null;panel.hidden=true;button.setAttribute('aria-expanded','false');
    if(focus)button.focus({preventScroll:true});
  }
  function browse(d,focus=false){
    focusDate=clampDate(d,current.input);shownMonth=firstOf(focusDate);render(focus);
  }
  month.addEventListener('change',()=>browse(jump(focusDate,shownMonth.getFullYear(),Number(month.value))));
  year.addEventListener('change',()=>browse(jump(focusDate,Number(year.value),shownMonth.getMonth())));
  panel.addEventListener('click',e=>{
    if(e.target.closest('[data-close]')){close(true);return;}
    const arrow=e.target.closest('[data-month]');
    if(arrow){browse(nextMonth(focusDate,Number(arrow.dataset.month)));if(arrow.disabled)mesh.querySelector('[tabindex="0"]')?.focus({preventScroll:true});}
    const day=e.target.closest('[data-date]');
    if(day&&!day.disabled){
      current.input.value=day.dataset.date;
      current.input.dispatchEvent(new Event('change',{bubbles:true}));sync();close(true);
    }
  });
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return;}
    const b=e.target.closest('[data-date]');if(!b)return;
    const d=dateOf(b.dataset.date);
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-((d.getDay()+6)%7),End:6-(d.getDay()+6)%7};
    const q=e.key==='PageUp'?nextMonth(d,-1):e.key==='PageDown'?nextMonth(d,1):e.key in delta?advance(d,delta[e.key]):null;
    if(q){e.preventDefault();browse(q,true);}
  });
  document.addEventListener('pointerdown',e=>{if(current&&!current.host.contains(e.target))close();});
  document.addEventListener('focusin',e=>{if(current&&!current.host.contains(e.target))close();});
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule);
  sync();return {sync,control:name=>controls.get(name)?.button};
}
