
/* ========================================
   EXTRACTION PAGE
======================================== */

const LETTER_TYPES = {
    incoming: "Surat Masuk",
    outgoing: "Surat Keluar"
};

const ROMAN_MONTHS = [
    "I", "II", "III", "IV", "V", "VI",
    "VII", "VIII", "IX", "X", "XI", "XII"
];

// Temporary history during the browser session
export const batchHistory = [];


/* ========================================
   RENDER PAGE
======================================== */

export function renderExtraction() {
    return `
        <h1>Ekstraksi Surat</h1>

        <p>
            Ekstrak, verifikasi, dan arsipkan surat
            organisasi dengan bantuan AI.
        </p>

        <!-- Tabs -->
        <div class="extraction-tabs">
            <button
                class="extraction-tab active"
                data-tab="upload"
            >
                Upload PDF
            </button>

            <button
                class="extraction-tab"
                data-tab="history"
            >
                Riwayat Batch
            </button>
        </div>

        <!-- Upload Panel -->
        <div id="upload-panel">

            <div class="card">

                <h2>1. Upload dokumen</h2>

                <label>Jenis surat</label>

                <div class="letter-type-options">

                    <button
                        class="letter-option active"
                        data-type="auto"
                    >
                        Auto Detect
                    </button>

                    <button
                        class="letter-option"
                        data-type="outgoing"
                    >
                        Surat Keluar
                    </button>

                    <button
                        class="letter-option"
                        data-type="incoming"
                    >
                        Surat Masuk
                    </button>

                </div>

                <!-- File Upload -->
                <div class="drop" id="drop-zone">
                    <h3>Pilih atau seret dokumen PDF</h3>

                    <p>Format PDF · Maksimal 5 MB</p>

                    <input
                        type="file"
                        id="letter-file"
                        accept=".pdf,application/pdf"
                        hidden
                    >

                    <button
                        class="secondary"
                        id="select-file"
                    >
                        Pilih PDF
                    </button>

                    <p id="file-name" class="muted">
                        Belum ada dokumen dipilih
                    </p>

                </div>

                <!-- Temporary Simulation Control -->
                <div class="simulation-control">

                    <label for="simulation-type">
                        Jenis dokumen simulasi
                    </label>

                    <select id="simulation-type">
                        <option value="incoming">
                            Surat dari BEM kepada UKM AI Engineer
                        </option>

                        <option value="outgoing">
                            Surat dari UKM AI Engineer kepada BEM
                        </option>

                        <option value="unknown">
                            Surat dengan kop tidak jelas
                        </option>
                    </select>

                    <small>
                        Khusus pengujian UI sebelum integrasi backend.
                    </small>

                </div>

                <button
                    id="process-document"
                    class="full-button"
                    disabled
                >
                    Proses Dokumen
                </button>

                <!-- Validation Message -->
                <div id="extraction-message" hidden></div>

            </div>

            <!-- Review Section -->
            <div class="card review-card locked" id="review-card">

                <h2>2. Review hasil ekstraksi</h2>

                <p id="review-description" class="muted">
                    Formulir aktif setelah dokumen berhasil
                    diproses dan divalidasi.
                </p>

                <form id="review-form">

                    <fieldset id="review-fields" disabled>

                        <label for="review-type">
                            Jenis surat
                        </label>

                        <input
                            id="review-type"
                            placeholder="Menunggu hasil ekstraksi"
                            readonly
                        >

                        <!-- Incoming Letter Only -->
                        <div id="received-date-field" hidden>

                            <label for="received-date">
                                Tanggal terima
                            </label>

                            <input
                                type="date"
                                id="received-date"
                            >

                            <small>
                                Sesuaikan dengan tanggal
                                penerimaan surat.
                            </small>

                        </div>

                        <div class="review-grid">

                            <div>
                                <label for="letter-date">
                                    Tanggal surat
                                </label>

                                <input
                                    type="date"
                                    id="letter-date"
                                    required
                                >
                            </div>

                            <div>
                                <label for="letter-number">
                                    Nomor surat asli
                                </label>

                                <input
                                    type="text"
                                    id="letter-number"
                                    placeholder="Nomor surat"
                                    required
                                >
                            </div>

                        </div>

                        <!-- Dynamic Sender / Recipient -->
                        <label
                            for="letter-party"
                            id="party-label"
                        >
                            Pengirim / Dikirim kepada
                        </label>

                        <input
                            type="text"
                            id="letter-party"
                            placeholder="Nama organisasi atau instansi"
                            required
                        >

                        <label for="letter-subject">
                            Perihal
                        </label>

                        <input
                            type="text"
                            id="letter-subject"
                            placeholder="Perihal surat"
                            required
                        >

                    </fieldset>

                    <!-- System Generated Fields -->
                    <label>Nomor agenda</label>

                    <div class="generated-field" id="agenda-number">
                        Dibuat otomatis saat penyimpanan
                    </div>

                    <label>File surat</label>

                    <div class="archive-file">

                        <span class="archive-file-icon">PDF</span>

                        <div>
                            <strong id="archive-file-name">
                                Menunggu dokumen
                            </strong>

                            <small id="archive-file-description">
                                Preview nama file otomatis
                            </small>
                        </div>

                    </div>

                    <p class="muted">
                        Dokumen yang telah disimpan dapat
                        diakses melalui halaman Arsip Surat.
                    </p>
                    <div class="review-actions">
                        <button
                            type="submit"
                            id="save-letter"
                            class="full-button"
                            disabled
                        >
                            Simpan ke Arsip
                        </button>

                        <button
                            type="button"
                            id="reset-letter"
                            class="secondary"
                            disabled
                        >
                            Reset
                        </button>
                    </div>
                
                    <div id="save-message" hidden></div>

                </form>

            </div>

        </div>

        <!-- History Panel -->
        <div id="history-panel" hidden>

            <div class="card">

                <h2>Riwayat Batch</h2>

                <p>
                    Riwayat pemrosesan dokumen surat.
                </p>

                <div class="tablewrap" id="history-content"></div>

            </div>

        </div>
    `;
}


