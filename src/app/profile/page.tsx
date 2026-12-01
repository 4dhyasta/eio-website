import Link from "next/link";
import { ArrowUpRight, Crown, ExternalLink, ImagePlus, Save, ShieldCheck, UserRound } from "lucide-react";
import { AppShell, AdminBadge } from "@/components/app-shell";
import { SectionHeading } from "@/components/section-heading";
import { signOutAction } from "@/lib/actions/auth";
import { updateProfileAction } from "@/lib/actions/profile";
import { getSignedInProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; access?: string; setup?: string }> }) {
  const params = await searchParams;
  const signedIn = await getSignedInProfile();
  if (!isSupabaseConfigured()) {
    return <AppShell><SectionHeading eyebrow="YOUR SPACE" title="Profile" description="Atur identitas komunitas dan tautkan profil Roblox-mu." /><SetupCard /></AppShell>;
  }
  if (!signedIn) {
    return <AppShell><SectionHeading eyebrow="YOUR SPACE" title="Profile" description="Login untuk mengelola profil komunitasmu." /><div className="content-card setup-card"><UserRound size={20} /><strong>Login untuk melanjutkan</strong><p>Profil hanya dapat diedit oleh pemilik akun.</p><Link className="button button-primary" href="/login">Login <ArrowUpRight size={14} /></Link></div></AppShell>;
  }
  const { profile } = signedIn;

  return (
    <AppShell>
      <SectionHeading eyebrow="YOUR SPACE" title="Profile settings" description="Kelola identitas web-mu. Password Roblox tidak pernah diminta atau disimpan." action={profile.role === "admin" ? <Link className="button button-outline" href="/admin"><Crown size={15} /> Admin console <ArrowUpRight size={14} /></Link> : undefined} />
      {params.saved && <div className="success-notice"><ShieldCheck size={16} /> Profil berhasil diperbarui.</div>}
      {params.access && <div className="form-error">Halaman admin hanya dapat diakses akun dengan role admin.</div>}
      <section className="content-card settings-card">
        <div className="settings-title"><div className="settings-icon"><UserRound size={17} /></div><div><h2>Public identity</h2><p>Informasi ini tampil di profil global komunitas.</p></div></div>
        <form action={updateProfileAction} className="settings-form">
          <div className="form-columns">
            <label className="field"><span>Username web</span><input className="text-input" name="username" defaultValue={profile.username} minLength={3} maxLength={20} required /><small>3–20 karakter; huruf, angka, underscore.</small></label>
            <label className="field"><span>Username Roblox</span><input className="text-input" name="robloxUsername" defaultValue={profile.roblox_username} maxLength={32} required /></label>
          </div>
          <label className="field"><span>Bio</span><textarea className="text-input" name="bio" defaultValue={profile.bio ?? ""} maxLength={240} rows={3} placeholder="Sedikit cerita tentang perjalanan obby-mu..." /><small>Maksimal 240 karakter.</small></label>
          <div className="settings-divider" />
          <div className="settings-title settings-subtitle"><div className="settings-icon"><ImagePlus size={17} /></div><div><h2>Profile visuals</h2><p>Gunakan URL gambar https yang bisa diakses publik.</p></div></div>
          <div className="form-columns">
            <label className="field"><span>Avatar / PFP URL</span><input className="text-input" type="url" name="avatarUrl" defaultValue={profile.avatar_url ?? ""} placeholder="https://..." /></label>
            <label className="field"><span>Banner URL</span><input className="text-input" type="url" name="bannerUrl" defaultValue={profile.banner_url ?? ""} placeholder="https://..." /></label>
          </div>
          <label className="field"><span>Link profil Roblox</span><input className="text-input" type="url" name="robloxUrl" defaultValue={profile.roblox_profile_url ?? ""} placeholder="https://www.roblox.com/users/..." /><small><ExternalLink size={12} /> Pastikan link mengarah ke profil Roblox-mu.</small></label>
          <div className="settings-divider" />
          <div className="settings-title settings-subtitle"><div className="settings-icon"><ShieldCheck size={17} /></div><div><h2>Account security</h2><p>Kosongkan jika tidak ingin mengganti password.</p></div></div>
          <label className="field password-field"><span>Password web baru</span><input className="text-input" type="password" name="newPassword" autoComplete="new-password" minLength={10} placeholder="Minimal 10 karakter" /></label>
          <div className="settings-actions"><span>{profile.role === "admin" && <AdminBadge />} Password tersimpan aman lewat Supabase Auth.</span><button className="button button-primary" type="submit"><Save size={15} /> Simpan perubahan</button></div>
        </form>
      </section>
      <form action={signOutAction} className="signout-form"><button type="submit">Logout</button></form>
    </AppShell>
  );
}

function SetupCard() {
  return <div className="content-card setup-card"><ShieldCheck size={20} /><strong>Backend belum dikonfigurasi</strong><p>Tambahkan project Supabase dan jalankan migration sebelum membuat atau mengedit profil.</p><Link href="/signup" className="text-link">Lihat halaman sign up <ArrowUpRight size={14} /></Link></div>;
}
