"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";

export interface AdminLoginFormProps {
  onSubmit: (email: string, password: string) => Promise<boolean>;
  pending: boolean;
  errorMessage?: string;
  onGoogleLogin?: () => Promise<void>;
  googleState?: "loading" | "ready" | "failed";
}

export function AdminLoginForm({
  onSubmit,
  pending,
  errorMessage,
  onGoogleLogin,
  googleState,
}: AdminLoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const emailId = useId();
  const passwordId = useId();
  const hintId = `${emailId}-hint`;
  const errorId = `${emailId}-error`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending && (await onSubmit(email.trim(), password))) setPassword("");
  }

  return (
    <form method="post" onSubmit={handleSubmit} aria-busy={pending}>
      <label className="block text-base font-semibold" htmlFor={emailId}>
        E-mail
      </label>
      <p className="mt-2 text-sm leading-relaxed text-muted" id={hintId}>
        Use o e-mail autorizado para administrar a pelada.
      </p>
      <input
        className="mt-3 min-h-13 w-full rounded-xl border border-edge bg-white px-4 py-3 text-base text-ink caret-pitch disabled:bg-tint disabled:text-muted"
        id={emailId}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        autoCapitalize="none"
        aria-describedby={errorMessage ? `${hintId} ${errorId}` : hintId}
        maxLength={254}
        required
        disabled={pending}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <label className="mt-6 block text-base font-semibold" htmlFor={passwordId}>
        Senha
      </label>
      <input
        className="mt-3 min-h-13 w-full rounded-xl border border-edge bg-white px-4 py-3 text-base text-ink caret-pitch disabled:bg-tint disabled:text-muted"
        id={passwordId}
        name="password"
        type="password"
        autoComplete="current-password"
        aria-describedby={errorMessage ? errorId : undefined}
        maxLength={256}
        required
        disabled={pending}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button
        className="mt-5 min-h-13 w-full rounded-xl bg-pitch px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-pitch-deep disabled:cursor-wait disabled:bg-line disabled:text-muted motion-reduce:transition-none"
        type="submit"
        disabled={pending}
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>

      {onGoogleLogin ? <>
        <p className="my-4 text-center text-sm text-muted">ou</p>
        <button type="button" onClick={() => void onGoogleLogin()}
          className="min-h-13 w-full rounded-xl border border-edge bg-white px-5 py-3 text-base font-semibold text-ink transition-colors hover:bg-tint disabled:cursor-wait disabled:bg-tint disabled:text-muted motion-reduce:transition-none"
          disabled={pending || googleState === "loading"}>
          {googleState === "loading" ? "Preparando Google..." : googleState === "failed" ? "Tentar carregar Google novamente" : "Entrar com Google"}
        </button>
        {googleState === "failed" ? <p className="mt-3 text-sm leading-relaxed text-muted" role="status">O login Google não carregou. Tente novamente ou use e-mail e senha.</p> : null}
      </> : null}

      {errorMessage ? (
        <p className="mt-6 text-base leading-relaxed text-danger" id={errorId} role="alert">
          {errorMessage}
        </p>
      ) : null}
      <p className="mt-6 text-sm leading-relaxed text-muted">
        Acesso exclusivo ao administrador da pelada.
      </p>
    </form>
  );
}
