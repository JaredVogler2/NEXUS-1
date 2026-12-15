import {route} from '../routes.js';
export default function handler(req,res){try{res.setHeader('Cache-Control','no-store');return res.json(route(new URL(req.url,'http://localhost')))}catch(e){return res.status(e.status||400).json({error:e.message})}}
