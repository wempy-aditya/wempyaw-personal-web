import { json } from '@sveltejs/kit';
import { asc } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { testimonials } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/require-admin';
import { requireAdminOrToken } from '$lib/server/require-api-admin';
import type { RequestHandler } from './$types';
const now = () => new Date().toISOString().slice(0,23).replace('T',' ');
function payload(x: unknown) { if (!x || typeof x !== 'object') return null; const v=x as Record<string,unknown>; if(typeof v.authorName!=='string'||!v.authorName.trim()||typeof v.body!=='string'||!v.body.trim()) return null; return {authorName:v.authorName.trim(),body:v.body.trim(),avatarPath:typeof v.avatarPath==='string'&&v.avatarPath.trim()?v.avatarPath.trim():null,published:v.published!==false}; }
export const GET: RequestHandler=async({ request, cookies})=>{await requireAdminOrToken({ cookies, request });if(!db)return json({error:'Database unavailable'},{status:503});return json({data:await db.select().from(testimonials).orderBy(asc(testimonials.id))});};
export const POST: RequestHandler=async({request,cookies})=>{await requireAdminOrToken({ cookies, request });if(!db)return json({error:'Database unavailable'},{status:503});const data=payload(await request.json().catch(()=>null));if(!data)return json({error:'authorName dan body wajib valid'},{status:400});const t=now();await db.insert(testimonials).values({...data,createdAt:t,updatedAt:t});return json({ok:true},{status:201});};
