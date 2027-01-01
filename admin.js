const $ = (id) => document.getElementById(id);

const MAX_SIDE = 1600;
let projects = [];
let categories = {};
let current = null; // the project being edited, or null when adding one
let pickedFile = null;
let dirty = false;

class SignedOutError extends Error {}

async function api(path, options = {}) {
    let response;
    try {
        response = await fetch(`/api/admin/${path}`, options);
    } catch {
        throw new Error('Could not reach the website. Check your connection and try again.');
    }
    const data = await response.json().catch(() => ({}));
    if (response.ok) return data;
    if (response.status === 401 && path !== 'session') throw new SignedOutError(data.error);
    if (response.status === 429) throw new Error('Too many tries. Wait a minute, then try again.');
    throw new Error(data.error || 'Something went wrong. Please try again.');
}

const sendJson = (method, body) => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
});

function showLogin(message = '') {
    $('manager').hidden = true;
    $('login').hidden = false;
    $('loginMessage').textContent = message;
    $('password').focus();
}

async function load() {
    const data = await api('projects');
    projects = data.projects;
    categories = data.categories;
    $('category').replaceChildren(
        new Option('Choose a category', ''),
        ...Object.entries(categories).map(([value, label]) => new Option(label, value))
    );
    $('login').hidden = true;
    $('manager').hidden = false;
    renderList();
}

function renderList() {
    $('projects').replaceChildren(...projects.map((project) => {
        const row = document.createElement('button');
        row.className = 'row';
        row.type = 'button';
        row.setAttribute('aria-current', String(project.id === current?.id));
        row.onclick = () => leaveEditor() && edit(project);

        const image = new Image();
        image.loading = 'lazy';
        image.alt = '';
        image.src = project.image;

        const text = document.createElement('span');
        const title = document.createElement('strong');
        title.textContent = project.title;
        const category = document.createElement('span');
        category.className = 'muted';
        category.textContent = categories[project.category];
        text.append(title, category);

        row.append(image, text);
        if (!project.visible) {
            const tag = document.createElement('span');
            tag.className = 'hidden-tag';
            tag.textContent = 'Hidden';
            row.append(tag);
        }

        const item = document.createElement('li');
        item.append(row);
        return item;
    }));
}

function showPreview(src) {
    const preview = $('preview');
    if (!src) return void (preview.textContent = 'No image yet');
    const image = new Image();
    image.alt = 'Selected image';
    image.onerror = () => { preview.textContent = 'Image not found'; };
    image.src = src;
    preview.replaceChildren(image);
}

function setMessage(text, isError = false) {
    $('message').textContent = text;
    $('message').classList.toggle('error', isError);
}

function fillEditor(project) {
    current = project;
    pickedFile = null;
    dirty = false;
    $('editorTitle').textContent = project ? `Edit ${project.title}` : 'Add a project';
    $('title').value = project?.title ?? '';
    $('category').value = project?.category ?? '';
    $('notes').value = project?.notes ?? '';
    $('visible').checked = project?.visible ?? true;
    $('file').value = '';
    showPreview(project?.image);
    setMessage('');
    renderList();
}

function edit(project) {
    fillEditor(project);
    $('layout').classList.add('editing');
    $('editorTitle').focus({ preventScroll: true });
    if (matchMedia('(max-width: 820px)').matches) scrollTo(0, 0);
}

const leaveEditor = () => !dirty || confirm('Discard the changes you have not saved?');

// Shrinks the image in the browser, so big design files still upload and load quickly.
async function prepareImage(file) {
    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('That image could not be opened. Use a JPG, PNG or WebP file.');
    }
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    const toBlob = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.88));

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob = await toBlob('image/webp');
    if (blob?.type !== 'image/webp') {
        // This browser cannot write WebP. JPG has no transparency, so put white behind it.
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        blob = await toBlob('image/jpeg');
    }
    if (!blob) throw new Error('That image could not be prepared. Try a different file.');
    return blob;
}

$('loginForm').onsubmit = async (event) => {
    event.preventDefault();
    const button = event.target.querySelector('button');
    button.disabled = true;
    $('loginMessage').textContent = '';
    try {
        await api('session', sendJson('POST', { password: $('password').value }));
        $('password').value = '';
        await load();
        // After a session runs out mid-edit, keep whatever was typed.
        if (dirty) $('category').value = $('category').dataset.chosen;
        else fillEditor(null);
    } catch (error) {
        $('loginMessage').textContent = error.message;
    } finally {
        button.disabled = false;
    }
};

$('projectForm').oninput = () => {
    dirty = true;
    $('category').dataset.chosen = $('category').value;
    setMessage('');
};

$('file').onchange = () => {
    pickedFile = $('file').files[0] ?? null;
    showPreview(pickedFile ? URL.createObjectURL(pickedFile) : current?.image);
};

$('projectForm').onsubmit = async (event) => {
    event.preventDefault();
    if (!pickedFile && !current) return setMessage('Choose an image.', true);

    $('save').disabled = true;
    $('projects').inert = $('addNew').disabled = $('back').disabled = true;
    setMessage('Saving…');
    try {
        let image = current?.image;
        if (pickedFile) {
            const body = await prepareImage(pickedFile);
            ({ image } = await api('images', { method: 'POST', body }));
        }
        const { project } = await api(
            current ? `projects/${current.id}` : 'projects',
            sendJson(current ? 'PUT' : 'POST', {
                title: $('title').value,
                category: $('category').value,
                notes: $('notes').value,
                visible: $('visible').checked,
                image,
            })
        );
        projects = current
            ? projects.map((item) => (item.id === project.id ? project : item))
            : [project, ...projects];
        fillEditor(project);
        setMessage(project.visible ? 'Saved. It is on your homepage.' : 'Saved. It is hidden from your homepage.');
    } catch (error) {
        setMessage(error.message, true);
        if (error instanceof SignedOutError) {
            $('category').dataset.chosen = $('category').value;
            dirty = true;
            showLogin(error.message);
        }
    } finally {
        $('save').disabled = false;
        $('projects').inert = $('addNew').disabled = $('back').disabled = false;
    }
};

$('addNew').onclick = () => leaveEditor() && edit(null);

$('back').onclick = () => {
    if (!leaveEditor()) return;
    fillEditor(null);
    $('layout').classList.remove('editing');
};

$('signOut').onclick = async () => {
    if (!leaveEditor()) return;
    try {
        await api('session', { method: 'DELETE' });
        dirty = false;
        location.reload();
    } catch (error) {
        setMessage(error.message, true);
    }
};

addEventListener('beforeunload', (event) => {
    if (dirty) event.preventDefault();
});

load().then(() => fillEditor(null), (error) => {
    showLogin(error instanceof SignedOutError ? '' : error.message);
});
