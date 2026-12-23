import { askChatRequest } from "../api.js"; // import api chatbot
import {
  getActiveDocuments
} from "./knowledge.js";

/* ========================================
   1. CONFIGURATION
======================================== */

// Role sementara untuk pengujian frontend.
// chairman | secretary | board_member

export const CURRENT_ROLE = "secretary";

const ROLE_NAMES = {
  chairman: "Ketua",
  secretary: "Sekretaris",
  board_member: "Pengurus"
};

const DAILY_QUOTA = 5;

let remainingQuota = DAILY_QUOTA;

const chatHistory = [];

const activeDocument = {
  name: "AD/ART Organisasi",
  period: "2026–2027"
};

const QUESTIONS = {
  management: [
    "Apa saja tugas ketua umum?",
    "Bagaimana mekanisme musyawarah?",
    "Apa hak dan kewajiban anggota?",
    "Bagaimana prosedur pergantian pengurus?"
  ],

  member: [
    "Apa hak dan kewajiban anggota?",
    "Apa syarat menjadi pengurus?",
    "Bagaimana mekanisme musyawarah?"
  ]
};


/* ========================================
   2. RENDER PAGE
======================================== */

export function renderChat() {

  const isMember = CURRENT_ROLE === "board_member";

  const roleName = ROLE_NAMES[CURRENT_ROLE];

  const questions = isMember
    ? QUESTIONS.member
    : QUESTIONS.management;

  return `
        <section class="chat-page ${isMember ? "member-chat" : "management-chat"
    }">

            ${isMember
      ? renderMemberHeader()
      : renderManagementHeader()
    }

            <div class="card chat-workspace">

                <div id="chat-welcome">

                    <div class="chat-welcome-header">

                        ${!isMember
      ? `
                                    <div class="chat-avatar">
                                        H
                                    </div>
                                `
      : ""
    }

                        <h2>
                            ${isMember
      ? "Tanya Min!"
      : `Halo, ${roleName}!`
    }
                        </h2>

                        <p>
                            ${isMember
      ? "Apa yang ingin kamu ketahui tentang organisasi?"
      : "Ada yang ingin ditanyakan tentang aturan organisasi hari ini?"
    }
                        </p>

                    </div>

                    <div class="chat-suggestions">

                        ${questions.map(question => `
                            <button
                                type="button"
                                class="chat-suggestion"
                                data-question="${question}"
                            >
                                <span>${question}</span>
                                <span class="suggestion-arrow">
                                    ↗
                                </span>
                            </button>
                        `).join("")}

                    </div>

                </div>

                <!-- Chat Messages -->

                <div id="chat-messages"
                     class="chat-messages"
                     aria-live="polite"
                     hidden>
                </div>

                <!-- Chat Input -->

                <form id="chat-form" class="chat-composer">

                    <textarea
                        id="chat-input"
                        placeholder="Tanyakan sesuatu kepada Min..."
                        rows="2"
                        maxlength="1000"
                        aria-label="Pertanyaan untuk Min"
                    ></textarea>

                    <div class="chat-composer-footer">

                        <small>
                            Berbasis dokumen organisasi
                        </small>

                        <button
                            type="submit"
                            id="send-message"
                            disabled
                        >
                            Kirim
                        </button>

                    </div>

                </form>

                <div id="chat-quota-message"
                     class="chat-quota-message"
                     hidden>
                    Kuota AI hari ini telah habis.
                    Anda tetap dapat mengakses dokumen AD/ART.
                </div>

                ${isMember
      ? `
                            <button
                                class="chat-document-link"
                                data-page="knowledge"
                            >
                                Lihat Dokumen AD/ART
                            </button>
                        `
      : ""
    }

            </div>

            <p class="chat-disclaimer">
                Jawaban AI dapat mengandung kesalahan.
                Periksa kembali sumber dokumen resmi.
            </p>

        </section>
    `;
}


/* ========================================
   3. MANAGEMENT HEADER
======================================== */

