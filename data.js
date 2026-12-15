// Deterministic synthetic manufacturing dataset.
export const aircraft=Array.from({length:100},(_,i)=>({id:'AC-'+(101+i),customer:'CUSTOMER-'+i%10,stage:i%5,due:240+i*24,penalty:50000+i*500}));
export const certs=Array.from({length:12},(_,i)=>({id:'C'+i,name:['Electrical','Structures','Inspection','Sealant','Hydraulics','Avionics'][i%6]+' '+(1+Math.floor(i/6))}));
export const people=Array.from({length:600},(_,i)=>({id:'P'+i,shift:i%2,certs:i<2?['C11','C0']:['C'+(i%11),'C'+((i+3)%11)]}));
export const parts=Array.from({length:300},(_,i)=>({id:'PT'+i,stock:i%7===0?0:80+i%90,lead:12+i%5*6,cost:100+i*40,min:20,max:120}));
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export const jobs=aircraft.flatMap((a,k)=>{
 const rng=random(k+42), variable=75+Math.floor(k/2)+(k%2), rework=350-variable;
 const defs=[...Array.from({length:650},(_,i)=>({kind:'baseline',definition:'BASE-'+i,rank:i*10,ordinal:i})),...Array.from({length:variable},(_,i)=>({kind:'customer',definition:a.customer+'-OPT-'+i,rank:15+Math.floor(i*6480/variable),ordinal:i})),...Array.from({length:rework},(_,i)=>({kind:'rework',definition:a.id+'-RW-'+i,rank:25+Math.floor(rng()*6450),ordinal:i}))].sort((a,b)=>a.rank-b.rank||a.definition.localeCompare(b.definition));
 const lastByZone=new Map(), completed=80+a.stage*150;
 return defs.map((d,i)=>{
 const zone=d.ordinal%12, pred=new Set();
 if(lastByZone.has(zone))pred.add(lastByZone.get(zone));
 if(i>0){pred.add(Math.max(0,i-1-Math.floor(rng()*Math.min(i,25)));for(let n=0;n<2;n++)pred.add(Math.floor(rng()*i));if(i%7===0)pred.add(i-1)}
 lastByZone.set(zone,i);
 const done=i<completed;
 return {id:a.id+'-J'+i,aircraft:a.id,definition:d.definition,kind:d.kind,customer:a.customer,cert:'C'+(d.ordinal%12),part:'PT'+(d.ordinal%300),duration:1+d.ordinal%4,crew:1+d.ordinal%2,actual:done?2+d.ordinal%5:0,done,predecessors:[...pred].map(p=>a.id+'-J'+p),zone:'Z'+zone,rework:d.kind==='rework'};
 });
});
export const tables={aircraft,certs,people,parts,jobs};
export const snapshot='synthetic-v2-100k';
