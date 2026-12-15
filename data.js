// Reproducible synthetic relational tables; replace this adapter with approved sources.
export const aircraft=Array.from({length:8},(_,i)=>({id:'AC-'+(101+i),due:120+i*12,penalty:50000+i*5000}));
export const certs=Array.from({length:12},(_,i)=>({id:'C'+i,name:['Electrical','Structures','Inspection','Sealant','Hydraulics','Avionics'][i%6]+' '+(1+Math.floor(i/6))}));
export const people=Array.from({length:60},(_,i)=>({id:'P'+i,shift:i%2,certs:i<2?['C11','C0']:['C'+(i%11),'C'+((i+3)%11)]}));
export const parts=Array.from({length:30},(_,i)=>({id:'PT'+i,stock:i%7===0?0:8+i%9,lead:12+i%5*6,cost:100+i*40,min:2,max:12}));
export const jobs=aircraft.flatMap((a,k)=>Array.from({length:120},(_,i)=>({id:a.id+'-J'+i,aircraft:a.id,cert:'C'+(i%12),part:'PT'+(i%30),duration:1+i%4,crew:1+i%2,actual: i<20?2+i%5:0,done:i<20,predecessors:i<4?[]:[a.id+'-J'+(i-4)],zone:'Z'+i%6,rework:i%17===0})));
export const tables={aircraft,certs,people,parts,jobs};
export const snapshot='synthetic-v1';
