// Adds projects saved on the admin page to the homepage grid and applies edits to the
// cards already in index.html. If the request fails, the page stays exactly as written.
(async () => {
    const grid = document.getElementById('portfolio-grid');
    if (!grid) return;

    let projects;
    try {
        const response = await fetch('/api/projects');
        if (!response.ok) return;
        ({ projects } = await response.json());
    } catch {
        return;
    }
    if (!projects.length) return;

    const template = grid.querySelector('.portfolio-item').cloneNode(true);
    template.classList.remove('typesetting', 'aos-init', 'aos-animate');
    template.querySelector('.text-amber-500').remove(); // price line

    // Look up every card before changing any, because edits can change the category class.
    const builtInCards = new Map(
        projects
            .filter((project) => project.builtInCard)
            .map((project) => [project, grid.querySelector(`.portfolio-item.${project.builtInCard}`)])
    );

    function fill(card, project, openSample) {
        const image = card.querySelector('img');
        card.classList.add(project.category);
        image.src = project.image;
        image.alt = project.title;
        card.querySelector('.text-cyan-500').textContent = project.categoryLabel;
        card.querySelector('h3').textContent = project.title;
        const notes = card.querySelector('p');
        notes.textContent = project.notes;
        notes.style.whiteSpace = 'pre-line';
        image.onclick = openSample;
        card.querySelector('button').onclick = openSample;
    }

    for (const project of projects) {
        if (!project.builtInCard) {
            const card = template.cloneNode(true);
            fill(card, project, () => openLightbox(project.image));
            grid.append(card);
            continue;
        }
        const card = builtInCards.get(project);
        if (!card) continue;
        if (!project.visible) {
            card.remove();
            continue;
        }
        card.classList.remove(project.builtInCard);
        fill(card, project, () => openGallery(project.category));
    }

    // Re-apply the selected tab in case a visitor picked one before this finished.
    document.querySelector('.tab-btn.tab-active')?.click();
    AOS.refreshHard();
})();
