import { getActiveDocuments } from "./knowledge.js";
import { CURRENT_ROLE, ROLE_NAMES, PERMISSIONS, hasPermission } from "../core/rbac.js";

import { getDocumentsRequest, getLettersRequest } from "../api.js";


function escapeHTML(value) {

    const element = document.createElement("div");

    element.textContent = String(value ?? "");

    return element.innerHTML;
}

function formatDate(value) {

    if (!value) return "—";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

export function renderDashboard() {

    setTimeout(loadActiveDocumentsSummary, 0);
    setTimeout(loadLettersSummary, 0);

    const activeDocuments = getActiveDocuments();

    // Check if the user has permission to view recent letters
    const canViewRecentLetters = hasPermission(
        PERMISSIONS.VIEW_RECENT_LETTERS
    );

    // Check if the user has permission to manage extraction
    const canManageExtraction = hasPermission(
        PERMISSIONS.MANAGE_EXTRACTION
    );

    // Check if the user has permission to view letter statistics
    const canViewStatistics = hasPermission(
        PERMISSIONS.VIEW_LETTER_STATISTICS
    );

    return `
        <h1>Dashboard</h1>

        <p class="dashboard-greeting">
            Selamat datang,
            <strong>${ROLE_NAMES[CURRENT_ROLE] || "Pengguna"}!</strong>
        </p>

        <!-- Hero Section -->
        <div class="hero">
            <small class="hero-label">
                ASISTEN ADMINISTRASI ORGANISASI
            </small>

            <h1>HaloMin aja!</h1>

            <p>
                Kelola persuratan dan temukan informasi
                organisasi dengan bantuan AI.
            </p>
        </div>

        <!-- Statistics -->
        <div class="grid dashboard-stats ${!canViewStatistics ? "limited-stats" : ""}">

            ${canViewStatistics ? `

                <div class="card">
                    <div class="stat-icon">📥</div>
                    <small>Surat Masuk</small>
                    <div class="stat" id="dashboard-incoming-stat">—</div>
                    <small>Total surat masuk</small>
                </div>

                <div class="card">
                    <div class="stat-icon">📤</div>
                    <small>Surat Keluar</small>
                    <div class="stat" id="dashboard-outgoing-stat">—</div>
                    <small>Total surat keluar</small>
                </div>

            ` : ""}

            <!-- AD/ART -->

            <div class="card">
                <div class="stat-icon">📖</div>
                <small>AD/ART Aktif</small>
                <div class="stat" id="dashboard-adart-stat">—</div>
                <small class="document-status" id="dashboard-adart-status">
                    Memuat status dokumen...
                </small>
            </div>


            <!-- Pedoman Administrasi -->

            <div class="card">
                <div class="stat-icon">📄</div>
                <small>Pedoman Administrasi</small>
                <div class="stat" id="dashboard-admin-stat">—</div>
                <small class="document-status" id="dashboard-admin-status">
                    Memuat status dokumen...
                </small>
            </div>
        </div>

        <!-- Quick Access -->
        <h2>Akses Cepat</h2>

        <div class="two">
            ${canManageExtraction ? `

                <button class="quick-card" data-page="extraction">
                    <div class="quick-icon">📄</div>

                    <h3>Ekstraksi Surat</h3>

                    <p>
                        Upload PDF dan ekstrak informasi
                        surat secara otomatis.
                    </p>
                </button>
            ` : ""}

            <button class="quick-card" data-page="chat">
                <div class="quick-icon">💬</div>

                <h3>Tanya Min!</h3>

                <p>
                    Temukan jawaban berdasarkan
                    AD/ART organisasi.
                </p>
            </button>

        </div>

        <!-- Recent Letters -->
        ${canViewRecentLetters ? `

            <div class="recent-letters">

                <div class="section-heading">

                    <h2>Surat Terbaru</h2>

                    <button class="secondary" data-page="archive">
                        Lihat Semua
                    </button>

                </div>

                <div class="card">
                    <div class="tablewrap">

                        <table>
                            <thead>
                                <tr>
                                    <th>Perihal</th>
                                    <th>Jenis</th>
                                    <th>Tanggal</th>
                                </tr>
                            </thead>

                            <tbody id="dashboard-recent-letters">
                                <tr>
                                    <td colspan="3" class="dashboard-empty">
                                        Memuat data surat...
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                    </div>
                </div>

            </div>

        ` : ""}

    `;
}

async function loadLettersSummary() {
    const incomingStat = document.getElementById("dashboard-incoming-stat");
    const outgoingStat = document.getElementById("dashboard-outgoing-stat");
    const recentBody = document.getElementById("dashboard-recent-letters");

    if (!incomingStat && !outgoingStat && !recentBody) return;

    try {
        const data = await getLettersRequest();
        const list = Array.isArray(data) ? data : (data.letters || data.items || []);

        const incomingCount = list.filter(item => item.letter_type === "Surat Masuk").length;
        const outgoingCount = list.filter(item => item.letter_type === "Surat Keluar").length;

        if (incomingStat) incomingStat.textContent = incomingCount;
        if (outgoingStat) outgoingStat.textContent = outgoingCount;

        if (recentBody) {
            const recentLetters = list.slice(0, 3);

            recentBody.innerHTML = recentLetters.length > 0
                ? recentLetters.map(item => `
                    <tr>
                        <td>${escapeHTML(item.subject || "—")}</td>
                        <td>${escapeHTML(item.letter_type || "—")}</td>
                        <td>${formatDate(item.letter_date)}</td>
                    </tr>
                `).join("")
                : `
                    <tr>
                        <td colspan="3" class="dashboard-empty">
                            Belum ada surat yang diarsipkan.
                        </td>
                    </tr>
                `;
        }
    } catch (error) {
        if (incomingStat) incomingStat.textContent = "—";
        if (outgoingStat) outgoingStat.textContent = "—";
        if (recentBody) {
            recentBody.innerHTML = `
                <tr>
                    <td colspan="3" class="dashboard-empty">
                        Gagal memuat data surat.
                    </td>
                </tr>
            `;
        }
    }
}

async function loadActiveDocumentsSummary() {
    const adartStat = document.getElementById("dashboard-adart-stat");
    const adartStatus = document.getElementById("dashboard-adart-status");
    const adminStat = document.getElementById("dashboard-admin-stat");
    const adminStatus = document.getElementById("dashboard-admin-status");

    if (!adartStat && !adminStat) return;

    try {
        const data = await getDocumentsRequest();
        const list = Array.isArray(data) ? data : (data.documents || data.items || []);

        const activeADART = list.find(doc => doc.category === "ad_art" && (doc.is_active ?? doc.active));
        const activeAdmin = list.find(doc => doc.category === "administration" && (doc.is_active ?? doc.active));

        if (adartStat && adartStatus) {
            if (activeADART) {
                adartStat.textContent = activeADART.title || activeADART.filename || "AD/ART Organisasi";
                adartStatus.textContent = `Aktif · Versi ${activeADART.version ?? 1}`;
            } else {
                adartStat.textContent = "—";
                adartStatus.textContent = "Belum ada dokumen aktif";
            }
        }

        if (adminStat && adminStatus) {
            if (activeAdmin) {
                adminStat.textContent = activeAdmin.title || activeAdmin.filename || "Pedoman Administrasi";
                adminStatus.textContent = `Aktif · Versi ${activeAdmin.version ?? 1}`;
            } else {
                adminStat.textContent = "—";
                adminStatus.textContent = "Belum ada dokumen aktif";
            }
        }
    } catch (error) {
        if (adartStatus) adartStatus.textContent = "Gagal memuat dokumen";
        if (adminStatus) adminStatus.textContent = "Gagal memuat dokumen";
    }
}
