import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, MailPlus, Plus, Share2, Users } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { useAuth } from "../../context/AuthContext";
import { listTrackedSubscriptions } from "../../services/subscriptionService";
import {
  acceptHouseholdInvite,
  createHousehold,
  createHouseholdInvite,
  deleteSharedSubscription,
  listMyHousehold,
  listSharedSubscriptions,
  shareSubscription,
  type Household,
  type HouseholdInvite,
  type HouseholdMember,
  type SharedSubscription,
} from "../../services/financeService";
import type { TrackedSubscription } from "../../types";

const factors = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0 };
const money = (amount: number, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);

export function FamilyPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [household, setHousehold] = useState<Household | null>(null);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [invites, setInvites] = useState<HouseholdInvite[]>([]);
  const [shares, setShares] = useState<SharedSubscription[]>([]);
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [name, setName] = useState("My household");
  const [email, setEmail] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [family, ownSubscriptions] = await Promise.all([listMyHousehold(), listTrackedSubscriptions()]);
      setHousehold(family.household);
      setMembers(family.members);
      setInvites(family.invites);
      setSubscriptions(ownSubscriptions);
      if (family.household) setShares(await listSharedSubscriptions(family.household.id));
      else setShares([]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load household data.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const token = searchParams.get("invite");
    if (!token) return;
    let active = true;
    setBusy(true);
    setError("");
    acceptHouseholdInvite(token)
      .then(async () => {
        if (!active) return;
        setMessage("Invitation accepted. This household is now connected to your account.");
        setSearchParams({}, { replace: true });
        await refresh();
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to accept this invitation.");
      })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [searchParams, setSearchParams, refresh]);

  const isOwner = Boolean(household && user?.id === household.owner_id);

  async function handleCreate() {
    setBusy(true); setError(""); setMessage("");
    try {
      await createHousehold(name);
      setMessage("Your household has been created.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to create household."); }
    finally { setBusy(false); }
  }

  async function handleInvite() {
    if (!household) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const token = await createHouseholdInvite(household, email);
      setInviteLink(window.location.origin + "/app/family?invite=" + encodeURIComponent(token));
      setEmail("");
      setMessage("Invite created. Copy the secure link and send it to the invited person.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to create invite."); }
    finally { setBusy(false); }
  }

  async function handleShare(subscription: TrackedSubscription) {
    if (!household) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await shareSubscription(household.id, subscription);
      setMessage(subscription.name + " is now shared with your household.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to share this subscription."); }
    finally { setBusy(false); }
  }

  async function handleRemoveShare(id: string) {
    setBusy(true); setError("");
    try { await deleteSharedSubscription(id); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to remove the shared item."); }
    finally { setBusy(false); }
  }

  const pendingInvites = invites.filter((invite) => !invite.accepted_at && new Date(invite.expires_at).getTime() > Date.now());

  return (
    <>
      <PageHeader title="Family sharing" description="Create a household, invite people by email and share only the subscriptions you choose." />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#cbded0] bg-[#eff7f0] px-4 py-3 text-sm text-[#24543a]">{message}</p>}
      {inviteLink && <Panel title="Your invitation link" className="mb-6">
        <p className="mb-3 text-xs leading-5 text-ink-2">The invitation is limited to the email address you entered and expires after seven days. The link contains a one-time token; send it privately.</p>
        <div className="flex flex-col gap-2 sm:flex-row"><input readOnly value={inviteLink} className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-white px-3 text-xs text-ink" /><button type="button" onClick={() => void navigator.clipboard.writeText(inviteLink)} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#203c30] px-4 text-xs font-semibold text-white"><Copy className="size-3.5" /> Copy link</button></div>
      </Panel>}
      {loading ? <Panel><p className="text-sm text-ink-3">Loading family settings…</p></Panel> : !household ? (
        <Panel title="Create a household" description="One household can be linked to your account.">
          <div className="max-w-xl"><label className="block text-[13px] font-medium text-ink">Household name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" placeholder="The Martin household" /></label><button type="button" disabled={busy || !name.trim()} onClick={() => void handleCreate()} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#203c30] px-4 text-sm font-semibold text-white disabled:opacity-40"><Plus className="size-4" /> Create household</button></div>
        </Panel>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Household</p><p className="mt-1 truncate text-lg font-semibold text-ink">{household.name}</p></div>
            <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Visible members</p><p className="mt-1 text-2xl font-semibold text-ink">{isOwner ? members.length : 1}</p></div>
            <div className="rounded-xl border border-line bg-white/70 p-4"><p className="text-xs text-ink-3">Shared subscriptions</p><p className="mt-1 text-2xl font-semibold text-ink">{shares.length}</p></div>
          </div>
          {isOwner && <Panel title="Invite someone" description="The invited account must use the exact email address entered here.">
            <div className="flex flex-col gap-2 sm:flex-row"><label className="min-w-0 flex-1"><span className="sr-only">Email address</span><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" /></label><button type="button" onClick={() => void handleInvite()} disabled={busy || !email.includes("@")} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#203c30] px-4 text-sm font-semibold text-white disabled:opacity-40"><MailPlus className="size-4" /> Create invite</button></div>
            {pendingInvites.length > 0 && <div className="mt-4 border-t border-line pt-3"><p className="mb-2 text-xs font-semibold text-ink">Pending invitations</p><ul className="space-y-2">{pendingInvites.map((invite) => <li key={invite.id} className="flex items-center justify-between gap-3 text-xs text-ink-2"><span className="truncate">{invite.invite_email}</span><span className="shrink-0 text-ink-3">Expires {new Date(invite.expires_at).toLocaleDateString("en-GB")}</span></li>)}</ul></div>}
          </Panel>}
          {isOwner && <Panel title="Members" className="mt-6" flush>
            <ul className="divide-y divide-line">{members.map((member) => <li key={member.id} className="flex items-center gap-3 px-4 py-3 sm:px-5"><span className="inline-grid size-9 place-items-center rounded-full bg-[#e8f1eb] text-[#315d43]"><Users className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{member.invite_email}</p><p className="text-xs text-ink-3">{member.role === "owner" ? "Owner" : member.user_id ? "Member" : "Invitation pending"}</p></div>{member.user_id && <Check className="size-4 text-[#2a7b51]" />}</li>)}</ul>
          </Panel>}
          <Panel title="Subscriptions shared with this household" description="Members see only the snapshots intentionally shared here." className="mt-6" flush>
            {shares.length === 0 ? <p className="px-5 py-10 text-center text-sm text-ink-3">Nothing has been shared yet.</p> : <ul className="divide-y divide-line">{shares.map((share) => <li key={share.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"><span className="inline-grid size-9 place-items-center rounded-xl bg-[#edf3ee] text-[#315d43]"><Share2 className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{share.service_name}</p><p className="text-xs text-ink-3">Shared by {share.member_name} · {share.billing_cycle}</p></div><p className="text-sm font-semibold tabular-nums text-ink">{money(share.amount, share.currency)}</p>{share.created_by === user?.id && <button type="button" onClick={() => void handleRemoveShare(share.id)} disabled={busy} className="rounded-full px-3 py-2 text-xs text-red-600 hover:bg-red-50">Remove</button>}</li>)}</ul>}
          </Panel>
          <Panel title="Share one of your subscriptions" description="Sharing sends a snapshot of the service, amount and renewal date. Later changes are not synced automatically." className="mt-6" flush>
            {subscriptions.length === 0 ? <p className="px-5 py-8 text-sm text-ink-3">Add a subscription first.</p> : <ul className="divide-y divide-line">{subscriptions.map((sub) => {
              const alreadyShared = shares.some((share) => share.source_subscription_id === sub.id && share.created_by === user?.id);
              return <li key={sub.id} className="flex items-center gap-3 px-4 py-3 sm:px-5"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{sub.name}</p><p className="text-xs text-ink-3">{money(sub.amount * factors[sub.frequency], sub.currency)} monthly equivalent</p></div><button type="button" disabled={busy || alreadyShared} onClick={() => void handleShare(sub)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-semibold text-ink disabled:opacity-40">{alreadyShared ? <><Check className="size-3.5" /> Shared</> : <><Link2 className="size-3.5" /> Share</>}</button></li>;
            })}</ul>}
          </Panel>
        </>
      )}
    </>
  );
}
