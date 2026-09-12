import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';
import { env } from '$env/dynamic/private';

const client = env.DATABASE_URL ? mysql.createPool(env.DATABASE_URL) : null;

export const db = client ? drizzle(client, { schema, mode: 'default' }) : null;
