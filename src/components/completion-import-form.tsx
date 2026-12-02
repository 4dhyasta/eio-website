"use client";

import { useActionState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { importCompletionsAction, type CompletionImportState } from "@/lib/actions/completion-import";
import { translate, type Language } from "@/lib/messages";

const initialState: CompletionImportState = {};

export function CompletionImportForm({ language }: { language: Language }) {
  const [state, formAction, pending] = useActionState(importCompletionsAction, initialState);
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);

  return (
    <form action={formAction} className="import-form">
      <button className="button button-outline" type="submit" disabled={pending}>
        {pending ? <LoaderCircle size={15} className="spin" /> : <Download size={15} />}
        {pending ? t("importPending") : t("importButton")}
      </button>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.notice && <p className="success-notice" role="status">{state.notice}</p>}
    </form>
  );
}
