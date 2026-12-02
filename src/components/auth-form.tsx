"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState } from "react";
import { ArrowLeft, ArrowRight, KeyRound, UserRound } from "lucide-react";
import { signInAction, signUpAction, type AuthState } from "@/lib/actions/auth";
import { translate, type Language } from "@/lib/messages";

const initialState: AuthState = {};

export function AuthForm({ mode, language }: { mode: "login" | "signup"; language: Language }) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const isSignup = mode === "signup";
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);

  return (
    <div className="auth-page">
      <Link href="/" className="auth-back"><ArrowLeft size={15} /> {t("authBack")}</Link>
      <div className="auth-card">
        <div className="auth-logo"><Image src="/eio-logo.png" alt="" width={40} height={40} priority /></div>
        <div className="eyebrow"><span /> {t("eioMembers")}</div>
        <h1>{isSignup ? t("authSignupTitle") : t("authLoginTitle")}</h1>
        <p className="auth-subtitle">{isSignup ? t("authSignupSubtitle") : t("authLoginSubtitle")}</p>
        <form action={formAction} className="form-stack">
          {isSignup && (
            <label className="field">
              <span>{t("webUsername")}</span>
              <div className="input-wrap"><UserRound size={16} /><input name="username" type="text" autoComplete="username" minLength={3} maxLength={20} placeholder={t("usernameExample")} required /></div>
              <small>{t("usernameRules")}</small>
            </label>
          )}
          {isSignup && (
            <label className="field">
              <span>{t("robloxUsername")}</span>
              <div className="input-wrap"><UserRound size={16} /><input name="robloxUsername" type="text" autoComplete="off" maxLength={32} placeholder={t("robloxUsernamePlaceholder")} required /></div>
            </label>
          )}
          {!isSignup && (
            <label className="field">
              <span>{t("webUsername")}</span>
              <div className="input-wrap"><UserRound size={16} /><input name="username" type="text" autoComplete="username" placeholder={t("usernameExample")} required /></div>
            </label>
          )}
          <label className="field">
            <span>{t("webPassword")}</span>
            <div className="input-wrap"><KeyRound size={16} /><input name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={isSignup ? 10 : undefined} placeholder={isSignup ? t("signupPasswordPlaceholder") : t("loginPasswordPlaceholder")} required /></div>
            {isSignup && <small>{t("passwordUnique")}</small>}
          </label>
          {state.error && <div className="form-error" role="alert">{state.error}</div>}
          <button type="submit" className="button button-primary auth-submit" disabled={pending}>
            {pending ? t("wait") : isSignup ? t("createAccount") : t("login")}
            {!pending && <ArrowRight size={16} />}
          </button>
        </form>
        <div className="auth-switch">
          {isSignup ? t("alreadyHaveAccount") : t("notJoined")}
          <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? t("login") : t("createAccount")}</Link>
        </div>
        <p className="auth-footnote">{t("passwordSecurityNote")}</p>
      </div>
    </div>
  );
}
