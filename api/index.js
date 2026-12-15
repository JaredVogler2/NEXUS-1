import {run,ask,graph,catalog,entityDetails,findPath,searchEntities,fleetOverview,aircraftJobs} from '../engine.js';import {tables} from '../data.js';
export function route(url){const u=new URL(url,'http://localhost'),q=u.searchParams,p=q.get('route')||u.pathname.replace(/^\/api\//,'');const opts={scope:q.get('scope')||'',direction:q.get('direction')||'both',relation:q.get('relation')||'',openOnly:q.get('open')==='1',kind:q.get('kind')||'',limit:Number(q.get('limit')||60)};
if(p==='catalog')return catalog;
if(p==='ask')return ask(q.get('q')||'');
if(p==='graph')return graph(q.get('id')||'AC-101-J500',Number(q.get('depth')||1),opts);
if(p==='path')return findPath(q.get('from'),q.get('to'),opts);
if(p==='entity')return entityDetails(q.get('id'));
if(p==='search')return searchEntities(q.get('q')||'',q.get('type')||'');
if(p==='fleet')return fleetOverview();
if(p==='jobs')return aircraftJobs(q.get('aircraft'));
if(p.startsWith('domain/'))return run(p.split('/')[1]);
if(p==='summary')return {aircraft:tables.aircraft.length,jobs:tables.jobs.length,parts:tables.parts.length,people:tables.people.length,edges:tables.jobs.reduce((s,j)=>s+j.predecessors.length,0),materials:tables.jobs.reduce((s,j)=>s+j.materials.length,0)};
throw Error('Unknown API route: '+p)}
export default function handler(req,res){try{return res.json(route(req.url))}catch(e){return res.status(400).json({error:e.message})}}
