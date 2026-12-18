import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, firebaseReady } from "./firebase-config.js";

const messageEl = document.querySelector("#auth-message");
const passwordInput = document.querySelector("#password");
const togglePasswordBtn = document.querySelector("#toggle-password");

const CONFIG_ERROR =
  "Проект Firebase не настроен: заполните VITE_FIREBASE_* в .env и пересоберите проект";

function showMessage(text) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  if (!messageEl) return;
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function getAuthErrorMessage(code) {
  switch (code) {
    case "auth/email-already-in-use":
      return "Пользователь с таким email уже зарегистрирован";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Неверный email или пароль";
    case "auth/weak-password":
      return "Пароль должен содержать минимум 6 символов";
    case "auth/invalid-email":
      return "Введите корректный email";
    case "auth/configuration-not-found":
    case "auth/api-key-not-valid":
      return "Проект Firebase не настроен: проверьте переменные VITE_FIREBASE_* в .env";
    default:
      return "Не удалось выполнить операцию. Попробуйте ещё раз";
  }
}

togglePasswordBtn?.addEventListener("click", () => {
  if (!passwordInput) return;
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Скрыть" : "Показать";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
});

if (!firebaseReady) {
  showMessage(CONFIG_ERROR);
}

const registerForm = document.querySelector("#register-form");
registerForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!firebaseReady) {
    showMessage(CONFIG_ERROR);
    return;
  }
  hideMessage();

  const email = registerForm.email.value.trim();
  const password = registerForm.password.value;
  const submitBtn = registerForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { user } = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    await setDoc(doc(db, "users", user.uid), {
      email: user.email,
      role: "user",
    });
    window.location.href = "./index.html";
  } catch (error) {
    showMessage(getAuthErrorMessage(error.code));
  } finally {
    submitBtn.disabled = false;
  }
});

const loginForm = document.querySelector("#login-form");
loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!firebaseReady) {
    showMessage(CONFIG_ERROR);
    return;
  }
  hideMessage();

  const email = loginForm.email.value.trim();
  const password = loginForm.password.value;
  const submitBtn = loginForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const userSnap = await getDoc(doc(db, "users", user.uid));

    if (userSnap.exists() && userSnap.data().role === "admin") {
      window.location.href = "./admin.html";
      return;
    }

    await signOut(auth);
    showMessage("Нет доступа");
  } catch (error) {
    showMessage(getAuthErrorMessage(error.code));
  } finally {
    submitBtn.disabled = false;
  }
});