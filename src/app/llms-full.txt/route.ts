import { buildLlmsFullTxt } from '@/lib/llms';

// Same 5-minute ISR as sitemap.ts: new blogs/cities from admin appear automatically
export const revalidate = 300;

export async function GET() {
  const body = await buildLlmsFullTxt();
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