function renderManagementHeader() {

  const roleName = ROLE_NAMES[CURRENT_ROLE];

  const activeDocuments = getActiveDocuments();

  const activeDocument = activeDocuments.find(
    item => item.category === "ad_art"
  );

  return `
        <div class="section-heading">

            <h1>Tanya Min!</h1>

            <p>
                Chatbot seputar aturan organisasi.
            </p>

        </div>

        <div class="chat-source">

            <h2>Halo, ${roleName}!</h2>

            <p>
                ${activeDocument
      ? `${activeDocument.name}
                           · Periode ${escapeHTML(activeDocument.period)}`
      : "Belum ada AD/ART yang aktif"
    }
            </p>

            <button
                class="chat-source-link"
                data-page="knowledge"
            >
                Lihat sumber dokumen
            </button>

        </div>
    `;
}

function escapeHTML(value) {

  const element = document.createElement("div");

  element.textContent = String(value ?? "");

  return element.innerHTML;
}


function formatMarkdownText(value) {
  let safe = escapeHTML(value);

  // 1. Ubah **teks** menjadi <strong>teks</strong> (termasuk jika lebih dari 1 baris)
  safe = safe.replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>");

  // 2. Ubah bullet di awal baris (* atau -), termasuk yang ada spasi/indentasi di depannya
  safe = safe.replace(/^[ \t]*[\*-][ \t]+/gm, "• ");

  // 3. Bersihkan sisa * tunggal yang masih nyasar (italic *teks*)
  safe = safe.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

  return safe;
}


/* ========================================
   4. MEMBER HEADER
======================================== */

function renderMemberHeader() {

  return `
        <div class="member-hero">

            <h1>Halo, Anggota!</h1>

            <p>
                Bingung soal aturan organisasi?
                Tanya Min aja!
            </p>

        </div>

        <div class="card chat-quota">

            <div class="chat-quota-header">

                <strong>Kuota AI hari ini</strong>

                <span id="quota-label">
                    ${remainingQuota} dari
                    ${DAILY_QUOTA} tersisa
                </span>

            </div>

            <div class="chat-quota-track">

                <div
                    id="quota-progress"
                    class="chat-quota-progress"
                    style="width: ${remainingQuota / DAILY_QUOTA * 100
    }%"
                ></div>

            </div>

            <small>
                Akses dokumen dan pencarian pasal
                tetap tersedia.
            </small>

        </div>
    `;
}


/* ========================================
   5. INITIALIZATION
======================================== */

