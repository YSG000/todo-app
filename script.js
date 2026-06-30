// ===== 상태 =====
const STORAGE_KEY = "todos";
let todos = [];
let currentCategory = "all"; // all | 업무 | 개인 | 공부  (사이드바)
let currentFilter = "all"; // all | active | completed (상태 필터)
let currentSort = "created"; // created | due | active
let searchTerm = "";

// ===== DOM =====
const sideNav = document.getElementById("side-nav");
const pageTitle = document.getElementById("page-title");
const searchInput = document.getElementById("search-input");

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const categorySelect = document.getElementById("category-select");
const dueInput = document.getElementById("due-input");

const filterArea = document.getElementById("filter-area");
const sortSelect = document.getElementById("sort-select");

const list = document.getElementById("todo-list");
const emptyMessage = document.getElementById("empty-message");

// 요약 카드
const statTotal = document.getElementById("stat-total");
const statActive = document.getElementById("stat-active");
const statCompleted = document.getElementById("stat-completed");
const statRate = document.getElementById("stat-rate");
const cardProgressFill = document.getElementById("card-progress-fill");
const sideProgressText = document.getElementById("side-progress-text");
const sideProgressFill = document.getElementById("side-progress-fill");

// ===== 저장 / 불러오기 =====
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function load() {
  const data = localStorage.getItem(STORAGE_KEY);
  todos = data ? JSON.parse(data) : [];
}

// ===== CRUD =====
function addTodo(text, category, due) {
  todos.push({
    id: Date.now(),
    text,
    category,
    due: due || "",
    completed: false,
  });
  save();
  render();
}

function deleteTodo(id) {
  todos = todos.filter((t) => t.id !== id);
  save();
  render();
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    save();
    render();
  }
}

function updateTodo(id, newText) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.text = newText;
    save();
    render();
  }
}

// ===== 필터 + 검색 + 정렬 적용 =====
function getVisibleTodos() {
  let result = todos.slice();

  // 사이드바 카테고리
  if (currentCategory !== "all") {
    result = result.filter((t) => t.category === currentCategory);
  }

  // 상태 필터
  if (currentFilter === "active") {
    result = result.filter((t) => !t.completed);
  } else if (currentFilter === "completed") {
    result = result.filter((t) => t.completed);
  }

  // 검색
  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    result = result.filter((t) => t.text.toLowerCase().includes(term));
  }

  // 정렬
  if (currentSort === "due") {
    // 마감일 빠른 순, 마감일 없는 항목은 뒤로
    result.sort((a, b) => {
      if (!a.due && !b.due) return b.id - a.id;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });
  } else if (currentSort === "active") {
    // 미완료 우선, 같으면 최신 등록순
    result.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.id - a.id;
    });
  } else {
    // 등록순(최신 위)
    result.sort((a, b) => b.id - a.id);
  }

  return result;
}

// ===== 마감일 표기 =====
function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// 마감일 상태 클래스/라벨 계산
function describeDue(due, completed) {
  if (!due) return { cls: "due-none", label: "—" };

  const today = getTodayStr();
  const [y, mo, d] = due.split("-");
  const label = `${Number(mo)}월 ${Number(d)}일`;

  if (completed) return { cls: "", label };
  if (due < today) return { cls: "due-over", label: `${label} (지남)` };
  if (due === today) return { cls: "due-soon", label: `${label} (오늘)` };

  // 3일 이내 임박
  const diff =
    (new Date(due) - new Date(today)) / (1000 * 60 * 60 * 24);
  if (diff <= 3) return { cls: "due-soon", label: `${label} (임박)` };
  return { cls: "", label };
}

