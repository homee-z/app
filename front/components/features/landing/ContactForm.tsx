"use client";

import { FormEvent, useRef, useState } from "react";
import { request } from "@/lib/api/api.client";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Question générale");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitted(false);

    if (!name.trim()) {
      setError("Merci d'indiquer votre nom ou prénom.");
      nameRef.current?.focus();
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Merci d'indiquer une adresse e-mail valide.");
      emailRef.current?.focus();
      return;
    }

    if (message.trim().length < 10) {
      setError("Votre message doit contenir au moins 10 caractères.");
      messageRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      await request<{ message: string }>("/contact", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject,
          message: message.trim(),
          ...(website ? { website } : {}),
        }),
      });
      setName("");
      setEmail("");
      setSubject("Question générale");
      setMessage("");
      setWebsite("");
      setSubmitted(true);
    } catch (err) {
      if (err instanceof TypeError) {
        setError("Impossible de joindre le serveur.");
      } else if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError("Impossible d'envoyer votre message.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="contact-heading"
      className="flex flex-col gap-5 rounded-3xl border border-line-warm bg-white p-6 shadow-xs sm:p-8"
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger-vivid/30 bg-danger-wash px-4 py-3 text-sm font-medium text-danger-vivid-dark"
        >
          {error}
        </div>
      )}

      {submitted && (
        <div
          role="status"
          className="rounded-xl border border-success-mid/30 bg-success-mist px-4 py-3 text-sm font-medium text-success-ink"
        >
          Votre message a bien été envoyé ! Notre équipe vous répondra
          rapidement.
        </div>
      )}

      {/* Champ honeypot anti-bot caché */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-name" className="text-sm font-bold text-ink">
          Nom ou prénom <span aria-hidden="true" className="text-brand-dark">*</span>
        </label>
        <input
          ref={nameRef}
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          enterKeyHint="next"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={Boolean(error && !name.trim())}
          className="min-h-12 w-full rounded-xl border border-line-contrast/50 bg-surface-light px-4 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          placeholder="Camille Martin"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-email" className="text-sm font-bold text-ink">
          Adresse e-mail <span aria-hidden="true" className="text-brand-dark">*</span>
        </label>
        <input
          ref={emailRef}
          id="contact-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={Boolean(error && !email.trim())}
          className="min-h-12 w-full rounded-xl border border-line-contrast/50 bg-surface-light px-4 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          placeholder="camille@exemple.fr"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-subject" className="text-sm font-bold text-ink">
          Sujet
        </label>
        <select
          id="contact-subject"
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="min-h-12 w-full rounded-xl border border-line-contrast/50 bg-surface-light px-4 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
        >
          <option value="Question générale">Question générale</option>
          <option value="Aide sur mon foyer">Aide sur mon foyer</option>
          <option value="Données personnelles et RGPD">
            Données personnelles et RGPD
          </option>
          <option value="Suggestion ou remarque">Suggestion ou remarque</option>
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-message" className="text-sm font-bold text-ink">
          Message <span aria-hidden="true" className="text-brand-dark">*</span>
        </label>
        <textarea
          ref={messageRef}
          id="contact-message"
          name="message"
          rows={4}
          maxLength={1500}
          required
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (error) setError(null);
          }}
          aria-describedby="contact-message-help"
          aria-invalid={Boolean(error && message.trim().length < 10)}
          className="w-full resize-y rounded-xl border border-line-contrast/50 bg-surface-light p-4 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          placeholder="Expliquez-nous comment nous pouvons vous aider..."
        />
        <span id="contact-message-help" className="text-xs text-muted">
          10 caractères minimum. Aucune donnée n&apos;est partagée à des tiers.
        </span>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="hover-lift inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-dark px-6 py-3.5 text-sm font-bold text-white shadow-xs transition-colors enabled:hover:bg-brand-press disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-dark sm:w-fit"
      >
        {loading ? "Envoi en cours..." : "Envoyer le message"}
      </button>
    </form>
  );
}

