import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Download, LoaderCircle, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { downloadFile, today } from "../lib/pro";
import { DeletionUnavailableError, deleteAccount, exportAccountData } from "../services/accountService";

const WORD = "confirm";

/** Export of the data, and deletion of the account behind a typed confirmation. */
export function AccountData({ language }: { language: "en" | "fr" }) {
  const text = (english: string, french: string) => (language === "fr" ? french : english);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function exportData() {
    setExporting(true);
    setExportError("");
    try {
      downloadFile(`banana-sub-${today()}.json`, await exportAccountData(), "application/json");
    } catch {
      setExportError(text("The export did not finish. Try again.", "L’export n’a pas abouti. Réessayez."));
    } finally {
      setExporting(false);
    }
  }

  function close() {
    if (deleting) return;
    setOpen(false);
    setTyped("");
    setError("");
  }

  const confirmed = typed.trim().toLowerCase() === WORD;

  async function remove() {
    if (!confirmed || deleting) return;
    setDeleting(true);
    setError("");
    try {
      await deleteAccount();
    } catch (cause) {
      setError(cause instanceof DeletionUnavailableError
        ? text("Account deletion is not active on the server yet.", "La suppression de compte n’est pas encore active sur le serveur.")
        : text("The account was not deleted. Try again.", "Le compte n’a pas été supprimé. Réessayez."));
      setDeleting(false);
      return;
    }
    // The account is gone: only this browser is left to clean.
    if (user) {
      try { window.localStorage.removeItem(`subwatch.guided-tour.v2:${user.id}`); } catch { /* nothing stored */ }
    }
    await logout().catch(() => undefined);
    navigate("/", { replace: true });
  }

  return (
    <section aria-labelledby="settings-account">
      <header className="mb-4">
        <h2 id="settings-account" className="text-[15px] font-semibold tracking-[-.02em]">{text("Account and data", "Compte et données")}</h2>
        <p className="cb-faint mt-0.5 text-[12px]">{text("Download everything stored about you, or delete your account for good.", "Téléchargez tout ce qui est enregistré sur vous, ou supprimez définitivement votre compte.")}</p>
      </header>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={() => setOpen(true)} className="cb-btn !text-red-600 [.cb[data-theme=dark]_&]:!text-red-400">
          <Trash2 size={15} aria-hidden="true" />{text("Delete my account", "Supprimer mon compte")}
        </button>
        <button type="button" onClick={() => void exportData()} disabled={exporting} className="cb-btn disabled:cursor-wait disabled:opacity-50">
          {exporting ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
          {exporting ? text("Preparing…", "Préparation…") : text("Export my data", "Exporter mes données")}
        </button>
      </div>
      {exportError && <p role="alert" className="mt-3 text-[12.5px] text-[var(--cb-down)]">{exportError}</p>}

      {open && createPortal(
        <div className="fixed inset-0 z-[95] grid place-items-center bg-black/50 p-4 text-[var(--cb-text)]" onClick={close} onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
          <form
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-text"
            className="cb-float w-full max-w-[400px] rounded-[22px] p-5"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => { event.preventDefault(); void remove(); }}
          >
            <h2 id="delete-account-title" className="text-[16px] font-semibold">{text("Delete your account?", "Supprimer votre compte ?")}</h2>
            <div id="delete-account-text" className="cb-muted mt-2 grid gap-2 text-[13px] leading-relaxed">
              <p>{text("Your subscriptions, dates and settings are erased, and your paid plan stops right away. This cannot be undone.", "Vos abonnements, vos dates et vos réglages sont effacés, et votre offre payante s’arrête aussitôt. C’est irréversible.")}</p>
              <p>{text("Type", "Écrivez")} <b className="text-[var(--cb-text)]">{WORD}</b> {text("to delete the account.", "pour supprimer le compte.")}</p>
            </div>
            <input
              autoFocus
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              aria-label={text(`Type ${WORD} to delete the account`, `Écrire ${WORD} pour supprimer le compte`)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={deleting}
              className="cb-input mt-3"
            />
            {error && <p role="alert" className="mt-3 text-[12.5px] text-[var(--cb-down)]">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="cb-btn !h-[30px] !px-3 !text-[12px] max-lg:!h-11 max-lg:!px-4 max-lg:!text-[13px]" disabled={deleting} onClick={close}>{text("Cancel", "Annuler")}</button>
              <button type="submit" className="cb-btn !h-[30px] !px-3 !text-[12px] max-lg:!h-11 max-lg:!px-4 max-lg:!text-[13px] !bg-red-600 !text-white hover:!bg-red-700 disabled:cursor-not-allowed disabled:opacity-40" disabled={!confirmed || deleting}>
                {deleting && <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />}
                {deleting ? text("Deleting…", "Suppression…") : text("Delete my account", "Supprimer mon compte")}
              </button>
            </div>
          </form>
        </div>,
        document.querySelector(".cb") ?? document.body,
      )}
    </section>
  );
}
