
import { ROLES } from "../core/rbac.js";


/* ========================================
   1. DEMO ACCOUNTS
======================================== */

const DEMO_ACCOUNTS = {

    ketua: {
        password: "demo123",
        role: ROLES.CHAIRMAN
    },

    sekretaris: {
        password: "demo123",
        role: ROLES.SECRETARY
    },

    pengurus: {
        password: "demo123",
        role: ROLES.BOARD_MEMBER
    }

};


/* ========================================
   2. RENDER LOGIN
======================================== */

export function renderLogin() {

    return `

        <div class="login-page">

            <div class="login-card">

                <!-- BRAND -->

                <div class="login-brand">

                    <div class="login-logo">H</div>

                    <h1>Halo<span>Min</span></h1>

                    <small>
                        Organizational Assistant
                    </small>

                </div>


                <!-- HEADING -->

                <div class="login-heading">

                    <h2>Masuk ke Sistem</h2>

                    <p>
                        Gunakan akun sesuai hak akses Anda.
                    </p>

                </div>


                <!-- LOGIN FORM -->

                <form id="login-form">

                    <div class="login-field">

                        <label for="login-username">
                            Username
                        </label>

                        <input
                            type="text"
                            id="login-username"
                            placeholder="Masukkan username"
                            autocomplete="username"
                            required
                        >

                    </div>


                    <div class="login-field">

                        <label for="login-password">
                            Password
                        </label>

                        <div class="login-password-field">

                            <input
                                type="password"
                                id="login-password"
                                placeholder="Masukkan password"
                                autocomplete="current-password"
                                required
                            >

                            <button
                                type="button"
                                id="toggle-password"
                                aria-pressed="false"
                            >
                                Lihat
                            </button>

                        </div>

                    </div>


                    <div
                        id="login-error"
                        class="login-error"
                        role="alert"
                        hidden
                    ></div>


                    <button
                        type="submit"
                        class="login-submit"
                        id="login-submit"
                        disabled
                    >
                        Masuk
                    </button>

                </form>


                <!-- DEMO ACCOUNTS -->

                <div class="login-demo">

                    <small class="login-demo-title">
                        AKUN DEMO (KLIK UNTUK ISI)
                    </small>

                    <div class="login-demo-options">

                        <button
                            type="button"
                            data-account="ketua"
                        >
                            Ketua
                        </button>

                        <button
                            type="button"
                            data-account="sekretaris"
                        >
                            Sekretaris
                        </button>

                        <button
                            type="button"
                            data-account="pengurus"
                        >
                            Pengurus
                        </button>

                    </div>
                </div>


                <!-- FOOTER -->

                <div class="login-footer">
                    <small>
                        HaloMin AI &copy; 2026
                    </small>

                </div> 

            </div>

        </div>

    `;
}


/* ========================================
   3. INITIALIZE LOGIN
======================================== */

export function initLogin(onLogin) {

    const form = document.getElementById("login-form");

    const username = document.getElementById("login-username");

    const password = document.getElementById("login-password");

    const submitButton = document.getElementById("login-submit");

    const togglePassword = document.getElementById("toggle-password");

    const errorMessage = document.getElementById("login-error");

    const demoButtons = document.querySelectorAll(
        ".login-demo-options button"
    );


    /* ------------------------------------
       FORM STATE
    ------------------------------------ */

    function updateFormState() {

        submitButton.disabled =
            !username.value.trim() ||
            !password.value;

        errorMessage.hidden = true;

    }


    username.addEventListener("input", updateFormState);

    password.addEventListener("input", updateFormState);


    /* ------------------------------------
       TOGGLE PASSWORD
    ------------------------------------ */

    togglePassword.addEventListener("click", () => {

        const isHidden = password.type === "password";

        password.type = isHidden ? "text" : "password";

        togglePassword.textContent =
            isHidden ? "Sembunyikan" : "Lihat";

        togglePassword.setAttribute(
            "aria-pressed",
            String(isHidden)
        );

    });


    /* ------------------------------------
       DEMO ACCOUNT SELECTION
    ------------------------------------ */

    demoButtons.forEach(button => {

        button.addEventListener("click", () => {

            const accountName = button.dataset.account;

            const account = DEMO_ACCOUNTS[accountName];

            if (!account) return;

            username.value = accountName;

            password.value = account.password;

            demoButtons.forEach(item => {

                item.classList.toggle(
                    "active",
                    item === button
                );

            });

            updateFormState();

        });

    });


    /* ------------------------------------
       LOGIN SUBMISSION
    ------------------------------------ */

    form.addEventListener("submit", event => {

        event.preventDefault();

        const enteredUsername =
            username.value.trim().toLowerCase();

        const enteredPassword = password.value;

        const account = Object.hasOwn(
            DEMO_ACCOUNTS,
            enteredUsername
        )
            ? DEMO_ACCOUNTS[enteredUsername]
            : null;


        if (!account || account.password !== enteredPassword) {

            errorMessage.textContent =
                "Username atau password tidak sesuai.";

            errorMessage.hidden = false;

            return;

        }


        onLogin({
            username: enteredUsername,
            role: account.role
        });

    });


    updateFormState();

}
