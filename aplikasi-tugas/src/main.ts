import './style.css';

// ==========================================
// 1. PRIMITIVE TYPES (string, number, boolean)
// ==========================================
const APP_TITLE: string = import.meta.env.VITE_APP_TITLE || 'Manajer Tugas Kuliah';
const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || '1.0.0';
const AUTHOR_NAME: string = import.meta.env.VITE_AUTHOR_NAME || 'Mahasiswa';
const STORAGE_KEY: string = 'kuliah_tasks_v1';
let isEditingMode: boolean = false;

// ==========================================
// 2. TYPE ALIAS & UNION TYPE
// ==========================================
type TaskStatus = 'Belum Selesai' | 'Selesai';
type TaskPriority = 'Rendah' | 'Sedang' | 'Tinggi';
type FilterOption = 'Semua' | TaskStatus;

// ==========================================
// 3. INTERFACE
// ==========================================
interface CourseTask {
  id: number;
  courseName: string;
  title: string;
  priority: TaskPriority;
  deadline: string;
  status: TaskStatus;
  isCompleted: boolean;
}

// ==========================================
// 4. GENERICS SEDERHANA
// ==========================================
class LocalStorageService<T> {
  private key: string;

  constructor(storageKey: string) {
    this.key = storageKey;
  }

  saveData(items: T[]): void {
    localStorage.setItem(this.key, JSON.stringify(items));
  }

  loadData(defaultValue: T[]): T[] {
    const raw = localStorage.getItem(this.key);
    if (!raw) return defaultValue;
    try {
      return JSON.parse(raw) as T[];
    } catch {
      return defaultValue;
    }
  }
}

// ==========================================
// 5. ARRAY & INISIALISASI STATE
// ==========================================
const taskStorage = new LocalStorageService<CourseTask>(STORAGE_KEY);

const defaultTasks: CourseTask[] = [
  {
    id: 1,
    courseName: 'Pengembangan Aplikasi Web',
    title: 'Tugas Pertemuan 6: Git, npm, TypeScript, dan Vite',
    priority: 'Tinggi',
    deadline: '2026-12-05',
    status: 'Belum Selesai',
    isCompleted: false,
  },
];

let tasks: CourseTask[] = taskStorage.loadData(defaultTasks);
let currentFilter: FilterOption = 'Semua';

// ==========================================
// DOM ELEMENTS & RENDER LOGIC
// ==========================================
const appTitleEl = document.getElementById('app-title') as HTMLHeadingElement;
const appMetaEl = document.getElementById('app-meta') as HTMLParagraphElement;
const taskCounterEl = document.getElementById('task-counter') as HTMLSpanElement;
const formHeadingEl = document.getElementById('form-heading') as HTMLHeadingElement;
const taskForm = document.getElementById('task-form') as HTMLFormElement;
const taskIdInput = document.getElementById('task-id') as HTMLInputElement;
const courseInput = document.getElementById('course-name') as HTMLInputElement;
const titleInput = document.getElementById('task-title') as HTMLInputElement;
const prioritySelect = document.getElementById('task-priority') as HTMLSelectElement;
const deadlineInput = document.getElementById('task-deadline') as HTMLInputElement;
const submitBtn = document.getElementById('submit-btn') as HTMLButtonElement;
const cancelEditBtn = document.getElementById('cancel-edit-btn') as HTMLButtonElement;
const filterSelect = document.getElementById('filter-status') as HTMLSelectElement;
const taskListEl = document.getElementById('task-list') as HTMLUListElement;

// Render konfigurasi dari Environment Variables
appTitleEl.textContent = APP_TITLE;
appMetaEl.textContent = `Versi ${APP_VERSION} | Oleh ${AUTHOR_NAME} (Branch Main)`;

