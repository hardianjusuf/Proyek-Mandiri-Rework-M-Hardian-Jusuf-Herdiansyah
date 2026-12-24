import {
  getDocumentsRequest,
  uploadDocumentRequest,
  ingestDocumentRequest,
  activateDocumentRequest,
  deleteDocumentRequest,
  downloadDocumentBlob
} from "../api.js";

/* ========================================
   1. DOCUMENT DATA
======================================== */

// Temporary frontend storage.

// const documents = [
//   {
//     id: 1,
//     category: "ad_art",
//     name: "AD/ART Organisasi",
//     filename: "AD_ART_2026.pdf",
//     version: 2,
//     period: "2026–2027",
//     uploadedAt: "2026-12-10",
//     active: true,
//     file: null
//   },
//   {
//     id: 2,
//     category: "administration",
//     name: "Pedoman Administrasi",
//     filename: "Pedoman_Administrasi.pdf",
//     version: 1,
//     period: "2026–2027",
//     uploadedAt: "2026-12-08",
//     active: true,
//     file: null
//   },
//   {
//     id: 3,
//     category: "ad_art",
//     name: "AD/ART Organisasi",
//     filename: "AD_ART_2025.pdf",
//     version: 1,
//     period: "2025–2026",
//     uploadedAt: "2025-12-12",
//     active: false,
//     file: null
//   }
// ];

// const DOCUMENT_TYPES = {
//   ad_art: "AD/ART Organisasi",
//   administration: "Pedoman Administrasi"
// };

// let nextDocumentId = 4;

let documents = [];

const DOCUMENT_TYPES = {
  ad_art: "AD/ART Organisasi",
  administration: "Pedoman Administrasi"
};

function mapBackendDoc(doc) {
  return {
    id: doc.id,
    category: doc.category,
    name: doc.title || DOCUMENT_TYPES[doc.category] || "Dokumen",
    filename: doc.filename || doc.file_path?.split(/[/\\]/).pop() || "-",
    version: doc.version ?? 1,
    period: doc.period || "-",
    uploadedAt: (doc.created_at || doc.uploaded_at || new Date().toISOString()).slice(0, 10),
    active: Boolean(doc.is_active ?? doc.active),
    ingested: Boolean(doc.is_ingested ?? doc.ingested ?? false),
    file: null
  };
}

/* ========================================
   2. ACTIVE DOCUMENTS
======================================== */

export function getActiveDocuments() {

  return documents.filter(item => item.active);
}

function canManageDocuments(role) {

  return ["chairman", "secretary"].includes(role);
}


/* ========================================
   3. RENDER PAGE
======================================== */

export function renderKnowledge(role) {

  const canManage = canManageDocuments(role);

  return `
        <section class="knowledge-page">

            <!-- Back Navigation -->

            <button
                class="knowledge-back"
                data-page="chat"
            >
                ← Kembali ke Tanya Min!
            </button>


            <!-- Page Header -->

            <div class="knowledge-header">

                <div class="section-heading">

                    <h1>Sumber Dokumen</h1>

                    <p>
                        ${canManage
      ? "Kelola sumber pengetahuan chatbot Tanya Min!"
      : "Dokumen resmi organisasi yang dapat Anda akses."
    }
                    </p>

                </div>

                ${canManage
      ? `
                            <button id="add-document">
                                + Tambah Dokumen
                            </button>
                        `
      : ""
    }

            </div>


            <!-- Statistics -->

            <div class="grid knowledge-stats">

                ${canManage
      ? `
                            <div class="card">
                                <small>Total dokumen</small>
                                <h2 id="document-total">0</h2>
                            </div>
                        `
      : ""
    }

                <div class="card">

                    <small>Dokumen aktif</small>

                    <h2 id="document-active">0</h2>

                </div>

                ${canManage
      ? `
                            <div class="card">
                                <small>Dokumen tidak aktif</small>
                                <h2 id="document-inactive">0</h2>
                            </div>
                        `
      : ""
    }

            </div>


            <!-- Filters -->

            ${canManage
      ? `
                        <div class="knowledge-filters">

                            <button
                                class="knowledge-filter active"
                                data-filter="all"
                            >
                                Semua
                            </button>

                            <button
                                class="knowledge-filter"
                                data-filter="active"
                            >
                                Aktif
                            </button>

                            <button
                                class="knowledge-filter"
                                data-filter="inactive"
                            >
                                Tidak aktif
                            </button>

                        </div>
                    `
      : ""
    }


            <!-- Document List -->

            <div id="document-list"></div>


            <!-- Information -->

            <div class="knowledge-info">

                Chatbot hanya menggunakan dokumen
                yang berstatus aktif.
                Versi sebelumnya tetap disimpan
                sebagai riwayat.

            </div>

        </section>
    `;
}


