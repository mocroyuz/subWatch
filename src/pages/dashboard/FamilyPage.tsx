import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, MailPlus, Plus, Share2, Users } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/ui/PageHeader";
import { Panel } from "../../components/ui/Panel";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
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
const money = (amount: number, currency: string, language: "en" | "fr") => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(amount);

export function FamilyPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const fr = language === "fr";
  const text = (english: string, french: string) => fr ? french : english;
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
      setError(cause instanceof Error ? cause.message : text("Unable to load household data.", "Impossible de charger les données du foyer."));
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
        setMessage(text("Invitation accepted. This household is now connected to your account.", "Invitation acceptée. Ce foyer est maintenant associé à votre compte."));
        setSearchParams({}, { replace: true });
        await refresh();
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : text("Unable to accept this invitation.", "Impossible d’accepter cette invitation."));
      })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [searchParams, setSearchParams, refresh]);

  const isOwner = Boolean(household && user?.id === household.owner_id);

  async function handleCreate() {
    setBusy(true); setError(""); setMessage("");
    try {
      await createHousehold(name);
      setMessage(text("Your household has been created.", "Votre foyer a été créé."));
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : text("Unable to create household.", "Impossible de créer le foyer.")); }
    finally { setBusy(false); }
  }

  async function handleInvite() {
    if (!household) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const token = await createHouseholdInvite(household, email);
      setInviteLink(window.location.origin + "/app/family?invite=" + encodeURIComponent(token));
      setEmail("");
      setMessage(text("Invite created. Copy the secure link and send it to the invited person.", "Invitation créée. Copiez le lien sécurisé et envoyez-le à la personne invitée."));
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : text("Unable to create invite.", "Impossible de créer l’invitation.")); }
    finally { setBusy(false); }
  }

  async function handleShare(subscription: TrackedSubscription) {
    if (!household) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await shareSubscription(household.id, subscription);
      setMessage(subscription.name + (fr ? " est maintenant partagé avec votre foyer." : " is now shared with your household."));
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : text("Unable to share this subscription.", "Impossible de partager cet abonnement.")); }
    finally { setBusy(false); }
  }

  async function handleRemoveShare(id: string) {
    setBusy(true); setError("");
    try { await deleteSharedSubscription(id); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : text("Unable to remove the shared item.", "Impossible de retirer cet élément partagé.")); }
    finally { setBusy(false); }
  }

  const pendingInvites = invites.filter((invite) => !invite.accepted_at && new Date(invite.expires_at).getTime() > Date.now());

  return (
    <>
      <PageHeader title={text("Family sharing", "Partage familial")} description={text("Create a household, invite people by email and share only the subscriptions you choose.", "Créez un foyer, invitez des personnes par e-mail et partagez uniquement les abonnements de votre choix.")} />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#d5d5d5] bg-[#f4f4f4] px-4 py-3 text-sm text-[#333333]">{message}</p>}
      {inviteLink && <Panel title={text("Your invitation link", "Votre lien d’invitation")} className="mb-6">
        <p className="mb-3 text-xs leading-5 text-ink-2">{text("The invitation is limited to the email address you entered and expires after seven days. The link contains a one-time token; send it privately.", "L’invitation est limitée à l’adresse e-mail saisie et expire après sept jours. Le lien contient un jeton à usage unique ; transmettez-le en privé.")}</p>
        <div className="flex flex-col gap-2 sm:flex-row"><input readOnly value={inviteLink} className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-white px-3 text-xs text-ink" /><button type="button" onClick={() => void navigator.clipboard.writeText(inviteLink)} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#171717] px-4 text-xs font-semibold text-white"><Copy className="size-3.5" /> {text("Copy link", "Copier le lien")}</button></div>
      </Panel>}
      {loading ? <Panel><p className="text-sm text-ink-3">{text("Loading family settings…", "Chargement des paramètres du foyer…")}</p></Panel> : !household ? (
        <Panel title={text("Create a household", "Créer un foyer")} description={text("One household can be linked to your account.", "Un seul foyer peut être associé à votre compte.")}>
          <div className="max-w-xl"><label className="block text-[13px] font-medium text-ink">{text("Household name", "Nom du foyer")}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm" placeholder={text("The Martin household", "Le foyer Martin")} /></label><button type="button" disabled={busy || !name.trim()} onClick={() => void handleCreate()} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-4 text-sm font-semibold text-white disabled:opacity-40"><Plus className="size-4" /> {text("Create household", "Créer le foyer")}</button></div>
        </Panel>
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <div className="flex min-h-[108px] flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5">
              <p className="text-[11px] font-medium text-ink-3">{text("Household", "Foyer")}</p>
              <p className="truncate text-[18px] font-semibold tracking-[-.03em] text-ink">{household.name}</p>
            </div>
            <div className="flex min-h-[108px] flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5">
              <p className="text-[11px] font-medium text-ink-3">{text("Visible members", "Membres visibles")}</p>
              <p className="text-[26px] font-semibold leading-tight tracking-[-.04em] tabular-nums text-ink">{isOwner ? members.length : 1}</p>
            </div>
            <div className="flex min-h-[108px] flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5">
              <p className="text-[11px] font-medium text-ink-3">{text("Shared subscriptions", "Abonnements partagés")}</p>
              <p className="text-[26px] font-semibold leading-tight tracking-[-.04em] tabular-nums text-ink">{shares.length}</p>
            </div>
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)]">
            <div className="space-y-5">
              {isOwner && <Panel title={text("Invite someone", "Inviter une personne")} description={text("Invite a person by email. They can only see subscriptions you choose to share.", "Invitez une personne par e-mail. Elle ne pourra voir que les abonnements que vous choisissez de partager.")}>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">{text("Email address", "Adresse e-mail")}</span>
                    <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm outline-none transition focus:border-[#777777] focus:ring-2 focus:ring-[#171717]/10" />
                  </label>
                  <button type="button" onClick={() => void handleInvite()} disabled={busy || !email.includes("@")} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#171717] px-4 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:opacity-40">
                    <MailPlus className="size-4" /> {text("Create invite", "Créer l’invitation")}
                  </button>
                </div>
                {pendingInvites.length > 0 && <div className="mt-4 border-t border-line pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-3">{text("Pending invitations", "Invitations en attente")}</p>
                  <ul className="space-y-2">{pendingInvites.map((invite) => <li key={invite.id} className="flex items-center justify-between gap-3 text-xs text-ink-2"><span className="truncate">{invite.invite_email}</span><span className="shrink-0 text-ink-3">{text("Expires", "Expire le")} {new Date(invite.expires_at).toLocaleDateString(fr ? "fr-FR" : "en-GB")}</span></li>)}</ul>
                </div>}
              </Panel>}

              {isOwner && <Panel title={text("Members", "Membres")} description={text("People who belong to this household.", "Personnes appartenant à ce foyer.")} flush>
                <ul className="divide-y divide-line">{members.map((member) => <li key={member.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="inline-grid size-9 shrink-0 place-items-center rounded-full bg-[#f1f1f1] text-[#333333]"><Users className="size-4" /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{member.invite_email}</p><p className="text-xs text-ink-3">{member.role === "owner" ? text("Owner", "Propriétaire") : member.user_id ? text("Member", "Membre") : text("Invitation pending", "Invitation en attente")}</p></div>
                  {member.user_id && <Check className="size-4 text-[#444444]" />}
                </li>)}</ul>
              </Panel>}

              <Panel title={text("Share a subscription", "Partager un abonnement")} description={text("Choose which of your subscriptions the household can see.", "Choisissez les abonnements que les membres du foyer pourront voir.")} flush>
                {subscriptions.length === 0 ? <p className="px-5 py-8 text-sm text-ink-3">{text("Add a subscription first.", "Ajoutez d’abord un abonnement.")}</p> : <ul className="divide-y divide-line">{subscriptions.map((sub) => {
                  const alreadyShared = shares.some((share) => share.source_subscription_id === sub.id && share.created_by === user?.id);
                  return <li key={sub.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="inline-grid size-9 shrink-0 place-items-center rounded-xl bg-[#f3f3f3] text-[#333333]"><Link2 className="size-4" /></span>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{sub.name}</p><p className="text-xs text-ink-3">{money(sub.amount * factors[sub.frequency], sub.currency, language)} {text("monthly equivalent", "en équivalent mensuel")}</p></div>
                    <button type="button" disabled={busy || alreadyShared} onClick={() => void handleShare(sub)} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-semibold text-ink transition hover:bg-[#f5f5f5] disabled:opacity-40">
                      {alreadyShared ? <><Check className="size-3.5" /> {text("Shared", "Partagé")}</> : <><Plus className="size-3.5" /> {text("Share", "Partager")}</>}
                    </button>
                  </li>;
                })}</ul>}
              </Panel>
            </div>

            <Panel title={text("Shared with this household", "Partagé avec ce foyer")} description={text("Members see only the snapshots intentionally shared here.", "Les membres ne voient que les informations volontairement partagées ici.")} flush>
              {shares.length === 0 ? <div className="grid justify-items-center px-5 py-14 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-[#f2f2f2] text-ink-2"><Share2 className="size-5" /></span>
                <p className="mt-3 text-sm font-semibold text-ink">{text("Nothing shared yet", "Rien n’est encore partagé")}</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-ink-3">{text("Choose a subscription from the list to make a snapshot visible to your household.", "Choisissez un abonnement dans la liste pour partager un aperçu avec votre foyer.")}</p>
              </div> : <ul className="divide-y divide-line">{shares.map((share) => <li key={share.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <span className="inline-grid size-9 shrink-0 place-items-center rounded-xl bg-[#f3f3f3] text-[#333333]"><Share2 className="size-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{share.service_name}</p><p className="text-xs text-ink-3">{text("Shared by", "Partagé par")} {share.member_name} · {text(({ weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly", one_time: "One-time" } as const)[share.billing_cycle as "weekly" | "monthly" | "quarterly" | "yearly" | "one_time"], ({ weekly: "Hebdomadaire", monthly: "Mensuel", quarterly: "Trimestriel", yearly: "Annuel", one_time: "Unique" } as const)[share.billing_cycle as "weekly" | "monthly" | "quarterly" | "yearly" | "one_time"])}</p></div>
                <div className="text-right"><p className="text-sm font-semibold tabular-nums text-ink">{money(share.amount, share.currency, language)}</p>{share.created_by === user?.id && <button type="button" onClick={() => void handleRemoveShare(share.id)} disabled={busy} className="mt-1 text-[11px] font-medium text-red-600 hover:underline disabled:opacity-40">{text("Remove share", "Retirer le partage")}</button>}</div>
              </li>)}</ul>}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
