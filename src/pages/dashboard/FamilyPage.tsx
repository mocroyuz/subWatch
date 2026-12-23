import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { SubscriptionLogo } from "../../components/dashboard/subscriptionLogos";
import { ConfirmButton, Dialog, Empty, Field, Headline, Row, Rows, Section, ToolPage, inkButton, inputStyle, lineButton, showDate, useText } from "../../components/tools/kit";
import { useAuth } from "../../context/AuthContext";
import { formatMoney, sumByCurrency } from "../../lib/pro";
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

export function FamilyPage() {
  const { user } = useAuth();
  const { language, text } = useText();
  const [searchParams, setSearchParams] = useSearchParams();
  const [household, setHousehold] = useState<Household | null>(null);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [invites, setInvites] = useState<HouseholdInvite[]>([]);
  const [shares, setShares] = useState<SharedSubscription[]>([]);
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [name, setName] = useState(text("My household", "Mon foyer"));
  const [email, setEmail] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [inviting, setInviting] = useState(false);
  const [copied, setCopied] = useState(false);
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
      setCopied(false);
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : text("Unable to create invite.", "Impossible de créer l’invitation.")); }
    finally { setBusy(false); }
  }

  async function handleShare(subscription: TrackedSubscription) {
    if (!household) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await shareSubscription(household.id, subscription);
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

  const mine = (sub: TrackedSubscription) => shares.find((share) => share.source_subscription_id === sub.id && share.created_by === user?.id);
  /** Shared by someone else, or shared by the user before deleting the subscription. */
  const others = shares.filter((share) => share.created_by !== user?.id || !subscriptions.some((sub) => sub.id === share.source_subscription_id));
  const known = new Set(members.map((member) => member.invite_email.toLowerCase()));
  const waiting = pendingInvites.filter((invite) => !known.has(invite.invite_email.toLowerCase()));
  const initial = (value: string) => <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--cb-well)] text-[16px] font-semibold">{value.charAt(0).toUpperCase()}</span>;
  const logo = (value: string) => <SubscriptionLogo name={value} className="!h-12 !w-12 !rounded-[14px]" />;
  const monthly = (amount: number, currency: string, cycle: keyof typeof factors) => formatMoney(amount * factors[cycle], currency, language);

  return (
    <ToolPage title={text("Family sharing", "Partage familial")} loading={loading} error={error} message={message}
      description={text("One household, and only the subscriptions you choose to show.", "Un foyer, et seulement les abonnements que vous choisissez de montrer.")}
      action={isOwner && <button type="button" onClick={() => { setInviteLink(""); setInviting(true); }} className={inkButton}><Plus size={17} aria-hidden="true" />{text("Invite someone", "Inviter quelqu’un")}</button>}>
      {!household ? (
        <Section title={text("Create your household", "Créez votre foyer")} hint={text("Your account can belong to one household. You will invite the others afterwards.", "Votre compte peut appartenir à un seul foyer. Vous inviterez les autres ensuite.")}>
          <form onSubmit={(event) => { event.preventDefault(); void handleCreate(); }} className="mt-6 grid max-w-[520px] items-end gap-3 sm:grid-cols-[1fr_auto]">
            <Field label={text("Name", "Nom")}><input required value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className={inputStyle} /></Field>
            <button type="submit" disabled={busy || !name.trim()} className={`${inkButton} !h-12`}>{text("Create", "Créer")}</button>
          </form>
        </Section>
      ) : (
        <>
          <Headline label={household.name} value={shares.length ? sumByCurrency(shares.map((share) => ({ amount: share.amount * factors[share.billing_cycle], currency: share.currency })), language) : text("Nothing shared", "Rien de partagé")}
            note={shares.length ? text("shared per month", "partagés par mois") : text("Choose below what your household can see.", "Choisissez ci-dessous ce que votre foyer peut voir.")}
            others={[...(isOwner ? [{ label: text("Members", "Membres"), value: String(members.length) }] : []), { label: text("Subscriptions", "Abonnements"), value: String(shares.length) }]} />

          {others.length > 0 && (
            <Section title={text("Shared with you", "Partagés avec vous")}>
              <Rows>{others.map((share) => (
                <Row key={share.id} leading={logo(share.service_name)} title={share.service_name} meta={share.created_by === user?.id ? text("Shared by you", "Partagé par vous") : text(`Shared by ${share.member_name}`, `Partagé par ${share.member_name}`)}
                  value={monthly(share.amount, share.currency, share.billing_cycle)} valueMeta={text("per month", "par mois")}>
                  {share.created_by === user?.id && <ConfirmButton label={text("Stop sharing", "Ne plus partager")} disabled={busy} onConfirm={() => void handleRemoveShare(share.id)} />}
                </Row>
              ))}</Rows>
            </Section>
          )}

          <Section title={text("Your subscriptions", "Vos abonnements")} hint={text("Your household sees the name, the price and the next payment of those you share. Nothing else.", "Votre foyer voit le nom, le prix et le prochain paiement de ceux que vous partagez. Rien d’autre.")}>
            {subscriptions.length === 0 ? <Empty title={text("No subscription yet", "Aucun abonnement pour le moment")} /> : (
              <Rows>{subscriptions.map((sub) => {
                const share = mine(sub);
                return (
                  <Row key={sub.id} leading={logo(sub.name)} title={sub.name} meta={`${sub.frequency === "one_time" ? formatMoney(sub.amount, sub.currency, language) : `${monthly(sub.amount, sub.currency, sub.frequency)} ${text("per month", "par mois")}`}`}>
                    <button type="button" aria-pressed={Boolean(share)} disabled={busy} onClick={() => void (share ? handleRemoveShare(share.id) : handleShare(sub))} aria-label={text(`Share ${sub.name}`, `Partager ${sub.name}`)} className={share ? "cb-btn cb-btn-ink !h-10 disabled:opacity-40" : lineButton}>
                      {share && <Check size={15} aria-hidden="true" />}{share ? text("Shared", "Partagé") : text("Share", "Partager")}
                    </button>
                  </Row>
                );
              })}</Rows>
            )}
          </Section>

          {isOwner && (
            <Section title={text("Members", "Membres")}>
              <Rows>
                {members.map((member) => <Row key={member.id} leading={initial(member.invite_email)} title={member.invite_email} meta={member.role === "owner" ? text("Owner", "Propriétaire") : member.user_id ? text("Member", "Membre") : text("Has not answered yet", "N’a pas encore répondu")} />)}
                {waiting.map((invite) => <Row key={invite.id} dim leading={initial(invite.invite_email)} title={invite.invite_email} meta={text(`Invitation link valid until ${showDate(invite.expires_at, language)}`, `Lien d’invitation valable jusqu’au ${showDate(invite.expires_at, language)}`)} />)}
              </Rows>
            </Section>
          )}
        </>
      )}

      {inviting && (
        <Dialog title={inviteLink ? text("Send this link", "Envoyez ce lien") : text("Invite someone", "Inviter quelqu’un")} onClose={() => { setInviting(false); setInviteLink(""); }}>
          {inviteLink ? <>
            <p className="cb-muted text-[15px] leading-6">{text("Send it yourself, in private. It works once, for seven days, only with the email you entered.", "Envoyez-le vous-même, en privé. Il fonctionne une fois, pendant sept jours, seulement avec l’e-mail indiqué.")}</p>
            <input readOnly aria-label={text("Invitation link", "Lien d’invitation")} value={inviteLink} onFocus={(event) => event.target.select()} className={`${inputStyle} mt-4`} />
            <button type="button" onClick={() => void navigator.clipboard.writeText(inviteLink).then(() => setCopied(true)).catch(() => undefined)} className={`${inkButton} mt-4`}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied ? text("Link copied", "Lien copié") : text("Copy the link", "Copier le lien")}</button>
          </> : (
            <form onSubmit={(event) => { event.preventDefault(); void handleInvite(); }}>
              <Field label={text("Email", "E-mail")} hint={text("This person must sign in to Banana Sub with this address.", "Cette personne devra se connecter à Banana Sub avec cette adresse.")}><input type="email" required autoFocus value={email} onChange={(event) => setEmail(event.target.value)} className={inputStyle} /></Field>
              {error && <p role="alert" className="mt-4 text-[14.5px] text-[var(--cb-down)]">{error}</p>}
              <button type="submit" disabled={busy} className={`${inkButton} mt-5`}>{text("Create the link", "Créer le lien")}</button>
            </form>
          )}
        </Dialog>
      )}
    </ToolPage>
  );
}
