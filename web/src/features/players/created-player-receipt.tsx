"use client";

import { useState } from "react";
import { secondaryClass } from "../access/private-workspace";
import type { CreatePlayerResult } from "./players-client";

/** Confirms the last registration. Its personal link exists only here, until the next one. */
export function CreatedPlayerReceipt({ result }: { result: CreatePlayerResult }) {
  const [copy, setCopy] = useState<"idle" | "copying" | "copied" | "failed">("idle");

  async function copyLink() {
    setCopy("copying");
    try {
      await navigator.clipboard.writeText(result.accessUrl);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <div className="mt-5 rounded-xl bg-[#e7efea] p-5">
      <p role="status" className="break-words [overflow-wrap:anywhere]">
        <strong>{result.player.name}</strong> está na lista, com nota {result.player.rating}.
      </p>
      <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[#3c5b4b]">
        Para a pessoa entrar e dar notas, envie o link de acesso dela. Ele aparece só agora; depois,
        gere outro no perfil.
      </p>
      <button
        type="button"
        className={`${secondaryClass} mt-4`}
        disabled={copy === "copying"}
        onClick={copyLink}
      >
        Copiar link de acesso
      </button>
      {copy === "copied" ? (
        <p role="status" className="mt-3 text-sm">
          Link copiado.
        </p>
      ) : null}
      {copy === "failed" ? (
        <>
          <p role="alert" className="mt-3 text-sm text-[#8b3028]">
            Não foi possível copiar. Selecione o link e copie manualmente.
          </p>
          <p className="mt-2 text-sm break-all select-all">{result.accessUrl}</p>
        </>
      ) : null}
    </div>
  );
}
