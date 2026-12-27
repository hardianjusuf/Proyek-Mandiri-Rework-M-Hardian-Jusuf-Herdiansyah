import {
  apiFetch,
  getLettersRequest,
  deleteLetterRequest,
  downloadLetterBlob
} from "../api.js";
import { PERMISSIONS, hasPermission } from "../core/rbac.js";


/* ========================================
1. RENDER PAGE
======================================== */

export function renderArchive() {

  // Cek hak akses untuk menampilkan tombol reset arsip 
  const canResetArchive = hasPermission(
    PERMISSIONS.RESET_ARCHIVE
  );

  return `
        <section class="archive-page">

            <div class="section-heading">
                <h1>Arsip Surat</h1>
                <p>
                    Kelola, telusuri, dan unduh arsip
                    persuratan organisasi.
                </p>
            </div>

            <!-- Statistics -->
            <div class="grid archive-stats">

                <div class="card">
                    <small>Total Surat</small>
                    <h2 id="archive-total">0</h2>
                </div>

                <div class="card">
                    <small>Surat Masuk</small>
                    <h2 id="archive-incoming">0</h2>
                </div>

                <div class="card">
                    <small>Surat Keluar</small>
                    <h2 id="archive-outgoing">0</h2>
                </div>

            </div>

            <!-- Archive List -->
            <div class="card">

                <div class="archive-header">

                    <h2>Daftar Arsip Surat</h2>

                    <div class="archive-toolbar">

                        <button
                            id="export-csv"
                            class="secondary"
                            disabled
                        >
                            Export CSV
                        </button>

                        <button
                            id="backup-archive"
                            class="secondary"
                            disabled
                            title="Unduh seluruh metadata dan dokumen surat"
                        >
                            Download ZIP
                        </button>

                    </div>

                </div>

                <!-- Filter -->
                <div class="archive-filters">

                    <button
                        class="archive-filter active"
                        data-filter="all"
                    >
                        Semua Surat
                    </button>

                    <button
                        class="archive-filter"
                        data-filter="incoming"
                    >
                        Surat Masuk
                    </button>

                    <button
                        class="archive-filter"
                        data-filter="outgoing"
                    >
                        Surat Keluar
                    </button>

                </div>

                <!-- Search -->
                <input
                    type="search"
                    id="archive-search"
                    placeholder="Cari nomor, perihal, atau pengirim surat..."
                >

                <!-- Table -->
                <div id="archive-content"></div>

                <small id="archive-count"></small>

            </div>

            <!-- Data Management -->
            ${canResetArchive ? `
              <div class="card archive-management">

                  <h2>Pengelolaan Data</h2>

                  <p>
                      Lakukan backup arsip sebelum memulai
                      periode kepengurusan baru.
                      Reset akan menghapus seluruh arsip
                      dan mengulang penomoran agenda.
                  </p>

                  <div class="archive-management-actions">

                      <button
                          id="reset-archive"
                          class="danger-outline"
                          disabled
                      >
                          Reset Seluruh Arsip
                      </button>

                  </div>

              </div>
            ` : ""}

        </section>
    `;
}


/* ========================================
2. INITIALIZATION
======================================== */

