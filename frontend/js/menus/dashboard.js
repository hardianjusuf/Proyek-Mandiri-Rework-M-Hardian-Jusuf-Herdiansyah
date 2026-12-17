import { getActiveDocuments } from "./knowledge.js";
import { batchHistory } from "./extraction.js";
import { CURRENT_ROLE, ROLE_NAMES, PERMISSIONS, hasPermission } from "../core/rbac.js";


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

export function getArchives() {

    return batchHistory.filter(item =>
        item.status === "Diarsipkan" &&
        !item.archiveDeleted
    );
}

export function renderDashboard() {
    const archives = getArchives();

    const incomingCount = archives.filter(
        item => item.type === "Surat Masuk"
    ).length;

    const outgoingCount = archives.filter(
        item => item.type === "Surat Keluar"
    ).length;

    const recentLetters = [...archives]
        .reverse()
        .slice(0, 3);


    const activeDocuments = getActiveDocuments();

    const activeADART = activeDocuments.find(
        item => item.category === "ad_art"
    );

    const activeAdministration = activeDocuments.find(
        item => item.category === "administration"
    );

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
                    <div class="stat">${incomingCount}</div>
                    <small>Total surat masuk</small>
                </div>

                <div class="card">
                    <div class="stat-icon">📤</div>
                    <small>Surat Keluar</small>
                    <div class="stat">${outgoingCount}</div>
                    <small>Total surat keluar</small>
                </div>

            ` : ""}

            <!-- AD/ART -->

            <div class="card">
                <div class="stat-icon">📖</div>
                <small>AD/ART Aktif</small>
                <div class="stat">
                    ${activeADART
            ? escapeHTML(activeADART.period)
            : "—"
        }
                </div>
                <small class="document-status">
                    ${activeADART
            ? `Aktif · Versi ${activeADART.version}`
            : "Belum ada dokumen aktif"
        }
                </small>
            </div>


            <!-- Pedoman Administrasi -->

            <div class="card">
                <div class="stat-icon">📄</div>

                <small>Pedoman Administrasi</small>
                <div class="stat">
                    ${activeAdministration
            ? escapeHTML(activeAdministration.period)
            : "—"
        }
                </div>
                <small class="document-status">
                    ${activeAdministration
            ? `Aktif · Versi ${activeAdministration.version}`
            : "Belum ada dokumen aktif"
        }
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

                            <tbody>

                                ${recentLetters.length > 0

                ? recentLetters.map(item => `
                                        <tr>

                                            <td>
                                                ${escapeHTML(item.details?.subject || "—")}
                                            </td>

                                            <td>
                                                ${escapeHTML(item.type)}
                                            </td>

                                            <td>
                                                ${formatDate(item.details?.letterDate)}
                                            </td>

                                        </tr>
                                    `).join("")

                : `
                                        <tr>
                                            <td colspan="3" class="dashboard-empty">
                                                Belum ada surat yang diarsipkan.
                                            </td>
                                        </tr>
                                    `
            }

                            </tbody>
                        </table>

                    </div>
                </div>

            </div>

        ` : ""}

    `;
}