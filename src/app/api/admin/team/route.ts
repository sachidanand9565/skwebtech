import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createTeamMember, deleteTeamMember, getTeamMembers, updateTeamMember } from '@/lib/db';
import { verifySessionToken } from '@/lib/session';
import { TeamMember } from '@/data/team';

async function checkAuth(req: NextRequest) {
  const token = req.cookies.get('sk_admin_session')?.value;
  return await verifySessionToken(token);
}

// next/image throws on hosts missing from next.config.js, which would break
// the whole About page — so only accept images the site can actually render.
function isAllowedImage(image: string): boolean {
  if (image === '') return true;
  if (/^\/(?![\/\\])/.test(image)) return true;
  try {
    const { protocol, hostname } = new URL(image);
    return (
      protocol === 'https:' &&
      (hostname === 'images.unsplash.com' || hostname.endsWith('.public.blob.vercel-storage.com'))
    );
  } catch {
    return false;
  }
}

function parseMember(body: any): { data: Omit<TeamMember, 'id'> } | { error: string } {
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const name = text(body?.name);
  const position = text(body?.position);
  const image = text(body?.image);
  const sortOrder = Number(body?.sortOrder ?? 0);

  if (!name || !position) return { error: 'Name and position are required' };
  if (name.length > 100 || position.length > 100) return { error: 'Name and position must be under 100 characters' };
  if (image.length > 500 || !isAllowedImage(image)) {
    return { error: 'Please upload the photo instead of pasting a link from another website' };
  }
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
    return { error: 'Display order must be a whole number from 0 to 9999' };
  }
  return { data: { name, position, image, sortOrder } };
}

export async function GET(req: NextRequest) {
  if (!(await checkAuth(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json(await getTeamMembers());
  } catch (error) {
    console.error('Error loading team members:', error);
    return NextResponse.json({ error: 'Failed to load team members' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const parsed = parseMember(await req.json());
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const member: TeamMember = { id: crypto.randomUUID(), ...parsed.data };
    await createTeamMember(member);
    revalidatePath('/about');
    return NextResponse.json({ success: true, member });
  } catch (error) {
    console.error('Error creating team member:', error);
    return NextResponse.json({ error: 'Failed to add team member' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!(await checkAuth(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = parseMember(body);
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const member: TeamMember = { id: String(body.id ?? ''), ...parsed.data };
    if (!(await updateTeamMember(member))) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 });
    }
    revalidatePath('/about');
    return NextResponse.json({ success: true, member });
  } catch (error) {
    console.error('Error updating team member:', error);
    return NextResponse.json({ error: 'Failed to update team member' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await checkAuth(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id } = await req.json();
    if (!(await deleteTeamMember(String(id ?? '')))) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 });
    }
    revalidatePath('/about');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting team member:', error);
    return NextResponse.json({ error: 'Failed to delete team member' }, { status: 500 });
  }
}