/* ========================================
   4. INITIALIZATION
======================================== */

export function initKnowledge(role) {

  const $ = id => document.getElementById(id);

  const canManage = canManageDocuments(role);

  const documentList = $("document-list");

  let activeFilter = "all";


  /* ========================================
     5. UTILITIES
  ======================================== */

  function today() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function formatDate(value) {

    return new Date(
      `${value}T00:00:00`
    ).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function formatFileSize(size) {

    if (size < 1024 * 1024) {

      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = text;
    }

    return element;
  }

  function createButton(label, className, action) {

    const button = createElement(
      "button",
      className,
      label
    );

    button.type = "button";

    button.addEventListener("click", action);

    return button;
  }


  /* ========================================
     6. STATISTICS
  ======================================== */

  function updateStatistics() {

    const activeCount = getActiveDocuments().length;

    $("document-active").textContent = activeCount;

    if (canManage) {

      $("document-total").textContent =
        documents.length;

      $("document-inactive").textContent =
        documents.length - activeCount;
    }
  }


  /* ========================================
     7. FILTER DOCUMENTS
  ======================================== */

  function getFilteredDocuments() {

    if (!canManage) {
      return getActiveDocuments();
    }

    return documents.filter(item => {

      if (activeFilter === "active") {
        return item.active;
      }

      if (activeFilter === "inactive") {
        return !item.active;
      }

      return true;
    });
  }


  /* ========================================
     8. RENDER DOCUMENT CARDS
  ======================================== */

  function renderDocuments() {

    documentList.replaceChildren();

    const filteredDocuments =
      getFilteredDocuments();

    if (!filteredDocuments.length) {

      const empty = createElement(
        "div",
        "knowledge-empty",
        "Tidak ada dokumen yang tersedia."
      );

      documentList.appendChild(empty);

      return;
    }

    [...filteredDocuments]
      .sort((a, b) => b.id - a.id)
      .forEach(item => {

        const card = createElement(
          "article",
          "card document-card"
        );

        const header = createElement(
          "div",
          "document-card-header"
        );

        const identity = createElement(
          "div",
          "document-identity"
        );

        const icon = createElement(
          "div",
          "document-icon",
          "PDF"
        );

        const information = createElement(
          "div",
          "document-identity-text"
        );

        const name = createElement(
          "h3",
          "",
          item.name
        );

        const filename = createElement(
          "small",
          "document-filename",
          item.filename
        );

        information.append(name, filename);

        identity.append(icon, information);

        const status = createElement(
          "span",
          item.active
            ? "document-status active"
            : "document-status inactive",
          item.active
            ? "Aktif"
            : "Tidak aktif"
        );

        header.append(identity, status);

        const metadata = createElement(
          "p",
          "document-metadata",
          `Versi ${item.version} · ` +
          `Periode ${item.period} · ` +
          formatDate(item.uploadedAt)
        );

        const actions = createElement(
          "div",
          "document-actions"
        );

        const detailButton = createButton(
          "Detail",
          "secondary",
          () => viewDocument(item)
        );

        actions.appendChild(detailButton);

        if (canManage) {

          const ingestButton = createButton(
            "Ingest",
            "secondary",
            () => handleIngest(item, ingestButton)
          );
          actions.appendChild(ingestButton);

          const statusButton = createButton(
            item.active
              ? "Nonaktifkan"
              : "Aktifkan versi",
            item.active
              ? "document-deactivate"
              : "document-activate",
            () => toggleDocumentStatus(item)
          );

          actions.appendChild(statusButton);

          const deleteButton = createButton(
            "Hapus",
            "document-delete",
            () => deleteDocument(item)
          );

          deleteButton.disabled = item.active;

          if (item.active) {
            deleteButton.title =
              "Nonaktifkan dokumen sebelum menghapus.";
          }

          actions.appendChild(deleteButton);
        }

        card.append(
          header,
          metadata,
          actions
        );

        documentList.appendChild(card);
      });
  }


  /* ========================================
     9. ACTIVATE / DEACTIVATE DOCUMENT
  ======================================== */

  async function toggleDocumentStatus(item) {

    if (!canManage) return;

    if (item.active) {

      const confirmed = window.confirm(
        `Nonaktifkan ${item.name} ` +
        `versi ${item.version}?\n\n` +
        "Dokumen tidak akan digunakan " +
        "sebagai sumber pengetahuan chatbot."
      );

      if (!confirmed) return;

      item.active = false;

    } else {
      const confirmed = window.confirm(
        `Aktifkan ${item.name} versi ${item.version}?\n\n` +
        "Versi aktif sebelumnya dari jenis dokumen yang sama akan dinonaktifkan."
      );
      if (!confirmed) return;

      try {
        await activateDocumentRequest(item.id);
        await loadDocuments();
      } catch (error) {
        window.alert(`Gagal mengaktifkan dokumen: ${error.message}`);
      }
      return;
    }

    refresh();
  }

  /* ========================================
   10. DELETE DOCUMENT
======================================== */

  async function deleteDocument(item) {
    if (!canManage || item.active) return;

    const confirmed = window.confirm(
      `Hapus ${item.name} versi ${item.version}?\n\n` +
      `File: ${item.filename}\n\n` +
      "Dokumen akan dihapus secara permanen dan tidak dapat dikembalikan."
    );
    if (!confirmed) return;

    try {
      await deleteDocumentRequest(item.id);
      await loadDocuments();
    } catch (error) {
      window.alert(`Gagal menghapus dokumen: ${error.message}`);
    }
  }

  /* ========================================
     11. PDF ACCESS
  ======================================== */

  async function viewPDF(item) {
    if (!canManage && !item.active) return;

    try {
      const blob = item.file || (await downloadDocumentBlob(item.id));
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    } catch (error) {
      window.alert(error.message);
    }
  }

  async function downloadPDF(item) {
    if (!canManage && !item.active) return;

    try {
      const blob = item.file || (await downloadDocumentBlob(item.id));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = item.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      window.alert(error.message);
    }
  }


  /* ========================================
     12. DIALOG UTILITIES
  ======================================== */

  function openDialog(title) {

    const dialog = createElement(
      "dialog",
      "knowledge-dialog"
    );

    const heading = createElement(
      "h2",
      "",
      title
    );

    dialog.appendChild(heading);

    dialog.addEventListener("close", () => {
      dialog.remove();
    });

    document.body.appendChild(dialog);

    return dialog;
  }


  /* ========================================
     13. DOCUMENT DETAILS
  ======================================== */

  function viewDocument(item) {

    if (!canManage && !item.active) return;

    const dialog = openDialog("Detail Dokumen");

    const fields = [
      ["Nama Dokumen", item.name],
      ["Nama File", item.filename],
      ["Versi", item.version],
      ["Periode", item.period],
      [
        "Tanggal Upload",
        formatDate(item.uploadedAt)
      ],
      [
        "Ukuran File",
        item.file
          ? formatFileSize(item.file.size)
          : "Belum tersedia"
      ],
      [
        "Status",
        item.active
          ? "Aktif"
          : "Tidak aktif"
      ]
    ];

    fields.forEach(([label, value]) => {

      const row = createElement(
        "div",
        "knowledge-detail-row"
      );

      const labelElement = createElement(
        "small",
        "",
        label
      );

      const valueElement = createElement(
        "span",
        "",
        value
      );

      row.append(
        labelElement,
        valueElement
      );

      dialog.appendChild(row);
    });

    const actions = createElement(
      "div",
      "knowledge-dialog-actions"
    );

    const viewButton = createButton(
      "Lihat PDF",
      "",
      () => viewPDF(item)
    );

    const downloadButton = createButton(
      "Download PDF",
      "secondary",
      () => downloadPDF(item)
    );

    const closeButton = createButton(
      "Tutup",
      "secondary",
      () => dialog.close()
    );

    // viewButton.disabled = !item.file;

    // downloadButton.disabled = !item.file;

    actions.append(
      viewButton,
      downloadButton,
      closeButton
    );

    dialog.appendChild(actions);

    dialog.showModal();
  }


  /* ========================================
     14. ADD DOCUMENT
  ======================================== */

  function showUploadDialog() {

    if (!canManage) return;

    const dialog = openDialog("Tambah Dokumen");

    const form = document.createElement("form");

    form.className = "knowledge-upload-form";

    form.innerHTML = `
            <label for="document-category">
                Jenis Dokumen
            </label>

            <select id="document-category" required>

                <option value="ad_art">
                    AD/ART Organisasi
                </option>

                <option value="administration">
                    Pedoman Administrasi
                </option>

            </select>

            <label for="document-period">
                Periode Dokumen
            </label>

            <input
                type="text"
                id="document-period"
                placeholder="Contoh: 2026–2027"
                maxlength="30"
                required
            >

            <label for="document-version">
                Versi Dokumen
            </label>

            <input
                type="number"
                id="document-version"
                readonly
            >

            <small>
                Versi dibuat otomatis berdasarkan
                jenis dokumen.
            </small>

            <label for="document-file">
                File Dokumen
            </label>

            <input
                type="file"
                id="document-file"
                accept=".pdf,application/pdf"
                required
            >

            <small>
                Format PDF. Maksimal 20 MB.
            </small>

            <label class="document-checkbox">

                <input
                    type="checkbox"
                    id="document-activate"
                    checked
                >

                Aktifkan sebagai sumber pengetahuan

            </label>

            <p id="document-upload-error"
               class="knowledge-error"
               hidden>
            </p>

            <div class="knowledge-dialog-actions">

                <button type="submit">
                    Simpan Dokumen
                </button>

                <button
                    type="button"
                    id="cancel-document"
                    class="secondary"
                >
                    Batal
                </button>

            </div>
        `;

    dialog.appendChild(form);

    const categoryInput =
      form.querySelector("#document-category");

    const versionInput =
      form.querySelector("#document-version");

    const periodInput =
      form.querySelector("#document-period");

    const fileInput =
      form.querySelector("#document-file");

    const activateInput =
      form.querySelector("#document-activate");

    const errorMessage =
      form.querySelector("#document-upload-error");


    // Automatic document version.

    function getNextVersion(category) {

      const versions = documents
        .filter(item =>
          item.category === category
        )
        .map(item => item.version);

      return Math.max(0, ...versions) + 1;
    }

    function updateVersion() {

      versionInput.value =
        getNextVersion(categoryInput.value);
    }

    function showError(message) {

      errorMessage.textContent = message;

      errorMessage.hidden = false;
    }

    categoryInput.addEventListener(
      "change",
      updateVersion
    );

    form.querySelector("#cancel-document")
      .addEventListener("click", () => {
        dialog.close();
      });


    // Save document.

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!canManage) return;

      errorMessage.hidden = true;

      const category = categoryInput.value;
      const period = periodInput.value.trim();
      const file = fileInput.files[0];
      const activate = activateInput.checked;

      if (!period) {
        showError("Periode dokumen wajib diisi.");
        return;
      }

      if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
        showError("Silakan pilih file berformat PDF.");
        return;
      }

      if (file.size === 0 || file.size > 20 * 1024 * 1024) {
        showError("Ukuran file tidak valid atau melebihi 20 MB.");
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Mengunggah...";

      try {
        const formData = new FormData();
        formData.append("title", `${DOCUMENT_TYPES[category]} ${period}`);
        formData.append("category", category);
        formData.append("period", period);
        formData.append("is_active", String(activate));
        formData.append("file", file);

        await uploadDocumentRequest(formData);

        activeFilter = "all";
        updateFilterButtons();
        dialog.close();
        await loadDocuments();
      } catch (error) {
        showError(error.message || "Gagal mengunggah dokumen.");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Simpan Dokumen";
      }
    });

    updateVersion();

    dialog.showModal();
  }


  /* ========================================
     15. FILTER BUTTONS
  ======================================== */

  function updateFilterButtons() {

    document.querySelectorAll(".knowledge-filter")
      .forEach(button => {

        button.classList.toggle(
          "active",
          button.dataset.filter === activeFilter
        );
      });
  }


  /* ========================================
     16. EVENT LISTENERS
  ======================================== */

  if (canManage) {

    $("add-document").addEventListener(
      "click",
      showUploadDialog
    );

    document.querySelectorAll(".knowledge-filter")
      .forEach(button => {

        button.addEventListener("click", () => {

          activeFilter = button.dataset.filter;

          updateFilterButtons();

          renderDocuments();
        });
      });
  }


  /* ========================================
      17. REFRESH & LOAD API
   ======================================== */

  function refresh() {

    updateStatistics();

    renderDocuments();
  }

  async function loadDocuments() {
    documentList.replaceChildren(
      createElement("div", "knowledge-empty", "Memuat daftar dokumen...")
    );

    try {
      const data = await getDocumentsRequest();
      const list = Array.isArray(data) ? data : (data.documents || data.items || []);
      documents = list.map(mapBackendDoc);
    } catch (error) {
      documentList.replaceChildren(
        createElement("div", "knowledge-empty", `Gagal memuat dokumen: ${error.message}`)
      );
      return;
    }

    refresh();
  }

  async function handleIngest(item, button) {
    const confirmed = window.confirm(
      `Jalankan proses Ingest (chunking & embedding FAISS) untuk ${item.name} versi ${item.version}?`
    );
    if (!confirmed) return;

    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Memproses...";

    try {
      await ingestDocumentRequest(item.id);
      window.alert(`Ingest berhasil untuk ${item.name}!`);
      await loadDocuments();
    } catch (error) {
      window.alert(`Gagal melakukan ingest: ${error.message}`);
      button.disabled = false;
      button.textContent = originalText;
    }
  }

  loadDocuments();
}