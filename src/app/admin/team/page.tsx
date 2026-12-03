'use client';

import { useState, useEffect } from 'react';
import { Users, Plus, Trash2, AlertCircle, X, Edit2, Upload } from 'lucide-react';
import { TeamMember, initials } from '@/data/team';

const byOrder = (a: TeamMember, b: TeamMember) => a.sortOrder - b.sortOrder;
const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-white/5 bg-slate-950 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-sm font-medium';
const labelClass = 'text-slate-400 text-xs font-semibold uppercase tracking-wider block';

function Photo({ name, image, className }: { name: string; image: string; className: string }) {
  return (
    <div className={`rounded-full overflow-hidden bg-slate-950 border border-white/5 flex items-center justify-center flex-shrink-0 ${className}`}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={name} className="object-cover object-top w-full h-full" />
      ) : (
        <span className="text-slate-400 font-heading font-bold">{initials(name)}</span>
      )}
    </div>
  );
}

export default function AdminTeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [image, setImage] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/team');
        if (res.ok) setMembers(await res.json());
        else setError('Failed to load team members');
      } catch {
        setError('Connection failed');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const openForm = (member: TeamMember | null) => {
    const nextOrder = members.reduce((max, m) => Math.max(max, m.sortOrder), 0) + 1;
    setEditing(member);
    setName(member?.name ?? '');
    setPosition(member?.position ?? '');
    setImage(member?.image ?? '');
    setSortOrder(String(member?.sortOrder ?? nextOrder));
    setFormError('');
    setIsOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setFormError('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok) setImage(data.url);
      else setFormError(data.error || 'Upload failed');
    } catch {
      setFormError('Upload failed. Please try a smaller image.');
    } finally {
      setIsUploading(false);
      input.value = ''; // so picking the same file again still works
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    try {
      const res = await fetch('/api/admin/team', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editing?.id, name, position, image, sortOrder: Number(sortOrder) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMembers((prev) =>
          [...prev.filter((m) => m.id !== data.member.id), data.member as TeamMember].sort(byOrder)
        );
        setIsOpen(false);
      } else {
        setFormError(data.error || 'Could not save');
      }
    } catch {
      setFormError('Server connection error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (member: TeamMember) => {
    if (!confirm(`Remove ${member.name} from the team?`)) return;
    setError('');
    try {
      const res = await fetch('/api/admin/team', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: member.id }),
      });
      if (res.ok) setMembers((prev) => prev.filter((m) => m.id !== member.id));
      else setError((await res.json()).error || 'Failed to delete team member');
    } catch {
      setError('Connection failed');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-heading text-white tracking-tight">Our Team</h1>
          <p className="text-slate-400 text-sm mt-1">
            These people appear on the About page. The section stays hidden until you add someone.
          </p>
        </div>
        <button
          onClick={() => openForm(null)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/10 self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Add Member</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="p-20 flex items-center justify-center">
          <span className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : members.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {members.map((m) => (
            <div key={m.id} className="bg-slate-900 border border-white/5 rounded-2xl p-4 flex items-center gap-4">
              <Photo name={m.name} image={m.image} className="w-16 h-16" />
              <div className="min-w-0 flex-1">
                <h3 className="font-heading font-bold text-white text-base truncate">{m.name}</h3>
                <p className="text-slate-400 text-xs truncate">{m.position}</p>
                <p className="text-slate-500 text-[11px] mt-1">Order: {m.sortOrder}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openForm(m)}
                  className="p-2 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                  aria-label={`Edit ${m.name}`}
                >
                  <Edit2 size={15} />
                </button>
                <button
                  onClick={() => handleDelete(m)}
                  className="p-2 text-red-400 hover:text-red-300 rounded hover:bg-red-500/5"
                  aria-label={`Delete ${m.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !error && (
          <div className="bg-slate-900 border border-white/5 rounded-2xl p-20 text-center text-slate-500 flex flex-col items-center">
            <Users size={40} className="text-slate-700 mb-3" />
            <p className="font-heading font-semibold text-white">No Team Members Yet</p>
            <p className="text-xs mt-1">Click &quot;Add Member&quot; to add the first person.</p>
          </div>
        )
      )}

      {isOpen && (
        <div className="!mt-0 fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/5 w-full max-w-lg rounded-3xl p-4 sm:p-6 shadow-2xl space-y-5 my-4 sm:my-8">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-white">
                {editing ? 'Edit Team Member' : 'Add Team Member'}
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-500 hover:text-white rounded-lg hover:bg-slate-800"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="flex items-center gap-2 p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs">
                  <AlertCircle size={14} className="flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <span className={labelClass}>Photo</span>
                <div className="flex items-center gap-4">
                  <Photo name={name} image={image} className="w-20 h-20" />
                  <div className="space-y-2">
                    <label className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload size={14} />
                      <span>{isUploading ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={handleUpload}
                        className="sr-only"
                        disabled={isUploading}
                      />
                    </label>
                    {image && (
                      <button
                        type="button"
                        onClick={() => setImage('')}
                        className="block text-xs text-red-400 hover:text-red-300"
                      >
                        Remove photo
                      </button>
                    )}
                    <p className="text-slate-500 text-[11px]">Square photo works best. Without one, initials are shown.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="team-name" className={labelClass}>Name</label>
                <input id="team-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required className={inputClass} />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="team-position" className={labelClass}>Position</label>
                <input
                  id="team-position"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g. Web Developer"
                  maxLength={100}
                  required
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="team-order" className={labelClass}>Display Order (1 = first)</label>
                <input
                  id="team-order"
                  type="number"
                  min={0}
                  max={9999}
                  step={1}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-3 bg-slate-950 border border-white/5 text-slate-400 font-semibold rounded-xl text-sm hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-xl text-sm transition-all"
                >
                  {isSubmitting ? 'Saving...' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
