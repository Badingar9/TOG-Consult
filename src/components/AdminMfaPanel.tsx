import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { type MultiFactorInfo, type TotpSecret, type User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  finishTotpEnrollment,
  getAuthErrorMessageFr,
  getEnrolledMfaFactors,
  getFirebaseAuthErrorCode,
  isCurrentSessionMfaVerified,
  isValidTotpCode,
  reauthenticateAdminWithGoogle,
  removeMfaFactor,
  startTotpEnrollment,
} from '../lib/firebase';

interface AdminMfaPanelProps {
  user: User;
  onClose: () => void;
  onFactorsChanged: (count: number) => void;
  onNotify: (message: string) => void;
}

function formatEnrollmentDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function AdminMfaPanel({
  user,
  onClose,
  onFactorsChanged,
  onNotify,
}: AdminMfaPanelProps) {
  const [factors, setFactors] = useState<MultiFactorInfo[]>(() =>
    getEnrolledMfaFactors(user),
  );
  const [sessionMfaVerified, setSessionMfaVerified] = useState<boolean | null>(
    null,
  );

  // Enrollment flow state
  const [pendingSecret, setPendingSecret] = useState<TotpSecret | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [factorLabel, setFactorLabel] = useState('TOG Consult Admin');
  const [verificationCode, setVerificationCode] = useState('');
  const [startingEnrollment, setStartingEnrollment] = useState(false);
  const [confirmingEnrollment, setConfirmingEnrollment] = useState(false);
  const [reauthenticating, setReauthenticating] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [operationNotAllowed, setOperationNotAllowed] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Unenrollment flow state
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [showAdvancedFirebase, setShowAdvancedFirebase] = useState(() =>
    getEnrolledMfaFactors(user).length > 0,
  );

  const [error, setError] = useState<string | null>(null);

  const refreshFactors = async () => {
    try {
      await user.reload();
    } catch {
      // Ignore transient reload error and read current local state
    }
    const latest = getEnrolledMfaFactors(user);
    setFactors(latest);
    onFactorsChanged(latest.length);
    const verified = await isCurrentSessionMfaVerified(user);
    setSessionMfaVerified(verified);
  };

  useEffect(() => {
    void refreshFactors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Clear sensitive TOTP enrollment state when panel closes or unmounts
  useEffect(() => {
    return () => {
      setPendingSecret(null);
      setQrDataUrl(null);
      setVerificationCode('');
    };
  }, []);

  const resetEnrollmentDraft = () => {
    setPendingSecret(null);
    setQrDataUrl(null);
    setVerificationCode('');
    setCopiedSecret(false);
    setError(null);
    setNeedsReauth(false);
  };

  const handleError = (err: unknown) => {
    const code = getFirebaseAuthErrorCode(err);
    setNeedsReauth(code === 'auth/requires-recent-login');
    setOperationNotAllowed(
      code === 'auth/operation-not-allowed' ||
        code === 'auth/unsupported-first-factor',
    );
    setError(getAuthErrorMessageFr(err));
  };

  const handleReauthenticate = async () => {
    setError(null);
    setReauthenticating(true);
    try {
      await reauthenticateAdminWithGoogle(user);
      setNeedsReauth(false);
      await refreshFactors();
      onNotify('Session Google confirmée. Vous pouvez poursuivre.');
    } catch (err) {
      handleError(err);
    } finally {
      setReauthenticating(false);
    }
  };

  const handleStartEnrollment = async () => {
    setError(null);
    setNeedsReauth(false);
    setOperationNotAllowed(false);
    setStartingEnrollment(true);
    try {
      const secret = await startTotpEnrollment(user);
      const accountLabel = user.email || BOOTSTRAPPED_ADMIN_EMAIL;
      const otpAuthUrl = secret.generateQrCodeUrl(
        accountLabel,
        'TOG Consult Admin',
      );
      // Generate the QR code strictly inside the browser — never send secret to external APIs
      const dataUrl = await QRCode.toDataURL(otpAuthUrl, {
        width: 220,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0B1F3A',
          light: '#FFFFFF',
        },
      });
      setPendingSecret(secret);
      setQrDataUrl(dataUrl);
      setVerificationCode('');
      setCopiedSecret(false);
    } catch (err) {
      handleError(err);
    } finally {
      setStartingEnrollment(false);
    }
  };

  const handleConfirmEnrollment = async (event: FormEvent) => {
    event.preventDefault();
    if (!pendingSecret) return;
    const cleaned = verificationCode.replace(/\s+/g, '');
    if (!isValidTotpCode(cleaned)) {
      setError('Veuillez saisir les 6 chiffres affichés dans votre application.');
      return;
    }

    setError(null);
    setConfirmingEnrollment(true);
    try {
      await finishTotpEnrollment(
        user,
        pendingSecret,
        cleaned,
        factorLabel.trim() || 'TOG Consult Admin',
      );
      resetEnrollmentDraft();
      await refreshFactors();
      onNotify('Double authentification (MFA) activée avec succès.');
    } catch (err) {
      handleError(err);
    } finally {
      setConfirmingEnrollment(false);
    }
  };

  const handleCopySecret = async () => {
    if (!pendingSecret?.secretKey) return;
    try {
      await navigator.clipboard.writeText(pendingSecret.secretKey);
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      setError(
        'Copie automatique impossible. Sélectionnez la clé manuellement.',
      );
    }
  };

  const handleRemoveFactor = async (factor: MultiFactorInfo) => {
    setError(null);
    setRemovingUid(factor.uid);
    try {
      await removeMfaFactor(user, factor);
      setConfirmRemoveUid(null);
      await refreshFactors();
      onNotify('Facteur MFA retiré du compte administrateur.');
    } catch (err) {
      handleError(err);
    } finally {
      setRemovingUid(null);
    }
  };

  const hasMfa = factors.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mfa-panel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071529]/60 backdrop-blur-[2px] p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white border border-[#E5E7EB] rounded-xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-[#0B1F3A]/10 text-[#0B1F3A]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2
                id="mfa-panel-title"
                className="font-headline text-[20px] leading-7 font-semibold text-[#111827]"
              >
                Sécurité & Double authentification (2FA)
              </h2>
              <p className="text-[13px] leading-5 text-[#4B5563]">
                Protégez le compte administrateur{' '}
                <strong className="text-[#111827]">{user.email}</strong> grâce à
                la validation en 2 étapes Google (gratuite, sans carte bancaire).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre sécurité 2FA"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5">
          {/* Primary recommended method: Free Google 2-Step Verification */}
          <div className="rounded-lg border border-[#1B6847]/30 bg-[#1B6847]/[0.04] p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.7px] text-[#1B6847]">
                  Méthode recommandée · Gratuit · Sans carte bancaire
                </span>
                <h3 className="text-[16px] font-semibold text-[#111827]">
                  Validation en 2 étapes Google
                </h3>
              </div>
              {hasMfa && (
                <span className="text-[12px] font-semibold text-[#1B6847] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  MFA Firebase active
                </span>
              )}
            </div>

            <p className="text-[13px] leading-5 text-[#374151]">
              Comme votre espace administrateur utilise la connexion Google,
              l'activation de la validation en 2 étapes sur{' '}
              <strong className="text-[#111827]">
                {user.email || BOOTSTRAPPED_ADMIN_EMAIL}
              </strong>{' '}
              exigera automatiquement une confirmation ou un code à 6 chiffres à
              chaque nouvelle connexion.
            </p>

            <ol className="list-decimal list-inside flex flex-col gap-1.5 text-[13px] leading-5 text-[#374151]">
              <li>
                Ouvrez la page <strong>Sécurité de votre compte Google</strong>{' '}
                ci-dessous.
              </li>
              <li>
                Dans <em>Comment vous vous connectez à Google</em>, cliquez sur{' '}
                <strong>Validation en 2 étapes</strong> puis{' '}
                <strong>Commencer</strong>.
              </li>
              <li>
                Choisissez <strong>Google Authenticator</strong>, une{' '}
                <strong>clé d'accès</strong> ou les{' '}
                <strong>invitations Google</strong> sur votre téléphone.
              </li>
              <li>
                Enregistrez vos <strong>codes de secours</strong> dans un lieu
                sûr en cas de perte du téléphone.
              </li>
            </ol>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://myaccount.google.com/security"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-4 py-2.5 rounded-md font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors"
              >
                <span>Ouvrir la sécurité Google</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <span className="text-[12px] text-[#4B5563]">
                Aucune carte bancaire ni configuration Firebase requise.
              </span>
            </div>
          </div>

          {/* Collapsible Advanced Firebase Identity Platform TOTP section */}
          <div className="border border-[#E5E7EB] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvancedFirebase((prev) => !prev)}
              aria-expanded={showAdvancedFirebase}
              className="w-full px-4 py-3.5 bg-[#FAFAFA] hover:bg-[#F3F4F6] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-semibold text-[#111827]">
                  Option avancée : MFA TOTP Firebase (Identity Platform)
                </span>
                <span className="text-[12px] text-[#6B7280]">
                  {hasMfa
                    ? `${factors.length} application(s) enregistrée(s)${sessionMfaVerified ? ' · Session vérifiée' : ''}`
                    : 'Nécessite le plan Blaze (carte bancaire) et activation via Admin SDK'}
                </span>
              </div>
              {showAdvancedFirebase ? (
                <ChevronUp
                  className="w-4 h-4 text-[#4B5563] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <ChevronDown
                  className="w-4 h-4 text-[#4B5563] shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>

            {showAdvancedFirebase && (
              <div className="p-4 border-t border-[#E5E7EB] flex flex-col gap-5 bg-white">
          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#BA1A1A]/30 bg-[#BA1A1A]/5 p-4 flex flex-col gap-3 text-[13px] text-[#7F1D1D]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#BA1A1A]"
                  aria-hidden="true"
                />
                <span className="leading-5">{error}</span>
              </div>

              {operationNotAllowed && (
                <div className="rounded-md bg-white/80 border border-[#BA1A1A]/20 p-3 text-[12px] leading-5 text-[#374151]">
                  <p className="font-semibold text-[#111827] mb-1">
                    Prérequis pour activer la MFA TOTP :
                  </p>
                  <ol className="list-decimal list-inside flex flex-col gap-1">
                    <li>
                      Passez le projet à{' '}
                      <strong>Firebase Authentication with Identity Platform</strong>{' '}
                      (plan Blaze) depuis{' '}
                      <strong>Firebase Console → Authentication</strong> (ou{' '}
                      <strong>Google Cloud Console → Identity Platform</strong>).
                    </li>
                    <li>
                      Firebase n'affiche <strong>pas de bouton TOTP</strong> dans
                      l'interface web : il faut l'activer une seule fois via le{' '}
                      <strong>Firebase Admin SDK</strong> ou l'API REST Identity
                      Platform (<code>totpProviderConfig</code>).
                    </li>
                    <li>
                      En alternative immédiate et gratuite, activez la{' '}
                      <strong>Validation en 2 étapes Google</strong> directement
                      sur votre compte <strong>{BOOTSTRAPPED_ADMIN_EMAIL}</strong>.
                    </li>
                  </ol>
                </div>
              )}

              {needsReauth && (
                <div className="flex items-center">
                  <button
                    type="button"
                    disabled={reauthenticating}
                    onClick={handleReauthenticate}
                    className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-3.5 py-2 rounded font-label text-[13px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {reauthenticating ? (
                      <Loader2
                        className="w-3.5 h-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>Reconfirmer mon compte Google</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Enrolled factors list */}
          {factors.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h3 className="text-[13px] font-semibold text-[#111827]">
                Applications enregistrées
              </h3>
              <ul className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-lg">
                {factors.map((factor) => {
                  const enrolledDate = formatEnrollmentDate(
                    factor.enrollmentTime,
                  );
                  const isConfirming = confirmRemoveUid === factor.uid;
                  const isRemoving = removingUid === factor.uid;

                  return (
                    <li
                      key={factor.uid}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 bg-white first:rounded-t-lg last:rounded-b-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Smartphone
                          className="w-5 h-5 text-[#0B1F3A] shrink-0"
                          aria-hidden="true"
                        />
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-[#111827]">
                            {factor.displayName || "Application d'authentification"}
                          </span>
                          <span className="text-[12px] text-[#6B7280]">
                            TOTP
                            {enrolledDate ? ` · Ajouté le ${enrolledDate}` : ''}
                          </span>
                        </div>
                      </div>

                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveUid(factor.uid)}
                          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#BA1A1A] hover:bg-[#BA1A1A]/5 px-2.5 py-1.5 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Retirer</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isRemoving}
                            onClick={() => void handleRemoveFactor(factor)}
                            className="inline-flex items-center gap-1.5 bg-[#BA1A1A] text-white px-3 py-1.5 rounded text-[12px] font-semibold hover:bg-[#991B1B] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isRemoving && (
                              <Loader2
                                className="w-3 h-3 animate-spin"
                                aria-hidden="true"
                              />
                            )}
                            <span>Confirmer</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveUid(null)}
                            className="text-[12px] font-medium text-[#4B5563] hover:text-[#111827] px-2 py-1.5 cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Active enrollment wizard */}
          {pendingSecret && qrDataUrl ? (
            <form
              onSubmit={handleConfirmEnrollment}
              className="border border-[#0B1F3A]/20 bg-[#F8FAFC] rounded-lg p-5 flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h3 className="text-[15px] font-semibold text-[#111827]">
                    Configurez votre application d'authentification
                  </h3>
                  <p className="text-[13px] leading-5 text-[#4B5563]">
                    Scannez ce QR code avec Google Authenticator, Authy,
                    1Password ou Microsoft Authenticator, puis saisissez le code
                    à 6 chiffres affiché.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetEnrollmentDraft}
                  className="text-[12px] font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
                >
                  Annuler
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="bg-white p-2.5 rounded-lg border border-[#E5E7EB] shrink-0">
                  <img
                    src={qrDataUrl}
                    alt="QR code de configuration MFA pour TOG Consult"
                    className="w-44 h-44 block"
                  />
                </div>

                <div className="flex-1 w-full flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-[#4B5563]">
                      Ou saisissez cette clé manuellement :
                    </span>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 min-w-0 break-all rounded border border-[#E5E7EB] bg-white px-2.5 py-2 text-[12px] font-mono text-[#0B1F3A] select-all">
                        {pendingSecret.secretKey}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopySecret}
                        className="inline-flex items-center gap-1.5 shrink-0 px-2.5 py-2 rounded border border-[#D1D5DB] bg-white text-[12px] font-semibold text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                      >
                        {copiedSecret ? (
                          <>
                            <Check
                              className="w-3.5 h-3.5 text-[#1B6847]"
                              aria-hidden="true"
                            />
                            <span>Copié</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="mfa-label"
                      className="text-[12px] font-medium text-[#4B5563]"
                    >
                      Nom de l'appareil (optionnel)
                    </label>
                    <input
                      id="mfa-label"
                      type="text"
                      maxLength={50}
                      value={factorLabel}
                      onChange={(e) => setFactorLabel(e.target.value)}
                      placeholder="Ex. Téléphone principal"
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[14px] text-[#111827] focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
                <div className="flex-1 flex flex-col gap-1">
                  <label
                    htmlFor="mfa-enroll-code"
                    className="text-[13px] font-semibold text-[#111827]"
                  >
                    Code de vérification à 6 chiffres
                  </label>
                  <input
                    id="mfa-enroll-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="\d{6}"
                    required
                    value={verificationCode}
                    onChange={(e) =>
                      setVerificationCode(
                        e.target.value.replace(/[^\d]/g, '').slice(0, 6),
                      )
                    }
                    placeholder="000000"
                    className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-[18px] tracking-[0.25em] font-semibold text-[#0B1F3A] tabular-nums focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={
                    confirmingEnrollment || verificationCode.length !== 6
                  }
                  className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-5 py-3 rounded-md font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {confirmingEnrollment ? (
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Vérifier et activer</span>
                </button>
              </div>

              <p className="text-[12px] leading-5 text-[#6B7280]">
                Le QR code est généré localement dans votre navigateur : votre
                clé secrète n'est envoyée à aucun service tiers.
              </p>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <div className="flex items-start gap-2.5 text-[13px] leading-5 text-[#4B5563]">
                <KeyRound
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#0B1F3A]"
                  aria-hidden="true"
                />
                <span>
                  {hasMfa
                    ? 'Vous pouvez ajouter une application de secours sur un second appareil.'
                    : 'Recommandé : activez aussi la validation en 2 étapes directement sur votre compte Google.'}
                </span>
              </div>
              <button
                type="button"
                disabled={startingEnrollment}
                onClick={() => void handleStartEnrollment()}
                className="inline-flex items-center justify-center gap-2 shrink-0 bg-[#0B1F3A] text-white px-4 py-2.5 rounded-md font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-60"
              >
                {startingEnrollment ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {hasMfa
                    ? 'Ajouter un appareil'
                    : 'Activer la MFA (TOTP)'}
                </span>
              </button>
            </div>
          )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
