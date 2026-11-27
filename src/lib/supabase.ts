import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://azdbeijixoihiswcjozq.supabase.co';

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.trim() !== '' &&
  supabaseUrl !== 'https://your-project.supabase.co' &&
  !supabaseUrl.includes('your-project')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Helper to bypass Supabase / PostgREST's default max-rows constraint (1000 items).
 * Runs parallel chunked queries via .range() if count is known, or falls back to sequential pagination.
 */
export async function fetchAllRows<T = any>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>,
  countQuery?: () => PromiseLike<{ count: number | null; error: any }>,
  pageSize = 1000
): Promise<T[]> {
  let totalCount: number | null = null;

  if (countQuery) {
    try {
      const { count, error } = await countQuery();
      if (!error && typeof count === 'number') {
        totalCount = count;
      }
    } catch (err) {
      console.warn('[fetchAllRows] Count query failed, falling back to sequential chunking:', err);
    }
  }

  // Fast path: Parallel batching when total count is available
  if (totalCount !== null && totalCount > 0) {
    const totalPages = Math.ceil(totalCount / pageSize);
    const promises: PromiseLike<{ data: T[] | null; error: any }>[] = [];

    for (let i = 0; i < totalPages; i++) {
      const from = i * pageSize;
      const to = from + pageSize - 1;
      promises.push(fetchPage(from, to));
    }

    const results = await Promise.all(promises);
    let allData: T[] = [];
    for (const res of results) {
      if (res.error) throw res.error;
      if (res.data) allData = allData.concat(res.data);
    }
    return allData;
  }

  // Fallback: Sequential batching until no more records
  let allData: T[] = [];
  let from = 0;
  while (true) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    allData = allData.concat(data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return allData;
}
