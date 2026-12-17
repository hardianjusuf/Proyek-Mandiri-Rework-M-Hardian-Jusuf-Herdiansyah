// HaloMin AI - Application Entry Point

import { renderDashboard } from "./menus/dashboard.js";
import { renderExtraction, initExtraction } from "./menus/extraction.js";
import { renderArchive, initArchive } from "./menus/archive.js";
import { renderChat, initChat } from "./menus/chat.js";
import { renderKnowledge, initKnowledge } from "./menus/knowledge.js";
import { renderLogin, initLogin } from "./menus/login.js";
import { CURRENT_ROLE, setCurrentUser, isAuthenticated, canAccessPage, clearCurrentUser } from "./core/rbac.js";


// DOM Elements
const navigation = document.getElementById("navigation");
const pageTitle = document.getElementById("page-title");
const mainContent = document.getElementById("main-content");


// Page Configuration
const pages = {
    dashboard: {
        title: "Dashboard",
        render: renderDashboard
    },
    extraction: {
        title: "Ekstraksi Surat",
        render: renderExtraction,
        init: initExtraction
    },
    archive: {
        title: "Arsip Surat",
        render: renderArchive,
        init: initArchive
    },
    chat: {
        title: "Tanya Min!",
        render: renderChat,
        init: initChat
    },
    knowledge: {
        title: "Sumber Dokumen",
        render: () => renderKnowledge(CURRENT_ROLE),
        init: () => initKnowledge(CURRENT_ROLE)
    }
};


// Page Navigation
function navigate(page) {

    if (!isAuthenticated()) {

        showLogin();

        return;

    }

    if (!Object.hasOwn(pages, page)) {

        page = "dashboard";

    }

    if (!canAccessPage(page)) {

        return;

    }

    if (!Object.hasOwn(pages, page)) {
        page = "dashboard";
    }

    const currentPage = pages[page];

    // Update page title
    pageTitle.textContent = currentPage.title;

    // Update active navigation
    navigation.querySelectorAll("button[data-page]").forEach(button => {

        const activePage = page === "knowledge" ? "chat" : page;

        button.classList.toggle(
            "active",
            button.dataset.page === activePage
        );
    });

    // Render page content
    if (currentPage.render) {
        mainContent.innerHTML = currentPage.render();
        if (typeof currentPage.init === "function") {
            currentPage.init();
        }
    } else {
        mainContent.innerHTML = `
            <h1>${currentPage.title}</h1>
            <p>Halaman dalam tahap pengembangan.</p>
        `;
    }
}

// fungsi untuk menampilkan halaman login
/* ========================================
   LOGIN PAGE
======================================== */
function showLogin() {

    document.querySelector(".topbar").hidden = true;

    document.body.classList.add("login-mode");

    mainContent.innerHTML = renderLogin();

    initLogin(user => {

        console.log("Login berhasil:", user);

        setCurrentUser(user);

        console.log("Session berhasil disimpan");

        document.querySelector(".topbar").hidden = false;

        document.body.classList.remove("login-mode");

        updateNavigation();

        navigate("dashboard");

    });

}

function updateNavigation() {

    navigation.querySelectorAll("button[data-page]")
        .forEach(button => {

            const page = button.dataset.page;

            button.hidden = !canAccessPage(page);

        });

}

// Navigation Event
document.addEventListener("click", (event) => {

    const button = event.target.closest("button[data-page]");

    if (button) {
        navigate(button.dataset.page);
    }
});

// Logout Event
document.getElementById("logout-button")
    .addEventListener("click", () => {

        clearCurrentUser();

        showLogin();

    });

// Application Initialization
showLogin();


