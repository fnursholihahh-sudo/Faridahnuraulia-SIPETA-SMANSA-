# Security Specification — SIPETA SMANSA Firestore Rules

## Data Invariants
1. Pengajuan kunjungan (`visit_requests/{regNumber}`) wajib dibuat atomik bersama proyeksi status publik non-sensitif (`visit_status/{regNumber}`) dan entri riwayat awal (`visit_status/{regNumber}/history/initial`).
2. Status awal pengajuan publik wajib `MENUNGGU PERSETUJUAN` tanpa catatan admin (`adminNote == ""`) dan tanpa identitas pemverifikasi (`reviewedByUid == ""`, `reviewedByName == ""`).
3. Dokumen `visit_requests` memuat PII (`email`, `phone`) sehingga `get`, `list`, `update`, dan `delete` **hanya** diizinkan untuk admin aktif (`isAdmin()`).
4. Dokumen `visit_status` tidak mengandung `email` maupun `phone`; hanya `get` per nomor registrasi unik (`SMANSA-...`) yang dibuka publik, sementara `list` ditutup (`false`).
5. Semua field `createdAt`, `submittedAt`, dan `updatedAt` wajib sama dengan `request.time` (server timestamp).
6. Penolakan (`status == 'DITOLAK'`) wajib menyertakan `adminNote` minimal 5 karakter.
7. Tidak ada password plaintext di Firestore; autentikasi admin menggunakan Firebase Auth (Google Sign-In terverifikasi) dengan `admins/{uid}` sebagai sumber kebenaran peran.
8. Pengguna tidak boleh mempromosikan dirinya sendiri menjadi `admin` atau `super_admin` (kecuali email bootstrap runtime yang telah diverifikasi: `email_verified == true`).

## Dirty Dozen Attack Payloads
1. **Unauthenticated List PII**: Anonymous visitor runs `getDocs(collection(db, 'visit_requests'))` -> `PERMISSION_DENIED`.
2. **Unauthenticated Get PII**: Anonymous visitor runs `getDoc(doc(db, 'visit_requests', 'SMANSA-20261220-ABCD'))` -> `PERMISSION_DENIED`.
3. **Self-Approve on Create**: Visitor creates `visit_requests/SMANSA-20261220-HACK` with `status: "DISETUJUI"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Visitor creates `visit_requests` with extra field `isAdminApproved: true` -> `PERMISSION_DENIED`.
5. **Orphan Request Without Status**: Visitor creates `visit_requests/{reg}` without matching `visit_status/{reg}` in same batch -> `PERMISSION_DENIED`.
6. **Public Status Scraping**: Visitor runs `getDocs(collection(db, 'visit_status'))` -> `PERMISSION_DENIED`.
7. **Visitor Mutating Status**: Visitor updates `visit_status/{reg}` to `status: "DISETUJUI"` -> `PERMISSION_DENIED`.
8. **Empty Rejection Reason**: Admin updates `visit_requests/{reg}` to `status: "DITOLAK"` with `adminNote: ""` -> `PERMISSION_DENIED`.
9. **Spoofed Timestamp**: Visitor creates `visit_requests/{reg}` with client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Visitor creates `visit_requests/invalid_id_without_prefix` or 200-char ID -> `PERMISSION_DENIED`.
11. **Privilege Escalation**: Authenticated non-admin writes `admins/{uid}` with `role: "super_admin"` -> `PERMISSION_DENIED`.
12. **Email Spoofing Without Verification**: Signed-in user with matching email string but `email_verified: false` accesses `visit_requests` -> `PERMISSION_DENIED`.
