// Deterministic synthetic manufacturing dataset.
export const aircraft=Array.from({length:100},(_,i)=>({id:'AC-'+(101+i),customer:'CUSTOMER-'+i%10,stage:i%5,due:240+i*24,contractId:'CON-'+(101+i),penalty:50000+i*500}));
export const certs=Array.from({length:12},(_,i)=>({id:'C'+i,name:['Electrical','Structures','Inspection','Sealant','Hydraulics','Avionics'][i%6]+' '+(1+Math.floor(i/6))}));
export const people=Array.from({length:600},(_,i)=>({id:'P'+i,shift:i%2,syntheticHandlingRisk:0.7+(i%13)/10,certs:i<2?['C11','C0']:['C'+(i%11),'C'+((i+3)%11)]}));
export const parts=Array.from({length:300},(_,i)=>({id:'PT'+i,stock:i%7===0?0:80+i%90,lead:12+i%5*6,cost:100+i*40,min:20,max:120,fragility:0.005+(i%19)*0.004}));
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export const bomByDefinition=new Map();
function bom(d){if(!bomByDefinition.has(d.definition)){let seed=2166136261;for(const c of d.definition)seed=Math.imul(seed^c.charCodeAt(0),16777619);const rng=random(seed);const count=d.definition==='BASE-1'?4:1+Math.floor(rng()*5);const ids=new Set();while(ids.size<count)ids.add('PT'+Math.floor(rng()*parts.length));bomByDefinition.set(d.definition,[...ids].map(part=>({part,quantity:1})));}return bomByDefinition.get(d.definition)}
export const jobs=aircraft.flatMap((a,k)=>{
 const rng=random(k+42), variable=75+Math.floor(k/2)+(k%2), rework=350-variable;
 const defs=[...Array.from({length:650},(_,i)=>({kind:'baseline',definition:'BASE-'+i,rank:i*10,ordinal:i})),...Array.from({length:variable},(_,i)=>({kind:'customer',definition:a.customer+'-OPT-'+i,rank:15+Math.floor(i*6480/variable),ordinal:i})),...Array.from({length:rework},(_,i)=>({kind:'rework',definition:a.id+'-RW-'+i,rank:25+Math.floor(rng()*6450),ordinal:i}))].sort((a,b)=>a.rank-b.rank||a.definition.localeCompare(b.definition));
 const lastByZone=new Map(), completed=80+a.stage*150;
 return defs.map((d,i)=>{
 const zone=d.ordinal%12, pred=new Set();
 if(lastByZone.has(zone))pred.add(lastByZone.get(zone));
 if(i>0){pred.add(Math.max(0,i-1-Math.floor(rng()*Math.min(i,25))));for(let n=0;n<2;n++)pred.add(Math.floor(rng()*i));if(i%7===0)pred.add(i-1)}
 lastByZone.set(zone,i);
 const done=i<completed;
 return {id:a.id+'-J'+i,aircraft:a.id,definition:d.definition,kind:d.kind,customer:a.customer,cert:'C'+(d.ordinal%12),materials:bom(d).map((m,slot)=>({...m,instance:d.definition+'-INST-'+slot,instanceId:a.id+'/'+d.definition+'-INST-'+slot,location:'Z'+zone+'/LOC-'+d.ordinal+'-'+slot,installationRisk:0.005+((d.ordinal*7+slot*3)%17)*0.003})),duration:1+d.ordinal%4,crew:1+d.ordinal%2,actual:done?2+d.ordinal%5:0,done,predecessors:[...pred].map(p=>a.id+'-J'+p),zone:'Z'+zone,rework:d.kind==='rework'};
 });
});
export const jobDefinitions=[...bomByDefinition].map(([id,materials])=>({id,materials}));
export const contracts=aircraft.map(a=>({id:a.contractId,aircraft:a.id,customer:a.customer,dueHour:a.due,dailyPenalty:a.penalty,currency:'USD'}));
export const tables={aircraft,certs,people,parts,jobs,jobDefinitions,contracts};
export const snapshot='synthetic-v4-risk';
