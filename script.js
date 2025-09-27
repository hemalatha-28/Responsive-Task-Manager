const STORAGE_KEY = 'rtm_tasks_v1';
let tasks = [];
let filter = 'all';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const qs = sel => document.querySelector(sel);
const qsa = sel => Array.from(document.querySelectorAll(sel));

function loadTasks() {
    try { tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [] }
    catch { tasks = [] }
}
function saveTasks() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }

function renderTasks() {
    const container = qs('#tasksList');
    container.innerHTML = '';
    let visible = tasks.slice();
    if (filter === 'active') visible = visible.filter(t => !t.completed);
    if (filter === 'completed') visible = visible.filter(t => t.completed);
    visible.sort((a, b) => a.createdAt - b.createdAt);
    qs('#emptyState').style.display = visible.length ? 'none' : '';
    for (const t of visible) {
        const col = document.createElement('div');
        col.className = 'col-12 col-md-6 col-lg-4';

        const card = document.createElement('div');
        card.className = 'card task-card ' + (t.completed ? 'completed' : '');
        card.dataset.id = t.id;

        const body = document.createElement('div');
        body.className = 'card-body d-flex gap-3 align-items-start';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'form-check-input mt-1';
        checkbox.checked = t.completed;
        checkbox.onchange = () => toggleComplete(t.id);

        const content = document.createElement('div');
        content.className = 'flex-grow-1';

        const title = document.createElement('div');
        title.className = 'd-flex justify-content-between';
        title.innerHTML = `<div>
        <div class="fw-semibold task-title">${escapeHtml(t.title)}</div>
        <div class="small-muted mt-1">${t.due ? ('Due: ' + formatDate(t.due)) : ''}</div>
      </div>`;

        const controls = document.createElement('div');
        controls.className = 'd-flex gap-2 ms-2';

        const badge = document.createElement('span');
        badge.className = 'badge priority-badge ' + (t.priority || 'medium');
        badge.textContent = capitalize(t.priority || 'medium');

        const edit = document.createElement('button');
        edit.className = 'btn btn-sm btn-outline-secondary';
        edit.innerHTML = '<i class="bi bi-pencil"></i>';
        edit.onclick = () => openEditModal(t.id);

        const del = document.createElement('button');
        del.className = 'btn btn-sm btn-outline-danger';
        del.innerHTML = '<i class="bi bi-trash"></i>';
        del.onclick = () => deleteTask(t.id);

        controls.append(badge, edit, del);
        content.append(title);
        body.append(checkbox, content, controls);
        card.append(body);
        col.append(card);
        container.append(col);
    }
    updateProgress();
}

function escapeHtml(s) {
    return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]))
}
function capitalize(s) { return s[0].toUpperCase() + s.slice(1) }
function formatDate(d) {
    const dt = new Date(d);
    return isNaN(dt) ? d : dt.toLocaleDateString();
}

function addTask(t, p, d) {
    tasks.push({ id: uid(), title: t, priority: p, due: d || null, completed: false, createdAt: Date.now() });
    saveTasks(); renderTasks();
}
function toggleComplete(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    saveTasks(); renderTasks();
}
function deleteTask(id) {
    if (!confirm('Delete this task?')) return;
    tasks = tasks.filter(x => x.id !== id);
    saveTasks(); renderTasks();
}
function openEditModal(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    qs('#editId').value = t.id;
    qs('#editTitle').value = t.title;
    qs('#editPriority').value = t.priority;
    qs('#editDue').value = t.due || '';
    new bootstrap.Modal(qs('#editModal')).show();
}
function saveEdit() {
    const id = qs('#editId').value;
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.title = qs('#editTitle').value.trim();
    t.priority = qs('#editPriority').value;
    t.due = qs('#editDue').value || null;
    saveTasks(); renderTasks();
    bootstrap.Modal.getInstance(qs('#editModal')).hide();
}
function updateProgress() {
    const total = tasks.length,
        c = tasks.filter(t => t.completed).length,
        a = total - c,
        p = total ? Math.round(c / total * 100) : 0;
    qs('#progressBar').style.width = p + '%';
    qs('#progressText').textContent = `${c} of ${total} tasks completed`;
    qs('#statsText').textContent = `${a} active • ${c} completed`;
}

function wire() {
    loadTasks();
    renderTasks();
    qs('#taskForm').onsubmit = e => {
        e.preventDefault();
        const t = qs('#taskInput').value.trim();
        if (!t) return;
        addTask(t, qs('#prioritySelect').value, qs('#dueInput').value);
        qs('#taskInput').value = '';
        qs('#dueInput').value = '';
        qs('#prioritySelect').value = 'medium';
    };
    qs('#filterAll').onclick = () => { filter = 'all'; updateFilterButtons(); renderTasks() };
    qs('#filterActive').onclick = () => { filter = 'active'; updateFilterButtons(); renderTasks() };
    qs('#filterCompleted').onclick = () => { filter = 'completed'; updateFilterButtons(); renderTasks() };
    qs('#saveEditBtn').onclick = () => saveEdit();
    qs('#deleteFromModal').onclick = () => {
        const id = qs('#editId').value;
        if (!id) return;
        if (!confirm('Delete this task?')) return;
        tasks = tasks.filter(x => x.id !== id);
        saveTasks(); renderTasks();
        bootstrap.Modal.getInstance(qs('#editModal')).hide();
    };
    qs('#clearAllBtn').onclick = () => {
        if (!confirm('Clear ALL tasks?')) return;
        tasks = [];
        saveTasks();
        renderTasks();
    };
    qs('#exportBtn').onclick = () => {
        const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tasks.json';
        a.click();
        URL.revokeObjectURL(url);
    };
    document.addEventListener('keydown', e => {
        if (e.key === 'n' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
            e.preventDefault();
            qs('#taskInput').focus();
        }
    });
}
function updateFilterButtons() {
    qsa('#filterAll,#filterActive,#filterCompleted').forEach(b => b.classList.remove('active'));
    if (filter === 'all') qs('#filterAll').classList.add('active');
    if (filter === 'active') qs('#filterActive').classList.add('active');
    if (filter === 'completed') qs('#filterCompleted').classList.add('active');
}

wire();
