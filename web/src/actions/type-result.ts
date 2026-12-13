'use server';

import { getDb } from '@/db';
import { validId } from '@/lib/helpers';

export type TypeResultReport = {
  id: string;
  timestamp: number;
  typeCode: string;
  typeDetail: string | null;
};

// One saved result from types.drelijah.org, by its result number. The row
// holds no name or contact details.
export async function getTypeResult(
  id: string
): Promise<TypeResultReport | undefined> {
  const normalizedId = id.toLowerCase();
  if (!validId(normalizedId)) return undefined;
  const db = await getDb();
  const row = await db
    .prepare(
      'SELECT id, type_code, type_detail, created_at FROM type_results WHERE id = ?'
    )
    .bind(normalizedId)
    .first<{
      id: string;
      type_code: string;
      type_detail: string | null;
      created_at: string;
    }>();
  if (!row) return undefined;
  return {
    id: row.id,
    // D1 stores CURRENT_TIMESTAMP as "YYYY-MM-DD HH:MM:SS" in UTC.
    timestamp: Date.parse(row.created_at.replace(' ', 'T') + 'Z'),
    typeCode: row.type_code,
    typeDetail: row.type_detail
  };
}