export function initArchive() {

  const $ = id => document.getElementById(id);

  const content = $("archive-content");
  const searchInput = $("archive-search");
  const exportButton = $("export-csv");
  const resetButton = $("reset-archive");

  let activeFilter = "all";
  let archivesData = [];


  /* ========================================
3. DATA (FROM BACKEND API)
  ======================================== */

  async function fetchArchives() {
    content.innerHTML = `<div class="archive-empty">Memuat data arsip...</div>`;

    try {
      archivesData = await getLettersRequest();
      refresh();
    } catch (err) {
      content.innerHTML = `<div class="archive-empty">${err.message || "Gagal memuat arsip surat."}</div>`;
    }
  }

  function getArchives() {
    return archivesData;
  }

  function getFilteredArchives() {

    const keyword = searchInput.value
      .trim()
      .toLowerCase();

    return getArchives().filter(item => {

      const matchesType =
        activeFilter === "all" ||
        (
          activeFilter === "incoming" &&
          item.letter_type === "Surat Masuk"
        ) ||
        (
          activeFilter === "outgoing" &&
          item.letter_type === "Surat Keluar"
        );

      const searchableText = [
        item.agenda_number,
        item.archive_name,
        item.letter_type,
        item.letter_number,
        item.party,
        item.subject
      ].join(" ").toLowerCase();

      return matchesType &&
        searchableText.includes(keyword);
    });
  }


  /* ========================================
4. STATISTICS
  ======================================== */

  function updateStatistics() {

    const archives = getArchives();

    $("archive-total").textContent =
      archives.length;

    $("archive-incoming").textContent =
      archives.filter(item =>
        item.letter_type === "Surat Masuk"
      ).length;

    $("archive-outgoing").textContent =
      archives.filter(item =>
        item.letter_type === "Surat Keluar"
      ).length;

    exportButton.disabled = archives.length === 0;

    if (resetButton) {
      resetButton.disabled = archives.length === 0;
    }
  }


  /* ========================================
5. RENDER TABLE
  ======================================== */

  function renderTable() {

    const archives = getFilteredArchives();

    content.replaceChildren();

    $("archive-count").textContent =
      `Menampilkan ${archives.length} dari ` +
      `${getArchives().length} surat`;

    if (!archives.length) {

      const empty = document.createElement("div");

      empty.className = "archive-empty";

      empty.textContent = getArchives().length
        ? "Tidak ada surat yang sesuai dengan pencarian."
        : "Belum ada surat yang diarsipkan.";

      content.appendChild(empty);

      return;
    }

    const wrapper = document.createElement("div");

    wrapper.className = "archive-table-wrapper";

    const table = document.createElement("table");

    table.innerHTML = `
            <thead>
                <tr>
                    <th>No. Agenda</th>
                    <th>Tanggal Surat</th>
                    <th>No. Surat</th>
                    <th>Pengirim / Tujuan</th>
                    <th>Perihal</th>
                    <th>Jenis</th>
                    <th>Aksi</th>
                    <th>PDF</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

    const tbody = table.querySelector("tbody");

    archives.forEach(item => {

      const row = document.createElement("tr");

      const values = [
        String(item.agenda_number || "").padStart(3, "0"),
        item.letter_date,
        item.letter_number,
        item.party,
        item.subject
      ];

      values.forEach(value => {

        const cell = document.createElement("td");

        cell.textContent = value || "—";

        row.appendChild(cell);
      });

      // Letter Type
      const typeCell = document.createElement("td");

      const badge = document.createElement("span");

      badge.className =
        item.letter_type === "Surat Masuk"
          ? "archive-badge incoming"
          : "archive-badge outgoing";

      badge.textContent = item.letter_type;

      typeCell.appendChild(badge);

      row.appendChild(typeCell);

      // Actions
      const actionCell = document.createElement("td");

      const actions = document.createElement("div");

      actions.className = "archive-row-actions";

      const viewButton = document.createElement("button");

      viewButton.className = "archive-detail";
      viewButton.textContent = "Detail";

      viewButton.addEventListener("click", () => {
        viewArchive(item);
      });

      const deleteButton = document.createElement("button");

      deleteButton.className = "archive-delete";
      deleteButton.textContent = "Hapus";

      deleteButton.addEventListener("click", () => {
        deleteArchive(item);
      });

      actions.append(viewButton, deleteButton);

      actionCell.appendChild(actions);

      row.appendChild(actionCell);


      // PDF Column
      const pdfCell = document.createElement("td");

      const pdfButton = document.createElement("button");

      pdfButton.className = "archive-pdf";

      pdfButton.textContent = "Lihat PDF";

      pdfButton.addEventListener("click", () => {
        viewPDF(item);
      });

      pdfCell.appendChild(pdfButton);

      row.appendChild(pdfCell);

      tbody.appendChild(row);

    });

    wrapper.appendChild(table);

    content.appendChild(wrapper);
  }


  /* ========================================
6. VIEW ARCHIVE
  ======================================== */

  function viewArchive(item) {

    const dialog = document.createElement("dialog");

    dialog.className = "archive-dialog";

    const title = document.createElement("h2");

    title.textContent = "Detail Surat";

    dialog.appendChild(title);

    const fields = [
      ["Jenis Surat", item.letter_type],
      ["No. Agenda", item.agenda_number],
      ["Tanggal Surat", item.letter_date],
      ["No. Surat", item.letter_number],
      [
        item.letter_type === "Surat Masuk"
          ? "Pengirim"
          : "Dikirim Kepada",
        item.party
      ],
      ["Perihal", item.subject],
      ["File Surat", item.archive_name]
    ];

    if (item.letter_type === "Surat Masuk") {

      fields.splice(2, 0, [
        "Tanggal Terima",
        item.received_date
      ]);
    }

    fields.forEach(([label, value]) => {

      const row = document.createElement("div");

      row.className = "archive-detail-row";

      const labelElement =
        document.createElement("small");

      labelElement.textContent = label;

      const valueElement =
        document.createElement("span");

      valueElement.textContent = value || "—";

      row.append(labelElement, valueElement);

      dialog.appendChild(row);
    });

    const closeButton = document.createElement("button");

    closeButton.className = "secondary full-button";

    closeButton.textContent = "Tutup";

    closeButton.addEventListener("click", () => {
      dialog.close();
    });

    dialog.appendChild(closeButton);

    dialog.addEventListener("close", () => {
      dialog.remove();
    });

    document.body.appendChild(dialog);

    dialog.showModal();
  }


  /* ========================================
7. VIEW PDF (API DOWNLOAD BLOB)
  ======================================== */

  async function viewPDF(item) {
    try {
      const pdfBlob = await downloadLetterBlob(item.id);
      const pdfUrl = URL.createObjectURL(pdfBlob);

      window.open(pdfUrl, "_blank", "noopener,noreferrer");

      // Bersihkan URL sementara setelah 5 menit.
      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 300000);
    } catch (err) {
      window.alert(err.message || "File PDF tidak tersedia.");
    }
  }


  /* ========================================
8. DELETE ARCHIVE (API SOFT DELETE)
  ======================================== */

  async function deleteArchive(item) {

    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus surat "${item.archive_name}"?`
    );

    if (!confirmed) return;

    try {
      await deleteLetterRequest(item.id);
      await fetchArchives();
    } catch (err) {
      window.alert(err.message || "Gagal menghapus surat.");
    }
  }


  /* ========================================
9. EXPORT CSV
  ======================================== */

  function escapeCSV(value) {

    let text = String(value ?? "");

    // Mencegah formula injection saat dibuka di Excel.
    if (/^[\s]*[=+\-@]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
  }

  function exportCSV() {

    const archives = getArchives();

    if (!archives.length) return;

    const rows = [
      [
        "No. Agenda",
        "Jenis Surat",
        "Tanggal Terima",
        "Tanggal Surat",
        "No. Surat",
        "Pengirim / Tujuan",
        "Perihal",
        "File Surat"
      ]
    ];

    archives.forEach(item => {

      rows.push([
        String(item.agenda_number || "").padStart(3, "0"),
        item.letter_type,
        item.received_date || "",
        item.letter_date,
        item.letter_number,
        item.party,
        item.subject,
        item.archive_name
      ]);
    });

    const csv = rows
      .map(row => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "HaloMin-Arsip-Surat.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }


  /* ========================================
10. RESET ALL ARCHIVES (API DELETE /reset/all)
  ======================================== */

  async function resetArchives() {

    if (!hasPermission(PERMISSIONS.RESET_ARCHIVE)) {
      return;
    }

    if (!archivesData.length) return;

    const confirmation = window.prompt(
      "Reset akan menghapus seluruh arsip surat dari database.\n\n" +
      "Pastikan metadata telah diekspor.\n\n" +
      "Ketik RESET untuk melanjutkan."
    );

    if (confirmation !== "RESET") return;

    try {
      await apiFetch("/api/letters/reset/all", { method: "DELETE" });

      activeFilter = "all";
      searchInput.value = "";

      document.querySelectorAll(".archive-filter")
        .forEach(button => {
          button.classList.toggle(
            "active",
            button.dataset.filter === "all"
          );
        });

      await fetchArchives();

      window.alert(
        "Seluruh arsip berhasil di-reset. " +
        "Penomoran agenda dimulai kembali dari 001."
      );
    } catch (err) {
      window.alert(err.message || "Gagal mereset arsip surat.");
    }
  }


  /* ========================================
11. EVENT LISTENERS
  ======================================== */

  document.querySelectorAll(".archive-filter")
    .forEach(button => {

      button.addEventListener("click", () => {

        activeFilter = button.dataset.filter;

        document.querySelectorAll(".archive-filter")
          .forEach(item => {

            item.classList.toggle(
              "active",
              item === button
            );
          });

        renderTable();
      });
    });

  searchInput.addEventListener("input", renderTable);

  exportButton.addEventListener("click", exportCSV);

  resetButton?.addEventListener("click", resetArchives);


  /* ========================================
12. REFRESH
  ======================================== */

  function refresh() {
    updateStatistics();
    renderTable();
  }

  fetchArchives();
}