export function initChat() {

  const $ = id => document.getElementById(id);

  const chatForm = $("chat-form");
  const chatInput = $("chat-input");
  const sendButton = $("send-message");

  const chatWelcome = $("chat-welcome");
  const chatMessages = $("chat-messages");

  const isMember = CURRENT_ROLE === "board_member";


  /* ========================================
     6. INPUT STATE
  ======================================== */

  function updateInputState() {

    const quotaExceeded =
      isMember && remainingQuota <= 0;

    chatInput.disabled = quotaExceeded;

    sendButton.disabled =
      quotaExceeded ||
      !chatInput.value.trim();

    $("chat-quota-message").hidden =
      !quotaExceeded;

    document.querySelectorAll(".chat-suggestion")
      .forEach(button => {
        button.disabled = quotaExceeded;
      });
  }


  /* ========================================
     7. UPDATE QUOTA
  ======================================== */

  function updateQuota() {

    if (!isMember) return;

    $("quota-label").textContent =
      `${remainingQuota} dari ${DAILY_QUOTA} tersisa`;

    $("quota-progress").style.width =
      `${remainingQuota / DAILY_QUOTA * 100}%`;

    updateInputState();
  }


  let isSending = false;

  /* ========================================
8. RENDER MESSAGES
  ======================================== */

  function renderMessages() {

    chatMessages.replaceChildren();

    const messages = chatHistory.filter(
      item => item.role === CURRENT_ROLE
    );

    chatWelcome.hidden = messages.length > 0;

    chatMessages.hidden = messages.length === 0;

    messages.forEach(item => {

      const message = document.createElement("div");

      message.className =
        `chat-message ${item.sender}`;

      const bubble = document.createElement("div");

      bubble.className = "chat-bubble";

      if (item.sender === "assistant") {

        const name = document.createElement("strong");

        name.className = "chat-assistant-name";

        name.textContent = "Min";

        bubble.appendChild(name);
      }

      const text = document.createElement("p");

      text.style.whiteSpace = "pre-line";
      if (item.sender === "assistant") {
        text.innerHTML = formatMarkdownText(item.text);
      } else {
        text.textContent = item.text;
      }

      bubble.appendChild(text);
      
      // Blok sumber rujukan (sourceBox) dihapus dari sini
      // agar tidak dobel dengan rujukan yang sudah ditulis di jawaban Min.

      // // Tampilkan sumber sitasi (jika ada)
      // if (item.sender === "assistant" && Array.isArray(item.sources) && item.sources.length > 0) {
      //   const sourceBox = document.createElement("div");
      //   sourceBox.className = "chat-sources";
      //   sourceBox.style.marginTop = "10px";
      //   sourceBox.style.paddingTop = "8px";
      //   sourceBox.style.borderTop = "1px solid rgba(0,0,0,0.08)";
      //   sourceBox.style.fontSize = "12px";

      //   const sourceTitle = document.createElement("strong");
      //   sourceTitle.textContent = "Sumber rujukan:";
      //   sourceTitle.style.display = "block";
      //   sourceTitle.style.marginBottom = "4px";
      //   sourceBox.appendChild(sourceTitle);

      //   const list = document.createElement("ul");
      //   list.style.margin = "0";
      //   list.style.paddingLeft = "18px";

      //   item.sources.forEach(src => {
      //     const li = document.createElement("li");
      //     const title = src.title || "-";
      //     const section = src.section || "-";
      //     const page = src.page ?? "-";
      //     li.textContent = `${title} — ${section} (hal. ${page})`;
      //     list.appendChild(li);
      //   });

      //   sourceBox.appendChild(list);
      //   bubble.appendChild(sourceBox);
      // }

      message.appendChild(bubble);

      chatMessages.appendChild(message);
    });

    chatMessages.scrollTop =
      chatMessages.scrollHeight;
  }


  /* ========================================
9 & 10. SEND MESSAGE (RAG API)
  ======================================== */

  async function sendMessage() {

    const question = chatInput.value.trim();

    if (!question || isSending) return;

    if (isMember && remainingQuota <= 0) {
      return;
    }

    isSending = true;

    // 1. Tambah pesan user
    chatHistory.push({
      role: CURRENT_ROLE,
      sender: "user",
      text: question
    });

    // 2. Tambah placeholder loading
    const loadingEntry = {
      role: CURRENT_ROLE,
      sender: "assistant",
      text: "HaloMin sedang mencari jawaban dari dokumen resmi...",
      sources: []
    };
    chatHistory.push(loadingEntry);

    chatInput.value = "";
    sendButton.disabled = true;
    chatInput.disabled = true;

    renderMessages();

    try {
      const data = await askChatRequest(question);

      loadingEntry.text = data.answer || "Maaf, tidak ada jawaban yang dikembalikan.";
      loadingEntry.sources = Array.isArray(data.sources) ? data.sources : [];

      if (isMember) {
        remainingQuota--;
      }
    } catch (error) {
      loadingEntry.text = `Gagal mendapatkan jawaban: ${error.message}`;
      loadingEntry.sources = [];
    } finally {
      isSending = false;
      renderMessages();
      updateQuota();
      updateInputState();

      if (!chatInput.disabled) {
        chatInput.focus();
      }
    }
  }


  /* ========================================
     11. EVENT LISTENERS
  ======================================== */

  chatInput.addEventListener(
    "input",
    updateInputState
  );

  chatForm.addEventListener("submit", event => {

    event.preventDefault();

    sendMessage();
  });

  // Enter to send.
  // Shift + Enter for a new line.

  chatInput.addEventListener("keydown", event => {

    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.isComposing
    ) {
      event.preventDefault();

      sendMessage();
    }
  });

  // Suggested questions.

  document.querySelectorAll(".chat-suggestion")
    .forEach(button => {

      button.addEventListener("click", () => {

        if (chatInput.disabled) return;

        chatInput.value = button.dataset.question;

        updateInputState();

        chatInput.focus();
      });
    });


  /* ========================================
     12. INITIAL RENDER
  ======================================== */

  renderMessages();

  updateQuota();

  updateInputState();
}
