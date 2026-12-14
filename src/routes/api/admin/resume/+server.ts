import { json } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { resumeEntries } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';
const now = () => new Date().toISOString().slice(0,23).replace('T',' ');
function payload(x: unknown) { if (!x || typeof x !== 'object') return null; const v=x as Record<string,unknown>; if(typeof v.title!=='string'||!v.title.trim()||typeof v.periodLabel!=='string'||typeof v.description!=='string') return null; const type: 'education'|'experience'=v.type==='experience'?'experience':'education'; return {type,title:v.title.trim(),periodLabel:v.periodLabel.trim(),description:v.description.trim(),colorToken:typeof v.colorToken==='string'&&v.colorToken.trim()?v.colorToken.trim():null,sortOrder:Number(v.sortOrder||0)}; }
export const GET: RequestHandler=async({ request, cookies})=>{await requireAdminOrToken({ cookies, request });if(!db)return json({error:'Database unavailable'},{status:503});return json({data:await db.select().from(resumeEntries).orderBy(asc(resumeEntries.sortOrder),asc(resumeEntries.id))});};
export const POST: RequestHandler=async({request,cookies})=>{await requireAdminOrToken({ cookies, request });if(!db)return json({error:'Database unavailable'},{status:503});const data=payload(await request.json().catch(()=>null));if(!data)return json({error:'type, title, periodLabel, description wajib valid'},{status:400});const t=now();await db.insert(resumeEntries).values({...data,createdAt:t,updatedAt:t});return json({ok:true},{status:201});};
