import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { resumeEntries } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';
const now = () => new Date().toISOString().slice(0,23).replace('T',' ');
function payload(x: unknown) { if (!x || typeof x !== 'object') return null; const v=x as Record<string,unknown>; if(typeof v.title!=='string'||!v.title.trim()||typeof v.periodLabel!=='string'||typeof v.description!=='string') return null; const type: 'education'|'experience'=v.type==='experience'?'experience':'education'; return {type,title:v.title.trim(),periodLabel:v.periodLabel.trim(),description:v.description.trim(),colorToken:typeof v.colorToken==='string'&&v.colorToken.trim()?v.colorToken.trim():null,sortOrder:Number(v.sortOrder||0)}; }
export const PUT: RequestHandler=async({request,cookies,params})=>{await requireAdminOrToken({ cookies, request });if(!db)return json({error:'Database unavailable'},{status:503});const id=Number(params.id),data=payload(await request.json().catch(()=>null));if(!Number.isSafeInteger(id)||id<1||!data)return json({error:'ID atau payload tidak valid'},{status:400});const result=await db.update(resumeEntries).set({...data,updatedAt:now()}).where(eq(resumeEntries.id,id));if(result[0].affectedRows===0)return json({error:'Resume tidak ditemukan'},{status:404});return json({ok:true});};
export const DELETE: RequestHandler=async({ request, cookies,params})=>{await requireAdminOrToken({ cookies, request });if(!db)return json({error:'Database unavailable'},{status:503});const id=Number(params.id);if(!Number.isSafeInteger(id)||id<1)return json({error:'ID tidak valid'},{status:400});const result=await db.delete(resumeEntries).where(eq(resumeEntries.id,id));if(result[0].affectedRows===0)return json({error:'Resume tidak ditemukan'},{status:404});return json({ok:true});};