// ===== 통계 갱신 =====
function updateStats() {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const active = total - done;
  const rate = total === 0 ? 0 : Math.round((done / total) * 100);

  statTotal.textContent = total;
  statActive.textContent = active;
  statCompleted.textContent = done;
  statRate.textContent = `${rate}%`;
  cardProgressFill.style.width = `${rate}%`;

  sideProgressText.textContent = `${rate}%`;
  sideProgressFill.style.width = `${rate}%`;

  // 사이드바 카테고리별 개수
  const counts = { all: total, 업무: 0, 개인: 0, 공부: 0 };
  todos.forEach((t) => {
    if (counts[t.category] !== undefined) counts[t.category]++;
  });
  document.querySelectorAll(".nav-count").forEach((el) => {
    el.textContent = counts[el.dataset.count] ?? 0;
  });
}

// ===== 렌더링 =====
function render() {
  list.innerHTML = "";
  const visible = getVisibleTodos();

  emptyMessage.style.display = visible.length === 0 ? "block" : "none";

  visible.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.completed ? " completed" : "");

    // 체크
    const checkWrap = document.createElement("span");
    checkWrap.className = "col-check";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.addEventListener("change", () => toggleTodo(todo.id));
    checkWrap.appendChild(checkbox);

    // 제목
    const span = document.createElement("span");
    span.className = "todo-text";
    span.textContent = todo.text;

    // 카테고리
    const tag = document.createElement("span");
    tag.className = "category-tag " + todo.category;
    tag.textContent = todo.category;

    // 마감일
    const dueInfo = describeDue(todo.due, todo.completed);
    const dueEl = document.createElement("span");
    dueEl.className = "due-date " + dueInfo.cls;
    dueEl.textContent = dueInfo.label;

    // 액션
    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn edit";
    editBtn.textContent = "수정";
    editBtn.addEventListener("click", () => startEdit(li, todo));

    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn delete";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => deleteTodo(todo.id));

    actions.append(editBtn, delBtn);
    li.append(checkWrap, span, tag, dueEl, actions);
    list.appendChild(li);
  });

  updateStats();
}

// 인라인 수정
function startEdit(li, todo) {
  li.innerHTML = "";
  li.className = "todo-item";

  const row = document.createElement("div");
  row.className = "edit-row";

  const editInput = document.createElement("input");
  editInput.type = "text";
  editInput.className = "edit-input";
  editInput.value = todo.text;
  editInput.maxLength = 100;

  const saveBtn = document.createElement("button");
  saveBtn.className = "icon-btn edit";
  saveBtn.textContent = "저장";

  const cancelBtn = document.createElement("button");
  cancelBtn.className = "icon-btn";
  cancelBtn.textContent = "취소";

  row.append(editInput, saveBtn, cancelBtn);
  li.appendChild(row);
  editInput.focus();

  const commit = () => {
    const newText = editInput.value.trim();
    if (newText === "") {
      alert("내용을 입력하세요.");
      editInput.focus();
      return;
    }
    updateTodo(todo.id, newText);
  };

  saveBtn.addEventListener("click", commit);
  cancelBtn.addEventListener("click", render);
  editInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") commit();
    if (e.key === "Escape") render();
  });
}

// ===== 이벤트 =====

// 추가
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (text === "") return;
  addTodo(text, categorySelect.value, dueInput.value);
  input.value = "";
  dueInput.value = "";
  input.focus();
});

// 사이드바 카테고리
sideNav.addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-item");
  if (!btn) return;
  currentCategory = btn.dataset.category;
  document
    .querySelectorAll(".nav-item")
    .forEach((b) => b.classList.toggle("active", b === btn));
  pageTitle.textContent =
    currentCategory === "all" ? "전체 할 일" : `${currentCategory} 할 일`;
  render();
});

// 상태 필터
filterArea.addEventListener("click", (e) => {
  const btn = e.target.closest(".filter-btn");
  if (!btn) return;
  currentFilter = btn.dataset.filter;
  document
    .querySelectorAll(".filter-btn")
    .forEach((b) => b.classList.toggle("active", b === btn));
  render();
});

// 정렬
sortSelect.addEventListener("change", () => {
  currentSort = sortSelect.value;
  render();
});

// 검색
searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim();
  render();
});

// ===== 초기화 =====
load();
render();
