const $=s=>document.querySelector(s);
function icon(button,name,title){
  button.innerHTML=icons[name];
  if(title) button.title=title;
  if(button.title) button.setAttribute('aria-label',button.title);
}
document.querySelectorAll('[data-icon]').forEach(b=>icon(b,b.dataset.icon));
const tools={
 'btn-autolabels':['tags','Anatomical labels'],
 'btn-planes':['scan-line','Section planes'],
 separate:['unfold-horizontal','Separate visible systems'],
 'btn-hide':['eye-off','Hide selection'],
 'btn-isolate':['focus','Isolate selection'],
 'btn-fade':['blend','Fade surroundings'],
 'btn-pin':['pin','Pin selection'],
 'btn-undo':['undo-2','Undo dissection'],
 'btn-restore':['refresh-ccw','Restore hidden parts'],
 'btn-reset':['expand','Fit body']
};
for(const [id,params] of Object.entries(tools)){
 const b=$('#'+id);
 icon(b,...params);
 $('.toolbar').append(b);
}
$('#btn-hide').before($('.tsep'));
$('#help').onclick=()=>$('#guide').showModal();
document.addEventListener('click',e=>{
 if(!e.target.closest('summary'))document.querySelectorAll('header details').forEach(d=>d.open=false);
 if(!e.target.closest('.finder'))$('#search-results').style.display='none';
});
function immersive(on){
 document.body.classList.toggle('clean',on);
 icon($('#immersive'),on?'minimize':'maximize',on?'Exit immersive mode':'Immersive mode');
 window.dispatchEvent(new Event('resize'));
}
$('#immersive').onclick=()=>immersive(!document.body.classList.contains('clean'));
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){immersive(false);$('#search-results').style.display='none'}
 if(e.key==='/'&&!e.target.matches('input,textarea')){e.preventDefault();$('#search-input').focus()}
});
$('#collapse').onclick=()=>document.body.classList.add('collapsed');
$('#expand').onclick=()=>document.body.classList.remove('collapsed');
if(innerWidth<840)$('#collapse').click();
function separateSystems(on){
 $('#separate').classList.toggle('active',on);
 studio.spread(on);
}
function setupStudio(systems,ensure,chips){
 const slider=$('#skin-slider');
 let current;
 function select(sys){
   current=sys;
   systems.forEach(s=>s.btn?.classList.toggle('current',s===sys));
   $('#which').textContent=sys.label+' opacity';
   slider.value=sys.opacity;
   $('#skin-op-val').textContent=Math.round(sys.opacity*100)+'%';
   $('#fascia').hidden=sys.id!=='muscular';
   $('.vessel-bar').hidden=sys.id!=='cardiovascular';
 }
 const titles=['Skeletal','Joints','Muscular','Cardiovascular','Lymphatic','Nervous','Respiratory','Digestive','Urogenital','Integumentary'];
 for(const i of [2,0,3,5,6,7,4,8,1,9]){
   const sys=systems[i];
   sys.label=titles[i];
   const row=sys.btn=document.createElement('div');
   row.className='chip';
   row.innerHTML='<button><img alt="" src="'+sys.id+'.png">'+sys.label+'</button><button>'+icons.eye+icons['eye-off']+'</button>';
   row.lastChild.setAttribute('aria-label','Toggle '+sys.label);
   row.lastChild.onclick=()=>{select(sys);ensure(sys,!sys.visible)};
   row.firstChild.onclick=()=>{select(sys);if(!sys.visible)ensure(sys,true)};
   chips.append(row);
   ensure(sys,sys.visible);
 }
 select(systems[2]);
 slider.oninput=()=>{
   current.opacity=Number(slider.value);
   if(!current.visible)ensure(current,true);
   setSystemOpacity(current.id,current.opacity);
   $('#skin-op-val').textContent=Math.round(current.opacity*100)+'%';
 };
 $('#fascia input').onchange=e=>studio.fascia(e.target.checked);
 document.querySelectorAll('.vbtn').forEach(b=>b.onclick=()=>{
   document.querySelectorAll('.vbtn').forEach(v=>v.classList.toggle('active',v===b));
   setVesselFilter(b.dataset.v);
 });
 $('#quality').onchange=e=>studio.quality(Number(e.target.value));
 $('#separate').onclick=()=>{
   if(systems.filter(s=>s.visible).length<2){feedback('Show at least two systems to separate them');return}
   separateSystems(!$('#separate').classList.contains('active'));
 };
 let playing=false,speed=1;
 $('#rotate').onclick=()=>{
   playing=!playing;studio.rotate(playing?speed:0);
   icon($('#rotate'),playing?'pause':'rotate-3d',playing?'Pause rotation':'Auto-rotate');
   $('#speed').hidden=!playing;
 };
 $('#speed').onclick=()=>{
   speed=speed===2?.5:speed*2;
   $('#speed').textContent=speed+'×';studio.rotate(speed);
 };
 $('#view').onchange=e=>studio.view(e.target.value);
 $('#home').onclick=()=>{
   if(playing)$('#rotate').click();
   separateSystems(false);
   $('#view').value='Torso';studio.view('Torso');
 };
 $('#minus').onclick=()=>studio.view(1.22);
 $('#plus').onclick=()=>studio.view(.82);
}

let noticeTimer;
function feedback(text){
 let note=$('#feedback');
 if(!note){
   note=document.createElement('div');
   note.id='feedback';note.className='glass';note.role='status';
   $('#atlas').append(note);
 }
 note.textContent=text;note.hidden=false;
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>note.hidden=true,2400);
}
$('.toolbar').addEventListener('click',e=>{
 if(e.target.closest('#btn-hide,#btn-isolate,#btn-pin,#btn-fade')&&!$('#live-card.open')){
   feedback('Select a structure first');
   e.stopPropagation();
 }
},true);
