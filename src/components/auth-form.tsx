"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState } from "react";
import { ArrowLeft, ArrowRight, KeyRound, UserRound } from "lucide-react";
import { signInAction, signUpAction, type AuthState } from "@/lib/actions/auth";

const initialState: AuthState = {};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const isSignup = mode === "signup";

  return (
    <div className="auth-page">
      <Link href="/" className="auth-back"><ArrowLeft size={15} /> Kembali ke dashboard</Link>
      <div className="auth-card">
        <div className="auth-logo"><Image src="/eio-logo.png" alt="" width={40} height={40} priority /></div>
        <div className="eyebrow"><span /> EIO-WEBSITE MEMBERS</div>
        <h1>{isSignup ? "Mulai perjalananmu." : "Selamat datang lagi."}</h1>
        <p className="auth-subtitle">{isSignup ? "Buat akun untuk mencatat progress dan jadi bagian dari komunitas." : "Masuk untuk melihat profil dan progress obby-mu."}</p>
        <form action={formAction} className="form-stack">
          {isSignup && (
            <label className="field">
              <span>Username web</span>
              <div className="input-wrap"><UserRound size={16} /><input name="username" type="text" autoComplete="username" minLength={3} maxLength={20} placeholder="contoh: keenuy" required /></div>
              <small>3–20 karakter · huruf, angka, underscore</small>
            </label>
          )}
          {isSignup && (
            <label className="field">
              <span>Username Roblox</span>
              <div className="input-wrap"><UserRound size={16} /><input name="robloxUsername" type="text" autoComplete="off" maxLength={32} placeholder="username Roblox kamu" required /></div>
            </label>
          )}
          {!isSignup && (
            <label className="field">
              <span>Username web</span>
              <div className="input-wrap"><UserRound size={16} /><input name="username" type="text" autoComplete="username" placeholder="username kamu" required /></div>
            </label>
          )}
          <label className="field">
            <span>Password web</span>
            <div className="input-wrap"><KeyRound size={16} /><input name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={isSignup ? 10 : undefined} placeholder={isSignup ? "Minimal 10 karakter" : "Masukkan password"} required /></div>
            {isSignup && <small>Gunakan password unik yang tidak dipakai di Roblox.</small>}
          </label>
          {state.error && <div className="form-error" role="alert">{state.error}</div>}
          <button type="submit" className="button button-primary auth-submit" disabled={pending}>
            {pending ? "Tunggu sebentar..." : isSignup ? "Buat akun" : "Login"}
            {!pending && <ArrowRight size={16} />}
          </button>
        </form>
        <div className="auth-switch">
          {isSignup ? "Sudah punya akun?" : "Belum bergabung?"}
          <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Login" : "Buat akun"}</Link>
        </div>
        <p className="auth-footnote">Jangan pernah bagikan password Roblox. eio-website hanya meminta username Roblox untuk profil.</p>
      </div>
    </div>
  );
}
