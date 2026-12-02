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
- One-click TowerStats badge sync across EToH, TEA, and CSCD. Matching tower completions appear immediately; admins can remove incorrect entries.

## How to use

1. Sign up with a website username, Roblox username, and a password used only for eio-website. Never provide your Roblox password.
2. Update your profile and optionally upload a PNG/JPG profile picture or banner.
3. On your profile, use **Sync all badges** to check all three games at once. The website matches awarded badge IDs against its tower catalog.
4. Matched completions appear immediately in player rankings and tower victor lists. Contact an admin if a report needs correction or removal.

No TowerStats API key is required. To apply the Supabase migrations, open each linked `.sql` file, copy its entire contents into Supabase SQL Editor, and click **Run**—do not enter the filename as SQL. Run [the tower badge catalog migration](./supabase/migrations/202612020002_tower_badge_catalog.sql) first, then [the public completions migration](./supabase/migrations/202612020003_public_self_reported_completions.sql). The first loads known tower-badge IDs; the second makes synced completions visible publicly. Both can be run again safely.

## Tower data

Tower names and difficulties are based on [SCLP Towers](https://sclp.pro/?page=towers). TowerStats awarded badge IDs are matched to this catalog.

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
- Sinkronisasi badge TowerStats sekali klik untuk EToH, TEA, dan CSCD. Completion tower yang cocok langsung tampil; admin dapat menghapus data yang keliru.

## Cara menggunakan

1. Daftar dengan username web, username Roblox, dan password khusus untuk eio-website. Jangan pernah memberikan password Roblox.
2. Lengkapi profil dan, bila perlu, unggah foto profil atau banner PNG/JPG.
3. Di profil, tekan **Sinkronkan semua badge** untuk memeriksa ketiga game sekaligus. Website mencocokkan ID badge yang didapat dengan katalog tower.
4. Completion yang cocok langsung tampil di peringkat player dan daftar victor tower. Hubungi admin jika ada laporan yang perlu diperbaiki atau dihapus.

TowerStats API key tidak diperlukan. Di Supabase SQL Editor, jalankan `202612020002_tower_badge_catalog.sql`, lalu `202612020003_public_self_reported_completions.sql` dari folder `supabase/migrations`. Migration pertama memuat ID badge tower yang diketahui; migration kedua membuat hasil sync terlihat oleh publik. Keduanya aman dijalankan ulang.

Catatan: Supabase SQL Editor hanya menerima kode SQL. Buka file migration, salin seluruh isinya ke editor, lalu klik **Run**; jangan hanya mengetik nama file.

## Data tower

Nama dan difficulty tower mengacu pada [SCLP Towers](https://sclp.pro/?page=towers). Badge TowerStats dicocokkan dengan katalog berdasarkan game dan nama tower yang dinormalisasi.

Lihat [EToH Wiki](https://jtoh.fandom.com/wiki/Eternal_Towers_of_Hell_Wiki), [TEA Wiki](https://pom2.fandom.com/wiki/The_Eternal_Abyss), dan [CSCD Wiki](https://cscdroblox.fandom.com/wiki/Caleb%27s_Soul_Crushing_Domain) untuk informasi lebih lanjut.
