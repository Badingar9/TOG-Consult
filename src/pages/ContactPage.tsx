import { useState, useEffect, type FormEvent } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  CheckCircle2,
  RotateCcw,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  SITE_INFO,
  SECTOR_SELECT_OPTIONS,
  SERVICE_SELECT_OPTIONS,
  buildWhatsAppUrl,
} from '../data/siteContent';
import { createQuoteRequest, FIELD_LIMITS } from '../lib/firestoreService';
import { buildApiUrl } from '../lib/apiConfig';

interface SavedInquiry {
  id: string;
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  sector: string;
  service: string;
  message: string;
  submittedAt: string;
}

interface ContactPageProps {
  prefill?: { sector?: string; service?: string };
}

export function ContactPage({ prefill }: ContactPageProps) {
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sector, setSector] = useState<string>(
    prefill?.sector || SECTOR_SELECT_OPTIONS[0],
  );
  const [service, setService] = useState<string>(
    prefill?.service || SERVICE_SELECT_OPTIONS[0],
  );
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] =
    useState<SavedInquiry | null>(null);

  useEffect(() => {
    if (prefill?.sector) {
      setSector(prefill.sector);
      setSubmittedInquiry(null);
    }
    if (prefill?.service) {
      setService(prefill.service);
      setSubmittedInquiry(null);
    }
  }, [prefill]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const nameTrimmed = fullName.trim();
    const emailTrimmed = email.trim();
    const phoneTrimmed = phone.trim();
    const msgTrimmed = message.trim();

    if (nameTrimmed.length < 2) {
      nextErrors.fullName = 'Veuillez indiquer votre nom complet.';
    }
    if (!emailTrimmed && !phoneTrimmed) {
      nextErrors.contact =
        'Indiquez au moins un numéro de téléphone ou une adresse e-mail.';
    }
    if (emailTrimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      nextErrors.email = 'Adresse e-mail invalide.';
    }
    if (phoneTrimmed && phoneTrimmed.replace(/\D/g, '').length < 8) {
      nextErrors.phone = 'Numéro de téléphone invalide (8 chiffres minimum).';
    }
    if (msgTrimmed.length < FIELD_LIMITS.quote.messageMin) {
      nextErrors.message = `Décrivez brièvement votre besoin (${FIELD_LIMITS.quote.messageMin} caractères minimum).`;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const id = await createQuoteRequest({
        fullName,
        organization,
        email,
        phone,
        sector,
        service,
        message,
      });

      // Fire-and-forget admin email summary (never blocks client confirmation)
      void fetch(buildApiUrl('/api/notify-quote'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceId: id,
          fullName: fullName.trim(),
          organization: organization.trim(),
          email: email.trim(),
          phone: phone.trim(),
          sector,
          service,
          message: message.trim(),
        }),
      }).catch(() => {});

      setSubmittedInquiry({
        id,
        fullName: fullName.trim(),
        organization: organization.trim(),
        email: email.trim(),
        phone: phone.trim(),
        sector,
        service,
        message: message.trim(),
        submittedAt: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        }),
      });
      setErrors({});
    } catch {
      setSubmitError(
        "L'enregistrement en ligne n'a pas pu aboutir pour le moment. Vous pouvez envoyer votre demande directement via WhatsApp ou par e-mail ci-dessous.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedInquiry(null);
    setFullName('');
    setOrganization('');
    setEmail('');
    setPhone('');
    setMessage('');
    setErrors({});
    setSubmitError(null);
  };

  const buildDraftWhatsAppMessage = () =>
    [
      fullName.trim()
        ? `Bonjour, je suis ${fullName.trim()}${organization.trim() ? ` (${organization.trim()})` : ''}.`
        : "Bonjour, j'aimerais demander un devis.",
      `Profil : ${sector}.`,
      `Service souhaité : ${service}.`,
      message.trim() ? `Besoin : ${message.trim()}` : '',
      phone.trim() ? `Téléphone : ${phone.trim()}` : '',
      email.trim() ? `E-mail : ${email.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const buildInquiryWhatsAppMessage = (inq: SavedInquiry) =>
    [
      `Bonjour, je suis ${inq.fullName}${inq.organization ? ` (${inq.organization})` : ''}.`,
      `Référence : ${inq.id.slice(0, 8).toUpperCase()}`,
      `Profil : ${inq.sector}.`,
      `Service souhaité : ${inq.service}.`,
      `Besoin : ${inq.message}`,
      inq.phone ? `Téléphone : ${inq.phone}` : '',
      inq.email ? `E-mail : ${inq.email}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  return (
    <>
      {/* Header Band */}
      <section className="bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-white py-14 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.9px] text-[#DCE6F4]">
              Contact &amp; Devis gratuit
            </span>
            <h1 className="font-display text-[34px] leading-[42px] md:text-[46px] md:leading-[56px] font-semibold text-white text-balance">
              Parlons de votre besoin.
            </h1>
            <p className="font-body text-[17px] leading-[27px] text-[#DCE6F4] text-pretty">
              Écrivez-nous directement sur WhatsApp ou complétez le formulaire
              ci-dessous pour recevoir une proposition claire et sans engagement.
            </p>
          </div>
        </div>
      </section>

      {/* Main Contact Split */}
      <section className="py-12 md:py-16 bg-[#FAFAFA]">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Direct Coordinates */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-7 flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[24px] leading-[32px] font-semibold text-[#111827]">
                  Coordonnées directes
                </h2>
                <p className="font-body text-[14px] leading-5 text-[#4B5563]">
                  Réponse rapide aux heures ouvrées à N'Djamena.
                </p>
              </div>

              <div className="flex flex-col gap-5 divide-y divide-[#E5E7EB]">
                <div className="flex items-start gap-3.5 pt-1">
                  <Phone
                    className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col">
                    <span className="text-[12px] font-medium text-[#4B5563]">
                      Téléphone &amp; WhatsApp
                    </span>
                    <a
                      href={SITE_INFO.phoneHref}
                      className="text-[16px] font-semibold text-[#111827] hover:text-[#0B1F3A] tabular-nums"
                    >
                      {SITE_INFO.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-4">
                  <Mail
                    className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12px] font-medium text-[#4B5563]">
                      Adresse e-mail
                    </span>
                    <a
                      href={SITE_INFO.emailHref}
                      className="text-[16px] font-semibold text-[#111827] hover:text-[#0B1F3A] break-all"
                    >
                      {SITE_INFO.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-4">
                  <MapPin
                    className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col">
                    <span className="text-[12px] font-medium text-[#4B5563]">
                      Zone d'intervention
                    </span>
                    <span className="text-[16px] font-semibold text-[#111827]">
                      {SITE_INFO.location}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-4">
                  <Clock
                    className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col">
                    <span className="text-[12px] font-medium text-[#4B5563]">
                      Disponibilités
                    </span>
                    <span className="text-[15px] font-medium text-[#111827]">
                      {SITE_INFO.hours}
                    </span>
                  </div>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-[#25D366] px-5 py-3 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#143159] transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Écrire sur WhatsApp</span>
              </a>
            </div>
          </aside>

          {/* Right: Quote Request Form / Confirmation */}
          <div className="lg:col-span-7">
            {submittedInquiry ? (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-7 md:p-9 flex flex-col gap-6">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2
                    className="w-7 h-7 text-[#1B6847] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-[26px] leading-[34px] font-semibold text-[#111827]">
                      Votre demande a bien été enregistrée.
                    </h2>
                    <p className="font-body text-[15px] leading-6 text-[#4B5563]">
                      Reçue le {submittedInquiry.submittedAt} (référence{' '}
                      <span className="font-semibold text-[#111827] tabular-nums">
                        {submittedInquiry.id.slice(0, 8).toUpperCase()}
                      </span>
                      ). Nous reviendrons vers vous rapidement. Vous pouvez aussi
                      nous relancer directement sur WhatsApp.
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F4F4F5] border border-[#E5E7EB] rounded-lg p-5 text-[14px]">
                  <div>
                    <dt className="text-[#4B5563] text-[12px]">Nom</dt>
                    <dd className="font-semibold text-[#111827]">
                      {submittedInquiry.fullName}
                    </dd>
                  </div>
                  {submittedInquiry.organization && (
                    <div>
                      <dt className="text-[#4B5563] text-[12px]">
                        Structure
                      </dt>
                      <dd className="font-semibold text-[#111827]">
                        {submittedInquiry.organization}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-[#4B5563] text-[12px]">Profil</dt>
                    <dd className="font-semibold text-[#111827]">
                      {submittedInquiry.sector}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#4B5563] text-[12px]">Expertise</dt>
                    <dd className="font-semibold text-[#111827]">
                      {submittedInquiry.service}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#4B5563] text-[12px]">Message</dt>
                    <dd className="text-[#111827] mt-0.5 text-pretty">
                      {submittedInquiry.message}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <a
                    href={buildWhatsAppUrl(
                      buildInquiryWhatsAppMessage(submittedInquiry),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-[#25D366] px-6 py-3 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#143159] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Écrire sur WhatsApp</span>
                  </a>
                  <a
                    href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent(`Demande de devis — ${submittedInquiry.service}`)}&body=${encodeURIComponent(buildInquiryWhatsAppMessage(submittedInquiry))}`}
                    className="inline-flex items-center justify-center gap-2 bg-white text-[#0B1F3A] border border-[#0B1F3A] px-6 py-3 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#DCE6F4] transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Copie par e-mail</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center gap-2 text-[#4B5563] hover:text-[#111827] px-3 py-3 font-label text-[13px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Nouvelle demande</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-white border border-[#E5E7EB] rounded-xl p-7 md:p-9 flex flex-col gap-5"
              >
                <div className="flex flex-col gap-1 pb-2 border-b border-[#E5E7EB]">
                  <h2 className="font-headline text-[24px] leading-[32px] font-semibold text-[#111827]">
                    Demander un devis gratuit
                  </h2>
                  <p className="font-body text-[14px] leading-5 text-[#4B5563]">
                    Vos informations sont enregistrées en toute confidentialité
                    et consultables uniquement par TOG Consult.
                  </p>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#BA1A1A]/30 bg-[#BA1A1A]/5 p-4 flex flex-col gap-3 text-[14px] text-[#7F1D1D]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className="w-5 h-5 shrink-0 mt-0.5 text-[#BA1A1A]"
                        aria-hidden="true"
                      />
                      <span>{submitError}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 pl-7">
                      <a
                        href={buildWhatsAppUrl(buildDraftWhatsAppMessage())}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#128C7E] underline"
                      >
                        Envoyer sur WhatsApp
                      </a>
                      <a
                        href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent(`Demande de devis — ${service}`)}&body=${encodeURIComponent(buildDraftWhatsAppMessage())}`}
                        className="font-semibold text-[#0B1F3A] underline"
                      >
                        Envoyer par e-mail
                      </a>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="fullName"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Nom complet <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      maxLength={FIELD_LIMITS.quote.fullNameMax}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex. Mahamat Saleh"
                      className={`w-full rounded border px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                        errors.fullName ? 'border-[#BA1A1A]' : 'border-[#E5E7EB]'
                      }`}
                    />
                    {errors.fullName && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {errors.fullName}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="organization"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Entreprise ou organisation
                    </label>
                    <input
                      id="organization"
                      type="text"
                      maxLength={FIELD_LIMITS.quote.organizationMax}
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Ex. Société, ONG, association"
                      className="w-full rounded border border-[#E5E7EB] px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="phone"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Téléphone / WhatsApp
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      maxLength={FIELD_LIMITS.quote.phoneMax}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ex. +235 66 00 00 00"
                      className={`w-full rounded border px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                        errors.phone || errors.contact
                          ? 'border-[#BA1A1A]'
                          : 'border-[#E5E7EB]'
                      }`}
                    />
                    {errors.phone && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {errors.phone}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="email"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Adresse e-mail
                    </label>
                    <input
                      id="email"
                      type="email"
                      maxLength={FIELD_LIMITS.quote.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nom@organisation.td"
                      className={`w-full rounded border px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                        errors.email || errors.contact
                          ? 'border-[#BA1A1A]'
                          : 'border-[#E5E7EB]'
                      }`}
                    />
                    {errors.email && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {errors.email}
                      </span>
                    )}
                  </div>
                </div>
                {errors.contact && (
                  <p className="text-[12px] text-[#BA1A1A] -mt-2">
                    {errors.contact}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="sector"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Type de structure
                    </label>
                    <select
                      id="sector"
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      className="w-full rounded border border-[#E5E7EB] px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    >
                      {SECTOR_SELECT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="service"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Service recherché
                    </label>
                    <select
                      id="service"
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full rounded border border-[#E5E7EB] px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    >
                      {SERVICE_SELECT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="message"
                    className="text-[13px] font-semibold text-[#111827]"
                  >
                    Décrivez votre besoin{' '}
                    <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <textarea
                    id="message"
                    rows={4}
                    maxLength={FIELD_LIMITS.quote.messageMax}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ex. volume mensuel de pièces, logiciel utilisé, échéance de clôture ou d'audit..."
                    className={`w-full rounded border px-3.5 py-2.5 text-[15px] text-[#111827] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                      errors.message ? 'border-[#BA1A1A]' : 'border-[#E5E7EB]'
                    }`}
                  />
                  {errors.message && (
                    <span className="text-[12px] text-[#BA1A1A]">
                      {errors.message}
                    </span>
                  )}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-7 py-3 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {isSubmitting && (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isSubmitting
                        ? 'Envoi en cours...'
                        : 'Envoyer ma demande de devis'}
                    </span>
                  </button>
                  <span className="text-[12px] text-[#4B5563]">
                    Devis gratuit et sans engagement.
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