/* ========================================
   INITIALIZE PAGE
======================================== */

export function initExtraction() {

    const $ = (id) => document.getElementById(id);

    let selectedMode = "auto";
    let selectedFile = null;
    let detectedType = null;
    let currentHistory = null;

    const fileInput = $("letter-file");
    const dropZone = $("drop-zone");
    const processButton = $("process-document");
    const saveButton = $("save-letter");
    const resetButton = $("reset-letter");

    const message = $("extraction-message");
    const reviewCard = $("review-card");
    const reviewFields = $("review-fields");


    /* ====================================
       LOCAL DATE
    ==================================== */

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


    /* ====================================
       TAB NAVIGATION
    ==================================== */

    document.querySelectorAll(".extraction-tab")
        .forEach((button) => {

            button.addEventListener("click", () => {

                document.querySelectorAll(".extraction-tab")
                    .forEach((tab) => {
                        tab.classList.remove("active");
                    });

                button.classList.add("active");

                const tab = button.dataset.tab;

                $("upload-panel").hidden = tab !== "upload";
                $("history-panel").hidden = tab !== "history";

                if (tab === "history") {
                    renderHistory();
                }
            });
        });


    /* ====================================
       RESET REVIEW
    ==================================== */

    function resetReview() {

        detectedType = null;
        currentHistory = null;

        $("review-form").reset();

        reviewFields.disabled = true;
        saveButton.disabled = true;
        resetButton.disabled = true;

        reviewCard.classList.add("locked");

        $("received-date-field").hidden = true;
        $("received-date").required = false;

        $("party-label").textContent =
            "Pengirim / Dikirim kepada";

        $("review-description").textContent =
            "Formulir aktif setelah dokumen berhasil diproses dan divalidasi.";

        $("agenda-number").textContent =
            "Dibuat otomatis saat penyimpanan";

        $("archive-file-name").textContent =
            "Menunggu dokumen";

        $("archive-file-description").textContent =
            "Preview nama file otomatis";

        $("save-message").hidden = true;
        saveButton.textContent = "Simpan ke Arsip";
    }


    /* ====================================
       SELECT LETTER MODE
    ==================================== */

    function selectMode(mode) {

        selectedMode = mode;

        document.querySelectorAll(".letter-option")
            .forEach((button) => {

                button.classList.toggle(
                    "active",
                    button.dataset.type === mode
                );

            });

        message.hidden = true;
        resetReview();
    }

    document.querySelectorAll(".letter-option")
        .forEach((button) => {

            button.addEventListener("click", () => {
                selectMode(button.dataset.type);
            });

        });

    $("simulation-type").addEventListener("change", () => {
        message.hidden = true;
        resetReview();
    });


    /* ====================================
       STATUS MESSAGE
    ==================================== */

    function showMessage(type, title, description) {

        message.hidden = false;
        message.className = `extraction-message ${type}`;

        message.replaceChildren();

        const heading = document.createElement("strong");
        heading.textContent = title;

        const paragraph = document.createElement("p");
        paragraph.textContent = description;

        message.append(heading, paragraph);
    }


    /* ====================================
       FILE VALIDATION
    ==================================== */

    function handleFile(file) {

        selectedFile = null;

        processButton.disabled = true;

        $("file-name").textContent =
            "Belum ada dokumen dipilih";

        message.hidden = true;

        resetReview();

        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".pdf")) {

            showMessage(
                "error",
                "Format file tidak valid",
                "Dokumen harus berformat PDF."
            );

            fileInput.value = "";
            return;
        }

        if (file.size === 0 || file.size > 5 * 1024 * 1024) {

            showMessage(
                "error",
                "Ukuran file tidak valid",
                "File tidak boleh kosong atau melebihi 5 MB."
            );

            fileInput.value = "";
            return;
        }

        selectedFile = file;

        $("file-name").textContent = file.name;

        processButton.disabled = false;
    }


    /* ====================================
       FILE PICKER & DRAG DROP
    ==================================== */

    $("select-file").addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", () => {
        handleFile(fileInput.files[0]);
    });

    dropZone.addEventListener("dragover", (event) => {

        event.preventDefault();
        dropZone.classList.add("dragover");

    });

    dropZone.addEventListener("dragleave", () => {

        dropZone.classList.remove("dragover");

    });

    dropZone.addEventListener("drop", (event) => {

        event.preventDefault();

        dropZone.classList.remove("dragover");

        fileInput.value = "";

        handleFile(event.dataTransfer.files[0]);

    });


    /* ====================================
       MOCK DOCUMENT CLASSIFICATION
    ==================================== */

    function classifyDocument() {

        // Temporary simulation.
        // Replace with backend API later.

        return $("simulation-type").value;
    }


    /* ====================================
       PROCESS DOCUMENT
    ==================================== */

    processButton.addEventListener("click", () => {

        if (!selectedFile) return;

        resetReview();

        const classification = classifyDocument();

        // Unknown document type
        if (classification === "unknown") {

            showMessage(
                "warning",
                "Jenis surat belum dapat dipastikan",
                "Identitas pengirim tidak dikenali dengan jelas. Konfirmasi jenis surat untuk melanjutkan."
            );

            const actions = document.createElement("div");
            actions.className = "message-actions";

            ["incoming", "outgoing"].forEach((type) => {

                const button = document.createElement("button");

                button.type = "button";
                button.className = "secondary";

                button.textContent =
                    `Konfirmasi ${LETTER_TYPES[type]}`;

                button.addEventListener("click", () => {

                    selectMode(type);
                    activateReview(type, true);

                });

                actions.append(button);

            });

            message.append(actions);

            return;
        }

        // Manual mode mismatch
        if (
            selectedMode !== "auto" &&
            selectedMode !== classification
        ) {

            showMessage(
                "error",
                "Jenis surat tidak sesuai",
                `Anda memilih ${LETTER_TYPES[selectedMode]}, ` +
                `tetapi dokumen ini terindikasi sebagai ` +
                `${LETTER_TYPES[classification]}. ` +
                `Silakan perbaiki pilihan jenis surat.`
            );

            const changeButton =
                document.createElement("button");

            changeButton.type = "button";
            changeButton.className = "secondary";

            changeButton.textContent =
                `Ganti ke ${LETTER_TYPES[classification]}`;

            changeButton.addEventListener("click", () => {
                selectMode(classification);
            });

            message.append(changeButton);

            return;
        }

        // Valid manual mode or Auto Detect
        activateReview(classification);

    });

    /*fungsi untuk mengambil data dari form review*/
    function getReviewData() {
        return {
            letterDate: $("letter-date").value,
            receivedDate: $("received-date").value,
            letterNumber: $("letter-number").value,
            party: $("letter-party").value,
            subject: $("letter-subject").value
        };
    }

    /* ====================================
       DYNAMIC REVIEW FORM
    ==================================== */

    function activateReview(type, confirmed = false, existingBatch = null) {

        detectedType = type;

        const isIncoming = type === "incoming";

        reviewFields.disabled = false;
        saveButton.disabled = false;
        resetButton.disabled = false;

        reviewCard.classList.remove("locked");

        $("review-description").textContent =
            "Periksa dan koreksi informasi sebelum disimpan.";

        $("review-type").value = LETTER_TYPES[type];

        // Incoming letter only
        $("received-date-field").hidden = !isIncoming;
        $("received-date").required = isIncoming;

        $("received-date").value =
            isIncoming ? today() : "";

        // Dynamic field label
        $("party-label").textContent =
            isIncoming ? "Pengirim" : "Dikirim kepada";

        // Mock extraction result
        $("letter-date").value =
            confirmed ? "" : "2026-09-05";

        $("letter-number").value = confirmed
            ? ""
            : isIncoming
                ? "012/BEM/IX/2026"
                : "001/UKM-AI/IX/2026";

        $("letter-party").value =
            confirmed ? "" : "Badan Eksekutif Mahasiswa";

        $("letter-subject").value =
            confirmed ? "" : "Undangan Rapat Koordinasi";

        updateArchivePreview();

        const title = confirmed
            ? "Jenis surat dikonfirmasi"
            : selectedMode === "auto"
                ? "Auto Detect berhasil"
                : "Validasi jenis surat berhasil";

        showMessage(
            "success",
            title,
            `${LETTER_TYPES[type]}. Silakan review informasi surat.`
        );

        if (existingBatch) {

            currentHistory = existingBatch;

            const details = existingBatch.details || {};

            $("letter-date").value = details.letterDate || "";
            $("received-date").value = details.receivedDate || "";
            $("letter-number").value = details.letterNumber || "";
            $("letter-party").value = details.party || "";
            $("letter-subject").value = details.subject || "";

        } else {

            currentHistory = {
                filename: selectedFile.name,
                file: selectedFile,
                type: LETTER_TYPES[type],
                date: today(),
                status: "Menunggu review",
                archiveName: null,
                agendaNumber: null,
                year: null,
                details: getReviewData(),
                deleted: false
            };

            batchHistory.push(currentHistory);
        }
    }


    /* fungsi resume review dari riwayat batch */
    /* Resume Pending Review */

    function resumeReview(item) {

        if (item.status !== "Menunggu review" || item.deleted) {
            return;
        }

        if (!item.file) {
            window.alert(
                "File dokumen tidak tersedia. Silakan unggah ulang dokumen."
            );
            return;
        }

        // Tentukan jenis surat
        const type = item.type === "Surat Masuk"
            ? "incoming"
            : "outgoing";

        // Simpan perubahan review yang sedang berlangsung
        if (
            currentHistory &&
            currentHistory.status === "Menunggu review"
        ) {
            currentHistory.details = getReviewData();
        }

        // Kembali ke tab Upload PDF
        document.querySelector(
            '.extraction-tab[data-tab="upload"]'
        ).click();

        // Bersihkan form review sebelumnya
        resetReview();

        // Pulihkan dokumen
        selectedFile = item.file;

        $("file-name").textContent = item.filename;

        // Aktifkan kembali review batch yang sama
        activateReview(type, false, item);

        // Arahkan pengguna ke form review
        $("review-card").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    /* ====================================
       AGENDA NUMBER SIMULATION
    ==================================== */

    function getNextAgendaNumber(type, year) {

        const savedLetters = batchHistory.filter((item) => {

            return (
                item.type === LETTER_TYPES[type] &&
                item.year === year &&
                item.status === "Diarsipkan"
            );

        });

        return String(savedLetters.length + 1)
            .padStart(3, "0");
    }


    /* ====================================
       AUTOMATIC FILE NAMING
    ==================================== */

    function generateArchiveName(type, date) {

        if (!type || !date) return null;

        const [year, month] = date.split("-");

        const romanMonth = ROMAN_MONTHS[Number(month) - 1];

        if (!romanMonth) return null;

        const prefix = type === "incoming"
            ? "Masuk"
            : "Keluar";

        const number = getNextAgendaNumber(type, year);

        return {
            number,
            year,
            filename: `${prefix}-${number}-${romanMonth}-${year}.pdf`
        };
    }


    /* ====================================
       ARCHIVE NAME PREVIEW
    ==================================== */

    function updateArchivePreview() {

        const archive = generateArchiveName(
            detectedType,
            $("letter-date").value
        );

        $("archive-file-name").textContent = archive
            ? archive.filename
            : "Menunggu tanggal surat";
    }

    $("letter-date").addEventListener(
        "change",
        updateArchivePreview
    );


    /* ====================================
       SAVE LETTER SIMULATION
    ==================================== */

    $("review-form").addEventListener("submit", (event) => {

        event.preventDefault();

        if (!detectedType || !selectedFile) return;

        if (!$("review-form").reportValidity()) return;

        const requiredTextFields = [
            "letter-number",
            "letter-party",
            "letter-subject"
        ];

        if (requiredTextFields.some(id => !$(id).value.trim())) {

            showMessage(
                "error",
                "Informasi belum lengkap",
                "Lengkapi seluruh informasi wajib."
            );

            return;
        }

        const archive = generateArchiveName(
            detectedType,
            $("letter-date").value
        );

        if (!archive) return;

        $("agenda-number").textContent = archive.number;

        $("archive-file-name").textContent =
            archive.filename;

        $("archive-file-description").textContent =
            "Nama file arsip simulasi";

        const saveMessage = $("save-message");

        saveMessage.hidden = false;

        saveMessage.className =
            "extraction-message success";

        saveMessage.textContent =
            `Surat berhasil diarsipkan (simulasi): ${archive.filename}`;

        if (currentHistory) {

            currentHistory.status = "Diarsipkan";
            currentHistory.archiveName = archive.filename;
            currentHistory.agendaNumber = archive.number;
            currentHistory.year = archive.year;

            // Save the corrected review data
            currentHistory.details = getReviewData();

        }

        reviewFields.disabled = true;
        saveButton.disabled = true;
        resetButton.disabled = true;

        saveButton.textContent = "Berhasil Disimpan";

    });

    /* Fungsi Reset letter */
    function resetLetter() {
        // Remove unfinished batch history
        if (
            currentHistory &&
            currentHistory.status === "Menunggu review"
        ) {
            const index = batchHistory.indexOf(currentHistory);

            if (index !== -1) {
                batchHistory.splice(index, 1);
            }
        }

        // Reset review form
        resetReview();

        // Reset document state
        selectedFile = null;
        detectedType = null;
        currentHistory = null;

        // Reset file input
        $("letter-file").value = "";
        $("file-name").textContent = "";

        // Reset letter type to Auto Detect
        selectMode("auto");

        // Reset simulation
        $("simulation-type").selectedIndex = 0;

        // Reset messages
        $("extraction-message").hidden = true;
        $("save-message").hidden = true;

        // Disable processing button
        $("process-document").disabled = true;

    }

    /* event listener Reset letter */
    $("reset-letter").addEventListener("click", () => {

        if (
            currentHistory &&
            currentHistory.status === "Menunggu review"
        ) {
            const confirmed = window.confirm(
                "Hasil ekstraksi belum disimpan. Reset dokumen?"
            );

            if (!confirmed) return;
        }

        resetLetter();

    });

    /* ====================================
       BATCH HISTORY
    ==================================== */


    function renderHistory() {

        const container = $("history-content");

        container.replaceChildren();

        const visibleHistory = batchHistory.filter(
            item => !item.deleted
        );

        if (visibleHistory.length === 0) {

            const empty = document.createElement("p");

            empty.className = "empty-history";
            empty.textContent =
                "Belum ada riwayat pemrosesan dokumen.";

            container.append(empty);

            return;
        }

        const table = document.createElement("table");

        const thead = table.createTHead();
        const header = thead.insertRow();

        [
            "No",
            "Tanggal Proses",
            "Nama Dokumen",
            "Jenis Surat",
            "Nama File Arsip",
            "Status",
            "Aksi"
        ].forEach(label => {

            const th = document.createElement("th");

            th.textContent = label;
            header.append(th);

        });

        const tbody = table.createTBody();

        visibleHistory.forEach((item, index) => {

            const row = tbody.insertRow();

            [
                index + 1,
                item.date,
                item.filename,
                item.type,
                item.archiveName || "-",
                item.status
            ].forEach(value => {

                const cell = row.insertCell();
                cell.textContent = value;

            });

            // Action column

            const actionCell = row.insertCell();

            const actions = document.createElement("div");
            actions.className = "history-actions";

            // View button

            const viewButton = document.createElement("button");

            viewButton.type = "button";
            viewButton.className = "history-view";
            viewButton.textContent = "Lihat";

            viewButton.addEventListener("click", () => {
                viewHistory(item);
            });

            // Delete button

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "history-delete";
            deleteButton.textContent = "Hapus";

            deleteButton.addEventListener("click", () => {
                deleteHistory(item);
            });

            actions.append(viewButton, deleteButton);
            actionCell.append(actions);

        });

        container.append(table);
    }


    /* View History Details */

    function viewHistory(item) {

        const existingDialog =
            document.getElementById("history-dialog");

        if (existingDialog) {
            existingDialog.remove();
        }

        const dialog = document.createElement("dialog");

        dialog.id = "history-dialog";
        dialog.className = "history-dialog";

        const isIncoming = item.type === "Surat Masuk";
        const details = item.details || {};

        const title = document.createElement("h2");
        title.textContent = "Detail hasil ekstraksi";

        dialog.append(title);

        const fields = [
            ["Nama dokumen", item.filename],
            ["Jenis surat", item.type],
            ["Nomor agenda", item.agendaNumber]
        ];

        if (isIncoming) {
            fields.push([
                "Tanggal terima",
                details.receivedDate
            ]);
        }

        fields.push(
            ["Tanggal surat", details.letterDate],
            ["Nomor surat asli", details.letterNumber],
            [
                isIncoming ? "Pengirim" : "Dikirim kepada",
                details.party
            ],
            ["Perihal", details.subject],
            ["File arsip", item.archiveName],
            ["Status", item.status]
        );

        const content = document.createElement("div");

        content.className = "history-detail";

        fields.forEach(([label, value]) => {

            const row = document.createElement("div");
            row.className = "history-detail-row";

            const fieldLabel = document.createElement("span");
            fieldLabel.textContent = label;

            const fieldValue = document.createElement("strong");
            fieldValue.textContent = value || "-";

            row.append(fieldLabel, fieldValue);
            content.append(row);

        });

        dialog.append(content);

        /* Dialog Actions */

        const actions = document.createElement("div");

        actions.className = "history-dialog-actions";


        // Continue Review Button

        if (item.status === "Menunggu review") {

            const reviewButton = document.createElement("button");

            reviewButton.className = "history-resume";

            reviewButton.textContent = "Lanjutkan Review";

            reviewButton.addEventListener("click", () => {

                dialog.close();

                resumeReview(item);

            });

            actions.appendChild(reviewButton);
        }


        // Close Button

        const closeButton = document.createElement("button");

        closeButton.className = "secondary";

        closeButton.textContent = "Tutup";

        closeButton.addEventListener("click", () => {

            dialog.close();

        });

        actions.appendChild(closeButton);

        dialog.appendChild(actions);

        dialog.addEventListener("close", () => {
            dialog.remove();
        });

        document.body.append(dialog);

        dialog.showModal();
    }

    /* event listener untuk simpan perubahan review form*/
    $("review-form").addEventListener("input", () => {

        if (
            currentHistory &&
            currentHistory.status === "Menunggu review"
        ) {
            currentHistory.details = getReviewData();
        }

    });

    /* Delete History Item */
    function deleteHistory(item) {

        const confirmed = window.confirm(
            `Apakah Anda yakin ingin menghapus riwayat "${item.filename}"?`
        );

        if (!confirmed) return;

        // Soft delete
        item.deleted = true;

        if (currentHistory === item) {
            resetReview();
            message.hidden = true;
        }

        renderHistory();
    }



}
