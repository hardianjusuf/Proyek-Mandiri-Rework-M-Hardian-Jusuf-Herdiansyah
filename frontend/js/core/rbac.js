
/* ========================================
   1. ROLE DEFINITIONS
======================================== */

export const ROLES = Object.freeze({
    CHAIRMAN: "chairman",
    SECRETARY: "secretary",
    BOARD_MEMBER: "board_member"
});


export const ROLE_NAMES = Object.freeze({
    [ROLES.CHAIRMAN]: "Ketua",
    [ROLES.SECRETARY]: "Sekretaris",
    [ROLES.BOARD_MEMBER]: "Pengurus"
});


/* ========================================
   2. CURRENT USER SESSION
======================================== */

let currentUser = null;

export let CURRENT_ROLE = null;


// Menyimpan pengguna yang berhasil login
export function setCurrentUser(user) {

    if (!user || !Object.values(ROLES).includes(user.role)) {
        throw new Error("Role pengguna tidak valid.");
    }

    currentUser = {
        username: user.username,
        role: user.role
    };

    CURRENT_ROLE = user.role;

}


// Mendapatkan pengguna saat ini
export function getCurrentUser() {

    return currentUser ? { ...currentUser } : null;

}


// Memeriksa status login
export function isAuthenticated() {

    return currentUser !== null;

}


// Menghapus session pengguna
export function clearCurrentUser() {

    currentUser = null;

    CURRENT_ROLE = null;

}


/* ========================================
   3. PERMISSION DEFINITIONS
======================================== */

export const PERMISSIONS = Object.freeze({

    // Dashboard
    VIEW_DASHBOARD: "view_dashboard",
    VIEW_LETTER_STATISTICS: "view_letter_statistics",
    VIEW_RECENT_LETTERS: "view_recent_letters",

    // Ekstraksi Surat
    MANAGE_EXTRACTION: "manage_extraction",

    // Arsip Surat
    VIEW_ARCHIVE: "view_archive",
    DELETE_LETTER: "delete_letter",
    EXPORT_ARCHIVE: "export_archive",
    RESET_ARCHIVE: "reset_archive",

    // Tanya Min!
    USE_CHAT: "use_chat",

    // Sumber Dokumen
    VIEW_DOCUMENTS: "view_documents",
    VIEW_DOCUMENT_HISTORY: "view_document_history",
    DOWNLOAD_DOCUMENTS: "download_documents",
    MANAGE_DOCUMENTS: "manage_documents"

});


/* ========================================
   4. ROLE PERMISSIONS
======================================== */

const ROLE_PERMISSIONS = {

    // Ketua: Full Access
    [ROLES.CHAIRMAN]: Object.values(PERMISSIONS),


    // Sekretaris: Full Access kecuali reset arsip
    [ROLES.SECRETARY]: Object.values(PERMISSIONS).filter(
        permission => permission !== PERMISSIONS.RESET_ARCHIVE
    ),


    // Pengurus: Limited Access
    [ROLES.BOARD_MEMBER]: [

        PERMISSIONS.VIEW_DASHBOARD,

        PERMISSIONS.USE_CHAT,

        PERMISSIONS.VIEW_DOCUMENTS,
        PERMISSIONS.DOWNLOAD_DOCUMENTS

    ]

};


/* ========================================
   5. PAGE PERMISSIONS
======================================== */

const PAGE_PERMISSIONS = {

    dashboard: PERMISSIONS.VIEW_DASHBOARD,

    extraction: PERMISSIONS.MANAGE_EXTRACTION,

    archive: PERMISSIONS.VIEW_ARCHIVE,

    chat: PERMISSIONS.USE_CHAT,

    knowledge: PERMISSIONS.VIEW_DOCUMENTS

};


/* ========================================
   6. DAILY CHAT QUOTA
======================================== */

const CHAT_QUOTAS = {

    [ROLES.CHAIRMAN]: Infinity,

    [ROLES.SECRETARY]: Infinity,

    [ROLES.BOARD_MEMBER]: 5

};


/* ========================================
   7. RBAC UTILITIES
======================================== */

// Mendapatkan nama role
export function getRoleName(role = CURRENT_ROLE) {

    return ROLE_NAMES[role] || "Pengguna";

}


// Memeriksa hak akses fitur
export function hasPermission(
    permission,
    role = CURRENT_ROLE
) {

    return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;

}


// Memeriksa hak akses halaman
export function canAccessPage(
    page,
    role = CURRENT_ROLE
) {

    const permission = PAGE_PERMISSIONS[page];

    if (!permission) return false;

    return hasPermission(permission, role);

}


// Mendapatkan batas kuota chatbot
export function getChatQuota(role = CURRENT_ROLE) {

    return CHAT_QUOTAS[role] ?? 0;

}


// Memeriksa apakah pengguna memiliki kuota terbatas
export function hasLimitedQuota(role = CURRENT_ROLE) {

    return Number.isFinite(getChatQuota(role));

}
