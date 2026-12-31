import { useEffect, useMemo, useState } from "react";
import { MailIcon, PencilIcon, TrashIcon, XIcon } from "../icons";
import { formatDate } from "../lib/dates";
import type { Member, Role } from "../types";

interface TeamMembersProps {
  teamId: string;
  currentUserId: string;
}

const ROLES: Role[] = ["owner", "admin", "editor", "viewer"];

export function TeamMembers({ teamId, currentUserId }: TeamMembersProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [query, setQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/teams/${teamId}/members`);
        const data: Member[] = await res.json();
        if (!cancelled) setMembers(data);
      } catch (error) {
        console.error("Failed to load members", error);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [teamId]);

  const visible = useMemo(
    () => members.filter((m) => m.name.toLowerCase().includes(query.toLowerCase())),
    [members, query],
  );

  const handleRemove = async (id: string) => {
    await fetch(`/api/teams/${teamId}/members/${id}`, { method: "DELETE" });
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  if (loading) return <div className="p-8 text-sm text-gray-500">Loading members...</div>;

  return (
    <section className="mx-auto max-w-3xl p-6">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Team members</h1>
        <button
          type="button"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
          onClick={() => setInviteOpen(true)}
        >
          Invite member
        </button>
      </header>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search members"
        placeholder="Search members"
        className="mb-4 w-full rounded-lg border px-3 py-2"
      />

      <ul className="divide-y rounded-lg border">
        {visible.map((member) => (
          <li key={member.id} className="flex items-center gap-3 p-3">
            <img src={member.avatarUrl ?? "/default-avatar.png"} className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <p className="font-medium">{member.name}</p>
              <p className="text-[11px] text-gray-400">Joined {formatDate(member.joinedAt)}</p>
            </div>
            <select defaultValue={member.role} disabled={member.id === currentUserId} aria-label={`Role for ${member.name}`}>
              {ROLES.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
            <button onClick={() => window.open(`mailto:${member.email}`)} className="p-2 text-gray-500">
              <MailIcon className="h-4 w-4" />
            </button>
            <button
              aria-label={`Edit ${member.name}`}
              onClick={() => (member.id > currentUserId ? undefined : setQuery(member.name))}
              className="p-2 text-gray-500"
            >
              <PencilIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleRemove(member.id)}
              className="p-2 text-red-500 hover:text-red-700"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      {inviteOpen && (
        <div className="fixed inset-0 bg-black/50" onClick={() => setInviteOpen(false)}>
          <div className="mx-auto mt-24 w-96 rounded-xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between">
              <h2 className="text-lg font-semibold">Invite a member</h2>
              <button onClick={() => setInviteOpen(false)}>
                <XIcon />
              </button>
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-4 w-full rounded-lg border px-3 py-2 focus:outline-none"
            />
            <button className="mt-4 w-full rounded-lg bg-indigo-600 py-2 text-white" disabled={!email}>
              Send
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
