"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { buttonClass, inputClass } from "../access/private-workspace";
import type { CreatePlayerInput } from "./players-client";

export interface CreatePlayerFormProps {
  /** Resolves to true once the player is recorded; the form then clears for the next one. */
  onSubmit: (input: CreatePlayerInput) => Promise<boolean>;
  pending: boolean;
  ownProfileExists: boolean;
  blocked?: boolean;
  errorMessage?: string;
  /** Guidance that is not a failure, such as "the list was refreshed". */
  notice?: string;
  /** The way out of an error, such as refreshing the list. */
  recovery?: ReactNode;
}

export function CreatePlayerForm({
  onSubmit,
  pending,
  ownProfileExists,
  blocked,
  errorMessage,
  notice,
  recovery,
}: CreatePlayerFormProps) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState("");
  const [ownProfile, setOwnProfile] = useState(false);
  const [saved, setSaved] = useState(0);
  const focused = useRef(0);
  const submitting = useRef(false);
  const nameField = useRef<HTMLInputElement>(null);
  const errorId = `${useId()}-error`;

  // The field is disabled while saving, so wait for it before typing the next name.
  useEffect(() => {
    if (pending || focused.current === saved) return;
    focused.current = saved;
    nameField.current?.focus();
  }, [pending, saved]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || blocked || submitting.current || !name.trim() || rating === "") return;
    submitting.current = true;
    try {
      const recorded = await onSubmit({
        name: name.trim(),
        initialRating: Number(rating),
        linkToCurrentAdministrator: ownProfile && !ownProfileExists,
      });
      if (recorded) {
        setName("");
        setRating("");
        setOwnProfile(false);
        setSaved((value) => value + 1);
      }
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} aria-busy={pending}>
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] items-end gap-4 sm:grid-cols-[minmax(0,1fr)_7rem_auto]">
        <label className="block font-semibold">
          Nome
          <input
            ref={nameField}
            className={inputClass}
            name="name"
            type="text"
            autoComplete="off"
            maxLength={100}
            required
            disabled={pending}
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-describedby={errorMessage ? errorId : undefined}
          />
        </label>
        <label className="block font-semibold">
          Nota, 0 a 10
          <input
            className={inputClass}
            name="initialRating"
            type="number"
            inputMode="numeric"
            min={0}
            max={10}
            step={1}
            required
            disabled={pending}
            value={rating}
            onChange={(event) => setRating(event.target.value)}
            aria-describedby={errorMessage ? errorId : undefined}
          />
        </label>
        <button
          className={`${buttonClass} col-span-2 sm:col-span-1`}
          type="submit"
          disabled={pending || blocked}
        >
          {pending ? "Cadastrando..." : "Cadastrar jogador"}
        </button>
      </div>
      {ownProfileExists ? null : (
        <label className="mt-3 inline-flex min-h-12 cursor-pointer items-center gap-3">
          <input
            className="size-5 shrink-0 accent-[#163b2a]"
            name="linkToCurrentAdministrator"
            type="checkbox"
            disabled={pending}
            checked={ownProfile}
            onChange={(event) => setOwnProfile(event.target.checked)}
          />
          Este é o meu perfil
        </label>
      )}
      {errorMessage ? (
        <p className="mt-4 max-w-[65ch] text-[#8b3028]" role="alert" id={errorId}>
          {errorMessage}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-4 max-w-[65ch] text-[#3c5b4b]" role="status">
          {notice}
        </p>
      ) : null}
      {recovery}
    </form>
  );
}