function renderTasks(): void {
  const filteredTasks: CourseTask[] = tasks.filter((task) => {
    if (currentFilter === 'Semua') return true;
    return task.status === currentFilter;
  });

  const pendingCount: number = tasks.filter((t) => !t.isCompleted).length;
  taskCounterEl.textContent = `${pendingCount} Belum Selesai / ${tasks.length} Total`;

  taskListEl.innerHTML = '';

  if (filteredTasks.length === 0) {
    taskListEl.innerHTML = '<li class="task-item">Tidak ada tugas pada kategori ini.</li>';
    return;
  }

  filteredTasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item ${task.isCompleted ? 'completed' : ''}`;

    const statusClass = task.isCompleted ? 'status-done' : 'status-pending';

    li.innerHTML = `
      <div>
        <div class="task-title"><strong>${task.courseName}</strong> — ${task.title}</div>
        <div class="task-meta">
          <span class="status-pill ${statusClass}">${task.status}</span>
          Prioritas: <strong>${task.priority}</strong> • Tenggat: ${task.deadline}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn btn-sm btn-success" data-action="toggle" data-id="${task.id}">
          ${task.isCompleted ? 'Batal Selesai' : 'Selesai'}
        </button>
        <button class="btn btn-sm btn-warning" data-action="edit" data-id="${task.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${task.id}">Hapus</button>
      </div>
    `;

    taskListEl.appendChild(li);
  });
}

function resetForm(): void {
  isEditingMode = false;
  taskForm.reset();
  taskIdInput.value = '';
  formHeadingEl.textContent = 'Tambah Tugas Baru';
  submitBtn.textContent = 'Simpan Tugas';
  cancelEditBtn.classList.add('hidden');
}

// Event: Tambah atau Update Tugas
taskForm.addEventListener('submit', (e: Event) => {
  e.preventDefault();

  const courseName: string = courseInput.value.trim();
  const title: string = titleInput.value.trim();
  const priority = prioritySelect.value as TaskPriority;
  const deadline: string = deadlineInput.value;

  if (!courseName || !title || !deadline) return;

  if (isEditingMode && taskIdInput.value) {
    const targetId: number = Number(taskIdInput.value);
    tasks = tasks.map((task) =>
      task.id === targetId ? { ...task, courseName, title, priority, deadline } : task
    );
  } else {
    const newTask: CourseTask = {
      id: Date.now(),
      courseName,
      title,
      priority,
      deadline,
      status: 'Belum Selesai',
      isCompleted: false,
    };
    tasks.push(newTask);
  }

  taskStorage.saveData(tasks);
  resetForm();
  renderTasks();
});

cancelEditBtn.addEventListener('click', resetForm);

// Event: Delegasi Klik (Toggle Status, Edit, Hapus)
taskListEl.addEventListener('click', (e: Event) => {
  const target = e.target as HTMLElement;
  const action = target.dataset.action;
  const id = Number(target.dataset.id);

  if (!action || !id) return;

  if (action === 'toggle') {
    tasks = tasks.map((task) => {
      if (task.id !== id) return task;
      const nextCompleted: boolean = !task.isCompleted;
      return {
        ...task,
        isCompleted: nextCompleted,
        status: nextCompleted ? 'Selesai' : 'Belum Selesai',
      };
    });
    taskStorage.saveData(tasks);
    renderTasks();
  } else if (action === 'edit') {
    const found = tasks.find((t) => t.id === id);
    if (!found) return;
    isEditingMode = true;
    taskIdInput.value = String(found.id);
    courseInput.value = found.courseName;
    titleInput.value = found.title;
    prioritySelect.value = found.priority;
    deadlineInput.value = found.deadline;
    formHeadingEl.textContent = 'Edit Tugas Kuliah';
    submitBtn.textContent = 'Perbarui Tugas';
    cancelEditBtn.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'delete') {
    tasks = tasks.filter((t) => t.id !== id);
    taskStorage.saveData(tasks);
    renderTasks();
  }
});

// Event: Filter Status
filterSelect.addEventListener('change', () => {
  currentFilter = filterSelect.value as FilterOption;
  renderTasks();
});

// Render awal
renderTasks();