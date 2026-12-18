import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "./firebase-config.js";

const booksCollection = collection(db, "books");
const bookForm = document.querySelector("#book-form");
const booksTbody = document.querySelector("#books-tbody");
const messageEl = document.querySelector("#books-message");
const logoutBtn = document.querySelector("#logout-btn");

let books = [];
let editingId = null;

function showMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function createCellInput(value, type = "text", extraAttrs = "") {
  const input = document.createElement("input");
  input.type = type;
  input.value = value;
  input.className =
    "w-full h-9 px-2.5 bg-surface border border-primary rounded-md text-sm " +
    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary";
  if (extraAttrs === "year") {
    input.min = "1000";
    input.max = "2100";
  }
  input.required = true;
  return input;
}

function createActionButton(label, title, classes, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.title = title;
  btn.setAttribute("aria-label", title);
  btn.className = classes;
  btn.addEventListener("click", onClick);
  return btn;
}

function renderBooks() {
  booksTbody.replaceChildren();

  if (books.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.className = "py-6 px-4 text-center text-sm";
    td.textContent = "Книг пока нет";
    tr.appendChild(td);
    booksTbody.appendChild(tr);
    return;
  }

  for (const book of books) {
    const tr = document.createElement("tr");
    const isEditing = editingId === book.id;

    if (isEditing) {
      const titleInput = createCellInput(book.title, "text");
      const authorInput = createCellInput(book.author, "text");
      const yearInput = createCellInput(String(book.year), "number", "year");
      const genreInput = createCellInput(book.genre, "text");

      for (const control of [titleInput, authorInput, yearInput, genreInput]) {
        const td = document.createElement("td");
        td.className = "py-2.5 px-3";
        td.appendChild(control);
        tr.appendChild(td);
      }

      const actionsTd = document.createElement("td");
      actionsTd.className = "py-2.5 px-4 text-right whitespace-nowrap";

      const saveBtn = createActionButton(
        "✓",
        "Сохранить",
        "inline-flex items-center justify-center w-8 h-8 font-bold text-surface bg-primary rounded-md cursor-pointer hover:brightness-90",
        () => saveBook(book.id, titleInput, authorInput, yearInput, genreInput, saveBtn),
      );

      actionsTd.appendChild(saveBtn);
      tr.appendChild(actionsTd);
    } else {
      for (const value of [book.title, book.author, String(book.year), book.genre]) {
        const td = document.createElement("td");
        td.className = "py-3 px-4";
        td.textContent = value;
        tr.appendChild(td);
      }

      const actionsTd = document.createElement("td");
      actionsTd.className = "py-3 px-4 text-right whitespace-nowrap space-x-2";

      const editBtn = createActionButton(
        "Изменить",
        "Изменить книгу",
        "h-8 px-3 text-xs font-semibold text-primary border border-accent rounded-md cursor-pointer hover:bg-bg",
        () => {
          editingId = book.id;
          renderBooks();
        },
      );

      const deleteBtn = createActionButton(
        "Удалить",
        "Удалить книгу",
        "h-8 px-3 text-xs font-semibold text-danger border border-accent rounded-md cursor-pointer hover:bg-danger/10",
        () => removeBook(book.id, deleteBtn),
      );

      actionsTd.append(editBtn, deleteBtn);
      tr.appendChild(actionsTd);
    }

    booksTbody.appendChild(tr);
  }
}

async function loadBooks() {
  hideMessage();
  try {
    const snapshot = await getDocs(booksCollection);
    books = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }));
    renderBooks();
  } catch {
    showMessage("Не удалось загрузить список книг");
  }
}

bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const submitBtn = bookForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  const newBook = {
    title: bookForm.title.value.trim(),
    author: bookForm.author.value.trim(),
    year: Number(bookForm.year.value),
    genre: bookForm.genre.value.trim(),
  };

  try {
    const docRef = await addDoc(booksCollection, newBook);
    books.push({ id: docRef.id, ...newBook });
    bookForm.reset();
    renderBooks();
  } catch {
    showMessage("Не удалось добавить книгу");
  } finally {
    submitBtn.disabled = false;
  }
});

async function saveBook(id, titleInput, authorInput, yearInput, genreInput, saveBtn) {
  hideMessage();

  const title = titleInput.value.trim();
  const author = authorInput.value.trim();
  const year = Number(yearInput.value);
  const genre = genreInput.value.trim();

  if (!title || !author || !Number.isFinite(year) || !genre) {
    showMessage("Заполните все поля корректно");
    return;
  }

  saveBtn.disabled = true;
  const updatedBook = { title, author, year, genre };

  try {
    await updateDoc(doc(db, "books", id), updatedBook);
    books = books.map((item) => (item.id === id ? { id, ...updatedBook } : item));
    editingId = null;
    renderBooks();
  } catch {
    showMessage("Не удалось сохранить изменения");
    saveBtn.disabled = false;
  }
}

async function removeBook(id, deleteBtn) {
  hideMessage();
  deleteBtn.disabled = true;

  try {
    await deleteDoc(doc(db, "books", id));
    books = books.filter((item) => item.id !== id);
    if (editingId === id) {
      editingId = null;
    }
    renderBooks();
  } catch {
    showMessage("Не удалось удалить книгу");
    deleteBtn.disabled = false;
  }
}

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "./index.html";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "./index.html";
    return;
  }

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (!userSnap.exists() || userSnap.data().role !== "admin") {
      await signOut(auth);
      window.location.href = "./index.html";
      return;
    }
    await loadBooks();
  } catch {
    showMessage("Ошибка проверки прав доступа");
  }
});