<p align="center">
  <img src="./public/eio-logo.png" alt="eio-website icon" width="144" height="144" style="border-radius: 28px; object-fit: cover;">
</p>

<p align="center">
  <a href="https://discord.gg/VBuWVhnqj6">
    <img src="https://dcbadge.limes.pink/api/server/VBuWVhnqj6" alt="Join the EIO Discord">
  </a>
</p>

# eio-website

**Elite Indonesian Obbyist** is a community website for Roblox obby players. It helps the community track tower completions in:

- **EToH** — Eternal Towers of Hell
- **TEA** — The Eternal Abyss
- **CSCD** — Caleb's Soul Crushing Domain

## Features

- **Dashboard** with community information and online Discord members.
- **Player List** with public profiles and each player's hardest recorded completion.
- **Tower List** with tower difficulties, community-reported victors, and links to the Roblox games.
- **Profiles** with a bio, Roblox profile link, profile picture, and banner.
- **English and Indonesian** language options.
- A community-maintained Roblox badge catalog and a self-reported completion tracker. Reports appear immediately; admins can remove incorrect entries.

## How to use

1. Sign up with a website username, Roblox username, and a password used only for eio-website. Never provide your Roblox password.
2. Update your profile and optionally upload a PNG/JPG profile picture or banner.
3. On your profile, select the towers you have completed. The linked Roblox badge catalog can help you identify a tower; completion reports are not automatically verified by Roblox.
4. Reports appear immediately in player rankings and tower victor lists. Include an optional proof link, and contact an admin if a report needs correction or removal.

Before deploying this tracker, apply `202612020002_tower_badge_catalog.sql` and `202612020003_public_self_reported_completions.sql` from `supabase/migrations` to your Supabase project.

## Tower data

Tower names and difficulties are based on [SCLP Towers](https://sclp.pro/?page=towers). The badge catalog is provided as a reference only; completion reports are self-reported and are not automatically verified by Roblox.

See the [EToH Wiki](https://jtoh.fandom.com/wiki/Eternal_Towers_of_Hell_Wiki), [TEA Wiki](https://pom2.fandom.com/wiki/The_Eternal_Abyss), and [CSCD Wiki](https://cscdroblox.fandom.com/wiki/Caleb%27s_Soul_Crushing_Domain) for more information.

---

## Bahasa Indonesia

**Elite Indonesian Obbyist** adalah website komunitas untuk pemain obby Roblox. Website ini membantu komunitas mencatat completion tower di:

- **EToH** — Eternal Towers of Hell
- **TEA** — The Eternal Abyss
- **CSCD** — Caleb's Soul Crushing Domain

## Fitur

- **Dashboard** dengan informasi komunitas dan anggota Discord yang sedang online.
- **Player List** dengan profil publik dan completion terberat yang dicatat setiap pemain.
- **Tower List** dengan difficulty tower, victor yang dilaporkan komunitas, dan tautan ke game Roblox.
- **Profil** dengan bio, tautan profil Roblox, foto profil, dan banner.
- Pilihan bahasa **English dan Indonesia**.
- Katalog badge Roblox sebagai referensi dan tracker completion mandiri. Laporan langsung tampil; admin dapat menghapus data yang keliru.

## Cara menggunakan

1. Daftar dengan username web, username Roblox, dan password khusus untuk eio-website. Jangan pernah memberikan password Roblox.
2. Lengkapi profil dan, bila perlu, unggah foto profil atau banner PNG/JPG.
3. Di profil, pilih tower yang sudah kamu selesaikan. Katalog badge Roblox yang tertaut dapat membantu mengenali tower; laporan completion tidak diverifikasi otomatis oleh Roblox.
4. Laporan langsung masuk ke peringkat player dan daftar victor tower. Sertakan tautan bukti bila ada, dan hubungi admin jika laporan perlu diperbaiki atau dihapus.

Sebelum tracker ini digunakan, terapkan migration `202612020002_tower_badge_catalog.sql` dan `202612020003_public_self_reported_completions.sql` dari `supabase/migrations` ke project Supabase.

## Data tower

Nama dan difficulty tower mengacu pada [SCLP Towers](https://sclp.pro/?page=towers). Katalog badge hanya sebagai referensi; laporan completion dibuat sendiri oleh pemain dan tidak diverifikasi otomatis oleh Roblox.

Lihat [EToH Wiki](https://jtoh.fandom.com/wiki/Eternal_Towers_of_Hell_Wiki), [TEA Wiki](https://pom2.fandom.com/wiki/The_Eternal_Abyss), dan [CSCD Wiki](https://cscdroblox.fandom.com/wiki/Caleb%27s_Soul_Crushing_Domain) untuk informasi lebih lanjut.
