import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) =>
  json({ role: locals.profile?.role ?? null }, { headers: { 'cache-control': 'private, no-store' } });
