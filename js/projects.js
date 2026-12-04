const projects = window.PROJECTS || [];

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function projectCard(project) {
    const card = el('article', 'project');
    if (project.image) {
        const img = el('img');
        img.src = project.image;
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => img.remove();
        card.append(img);
    }
    const body = el('div', 'project-body');
    body.append(el('h2', '', project.title));
    if (project.year) body.append(el('span', 'note', project.year));
    if (project.description) body.append(el('p', '', project.description));
    if (project.tags?.length) {
        const tags = el('div', 'project-tags');
        tags.append(...project.tags.map(tag => el('span', '', tag)));
        body.append(tags);
    }
    const links = el('div', 'project-links');
    for (const [label, url] of [['VIEW ↗', project.link], ['SOURCE ↗', project.source]]) {
        if (!url) continue;
        const link = el('a', '', label);
        link.href = url;
        links.append(link);
    }
    if (links.children.length) body.append(links);
    card.append(body);
    return card;
}

document.getElementById('projects').replaceChildren(...(projects.length
    ? projects.map(projectCard)
    : [el('p', 'empty', 'No projects yet.')]));
