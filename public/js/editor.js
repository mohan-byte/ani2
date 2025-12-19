/**
 * Assam Animation Studio Client-Side Logic
 * Handles UI, API interactions, GSAP animation management, and responsive dragging.
 * This file assumes GSAP and necessary DOM elements are present in views/editor.hbs.
 */

// Global State
const state = {
    projectId: null,
    projectName: 'Animation Project',
    selectedAsset: null, 
    currentTime: 0,
    totalDuration: 5, 
    timelineElements: [], // The array of animated assets, each containing keyframes
    assetCatalog: [], // Loaded dynamically via /api/assets
    backgroundPath: '/assets/backgrounds/1.jpg',
    gsapTimeline: null, 
    isDragging: false 
};

// --- DOM Elements Cache (Initialized later) ---
const DOMElements = {};

// --- API Functions ---
const API = {
    BASE_URL: '/api/projects',
    ASSET_URL: '/api/assets',

    async fetchAssets() {
        try {
            const response = await fetch(this.ASSET_URL);
            if (!response.ok) throw new Error('Failed to fetch assets.');
            state.assetCatalog = await response.json();
        } catch (e) {
            console.error("Failed to load assets from API:", e);
            // Fallback for local testing if API fails
            state.assetCatalog = [
                { name: "Bihu Woman (P)", type: "character", path: "https://placehold.co/100x100/B492E6/ffffff?text=W" },
                { name: "Gamosa Man (P)", type: "character", path: "https://placehold.co/100x100/88A0BC/ffffff?text=M" }
            ];
        }
    },

    async saveProject() {
        try {
            const projectData = {
                projectName: state.projectName,
                duration: state.totalDuration,
                scene: { backgroundPath: state.backgroundPath },
                timelineElements: state.timelineElements,
                // userId is currently hardcoded in mongoose model for local dev, 
                // but should be set here using localStorage.getItem('userId') in a real scenario.
            };

            const method = state.projectId ? 'PUT' : 'POST';
            const url = state.projectId ? `${this.BASE_URL}/${state.projectId}` : this.BASE_URL;

            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(projectData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to save project.');
            }
            
            const result = await response.json();
            state.projectId = result._id; 
            showMessage('Success', `Project saved successfully! ID: ${state.projectId.slice(-6)}`);

        } catch (error) {
            console.error('API Save Error:', error);
            showMessage('Error', `Failed to save project: ${error.message}`);
        }
    },

    async loadProject(id) {
        try {
            const response = await fetch(`${this.BASE_URL}/${id}`);
            if (!response.ok) throw new Error('Project not found or failed to load.');
            const project = await response.json();
            loadProjectToEditor(project);
        } catch (error) {
            console.error('API Load Error:', error);
            showMessage('Error', 'Could not load project: ' + error.message);
        }
    },

    async fetchAllProjects() {
        try {
            const response = await fetch(this.BASE_URL);
            if (!response.ok) throw new Error('Failed to fetch project list.');
            return await response.json();
        } catch (error) {
            console.error('API Load All Error:', error);
            showMessage('Error', 'Could not fetch project list.');
            return [];
        }
    }
};

// --- Core Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
    // Cache ALL DOM Elements
    DOMElements.stage = document.getElementById('animation-stage');
    DOMElements.timeDisplay = document.getElementById('current-time');
    DOMElements.timelineTrack = document.getElementById('timeline-track');
    DOMElements.transformControls = document.getElementById('transform-controls');
    DOMElements.characterList = document.getElementById('character-list');
    DOMElements.modalContainer = document.getElementById('modal-container');
    DOMElements.modalTitle = document.getElementById('modal-title');
    DOMElements.modalBody = document.getElementById('modal-body');

    // Setup GSAP timeline
    state.gsapTimeline = gsap.timeline({ 
        paused: true, 
        onUpdate: updatePlayhead, 
        onComplete: () => state.gsapTimeline.pause(0)
    });
    
    await API.fetchAssets(); // Load dynamic assets
    renderAssetPanel();
    setupEventListeners();
    
    // Apply initial scene settings
    DOMElements.stage.style.backgroundImage = `url(${state.backgroundPath})`;
    DOMElements.stage.style.backgroundSize = 'cover';
    DOMElements.stage.style.backgroundPosition = 'center';
    
    updateUI();
});

// --- UI & State Management ---

function loadProjectToEditor(project) {
    state.projectId = project._id;
    state.projectName = project.projectName;
    state.totalDuration = project.duration;
    state.backgroundPath = project.scene.backgroundPath;
    state.timelineElements = project.timelineElements || [];

    DOMElements.stage.innerHTML = '<p class="stage-guide">Drag characters from the left panel onto the stage.</p>';
    DOMElements.stage.style.backgroundImage = `url(${state.backgroundPath})`;
    state.gsapTimeline.clear();
    
    state.timelineElements.forEach(assetData => {
        createAssetDOM(assetData);
        buildGSAPAnimation(assetData);
    });

    updateUI();
    selectAsset(null);
    state.gsapTimeline.time(0).pause();
    
    DOMElements.modalContainer.style.display = 'none';
    showMessage('Project Loaded', `"${state.projectName}" loaded.`);
}

function renderAssetPanel() {
    if (!DOMElements.characterList) return;
    DOMElements.characterList.innerHTML = '';

    state.assetCatalog.forEach(asset => {
        const item = document.createElement('div');
        item.className = 'asset-item';
        item.dataset.assetPath = asset.path;
        item.dataset.assetName = asset.name;
        item.dataset.assetType = asset.type;
        
        item.innerHTML = `
            <img src="${asset.path}" alt="${asset.name}" style="width:50px;height:50px" 
                 onerror="this.src='https://placehold.co/50x50/333/fff?text=${asset.name.slice(0,2)}'">
            <span>${asset.name}</span>
        `;
        item.addEventListener('click', () => addAssetToStage(asset));
        DOMElements.characterList.appendChild(item);
    });
}

function updateUI() {
    document.title = state.projectName;
    if (document.getElementById('current-time')) document.getElementById('current-time').textContent = state.currentTime.toFixed(1);
    if (document.getElementById('total-duration')) document.getElementById('total-duration').textContent = state.totalDuration.toFixed(1);
}

function showMessage(title, bodyContent) {
    DOMElements.modalTitle.textContent = title;
    DOMElements.modalBody.innerHTML = bodyContent;
    DOMElements.modalContainer.style.display = 'block';
}

function newProject() {
    state.projectId = null;
    state.projectName = 'New Animation Project';
    state.currentTime = 0;
    state.timelineElements = [];
    state.selectedAsset = null;
    state.gsapTimeline.clear();
    DOMElements.stage.innerHTML = '<p class="stage-guide">Drag characters from the left panel onto the stage.</p>';
    DOMElements.transformControls.style.display = 'none';
    updateUI();
}


// --- Asset Manipulation ---

function addAssetToStage(asset) {
    const newAssetId = `asset-${Date.now()}`;
    const initialKeyframe = { time: 0, x: 100, y: 100, rotation: 0, scale: 1, limbPositions: {} };

    const newAssetData = {
        assetId: newAssetId,
        assetType: asset.type,
        assetName: asset.name,
        assetPath: asset.path,
        keyframes: [initialKeyframe]
    };
    
    state.timelineElements.push(newAssetData);
    
    const assetEl = document.createElement('div');
    assetEl.id = newAssetId;
    assetEl.className = 'stage-asset';
    assetEl.dataset.id = newAssetId;
    assetEl.innerHTML = `<img src="${asset.path}" style="width:100%;height:100%" onerror="this.src='https://placehold.co/100x100/333/fff?text=ERR'">`;
    
    DOMElements.stage.appendChild(assetEl);
    gsap.set(assetEl, { x: 100, y: 100 });
    
    makeDraggable(assetEl);
    selectAsset(newAssetId);
    
    const guide = DOMElements.stage.querySelector('.stage-guide');
    if (guide) guide.remove();
}

function createAssetDOM(assetData) {
    const assetEl = document.createElement('div');
    assetEl.id = assetData.assetId;
    assetEl.className = 'stage-asset';
    assetEl.dataset.id = assetData.assetId;
    assetEl.innerHTML = `<img src="${assetData.assetPath}" style="width:100%;height:100%">`;
    
    DOMElements.stage.appendChild(assetEl);

    const firstKeyframe = assetData.keyframes.find(k => k.time === 0) || assetData.keyframes[0];
    gsap.set(assetEl, { 
        x: firstKeyframe.x, 
        y: firstKeyframe.y, 
        rotation: firstKeyframe.rotation 
    });

    assetEl.addEventListener('mousedown', startDrag);
    assetEl.addEventListener('click', (e) => { e.stopPropagation(); selectAsset(assetData.assetId); });
}

function selectAsset(assetId) {
    document.querySelectorAll('.stage-asset').forEach(el => el.style.outline = 'none');
    state.selectedAsset = state.timelineElements.find(a => a.assetId === assetId);
    
    if (state.selectedAsset) {
        document.getElementById(assetId).style.outline = '2px solid var(--primary-color)';
        DOMElements.transformControls.style.display = 'block';
        updatePropertyControls();
    } else {
        DOMElements.transformControls.style.display = 'none';
    }
}

function updatePropertyControls() {
    if (!state.selectedAsset) return;
    const assetEl = document.getElementById(state.selectedAsset.assetId);
    document.getElementById('prop-x').value = gsap.getProperty(assetEl, "x");
    document.getElementById('prop-rotation').value = gsap.getProperty(assetEl, "rotation");
    // Note: Assuming Y position update is handled implicitly by drag
}


// --- Animation & Keyframe Management ---

function buildGSAPAnimation(assetData) {
    const assetEl = document.getElementById(assetData.assetId);
    const sortedKeyframes = assetData.keyframes.sort((a, b) => a.time - b.time);
    
    state.gsapTimeline.getChildren(true).filter(tween => tween.targets().includes(assetEl)).forEach(tween => tween.kill());

    const firstKey = sortedKeyframes[0];
    gsap.set(assetEl, { x: firstKey.x, y: firstKey.y, rotation: firstKey.rotation });

    for (let i = 0; i < sortedKeyframes.length - 1; i++) {
        const start = sortedKeyframes[i];
        const end = sortedKeyframes[i + 1];
        const duration = end.time - start.time;
        
        state.gsapTimeline.to(assetEl, {
            x: end.x,
            y: end.y,
            rotation: end.rotation,
            duration: duration,
            ease: "linear"
        }, start.time); 
    }
}

function addKeyframe() {
    if (!state.selectedAsset) return showMessage('Action Required', 'Please select an asset first.');
    
    const assetEl = document.getElementById(state.selectedAsset.assetId);
    const newKeyframe = {
        time: state.currentTime,
        x: gsap.getProperty(assetEl, "x"),
        y: gsap.getProperty(assetEl, "y"),
        rotation: gsap.getProperty(assetEl, "rotation"),
        scale: 1, 
        limbPositions: {}
    };

    const existingIndex = state.selectedAsset.keyframes.findIndex(k => Math.abs(k.time - newKeyframe.time) < 0.01);
    
    if (existingIndex !== -1) {
        state.selectedAsset.keyframes[existingIndex] = newKeyframe;
    } else {
        state.selectedAsset.keyframes.push(newKeyframe);
    }
    
    buildGSAPAnimation(state.selectedAsset);
    showMessage('Keyframe Added', `Position captured at ${newKeyframe.time.toFixed(2)}s.`);
}

function updatePlayhead() {
    const time = state.gsapTimeline.time();
    state.currentTime = time;
    if (document.getElementById('current-time')) document.getElementById('current-time').textContent = time.toFixed(1);
    
    const percentage = (time / state.totalDuration) * 100;
    if (document.getElementById('playhead')) document.getElementById('playhead').style.left = `${percentage}%`;

    if(state.selectedAsset) updatePropertyControls();
}


// --- Event Listeners and Dragging ---

function setupEventListeners() {
    document.getElementById('new-project').addEventListener('click', newProject);
    document.getElementById('save-project').addEventListener('click', API.saveProject);
    document.getElementById('load-projects').addEventListener('click', handleLoadProjects);
    
    document.getElementById('play-btn').addEventListener('click', () => state.gsapTimeline.restart());
    document.getElementById('stop-btn').addEventListener('click', () => state.gsapTimeline.pause(0));
    document.getElementById('add-keyframe').addEventListener('click', addKeyframe);
    
    document.querySelectorAll('.select-bg').forEach(bgEl => {
        bgEl.addEventListener('click', () => {
            DOMElements.stage.style.backgroundImage = `url(${bgEl.dataset.bgPath})`;
            state.backgroundPath = bgEl.dataset.bgPath;
        });
    });

    document.getElementById('prop-x').addEventListener('input', (e) => {
        if (state.selectedAsset) gsap.set(`#${state.selectedAsset.assetId}`, { x: e.target.value });
    });
    document.getElementById('prop-rotation').addEventListener('input', (e) => {
        if (state.selectedAsset) gsap.set(`#${state.selectedAsset.assetId}`, { rotation: e.target.value });
    });
}

function handleLoadProjects() {
    API.fetchAllProjects().then(projects => {
        if (projects.length === 0) return showMessage('Load Project', 'No saved projects found.');
        
        let listHTML = '<h2>Select Project</h2>';
        projects.forEach(p => {
            listHTML += `<p class="project-list-item" onclick="API.loadProject('${p._id}')">${p.projectName}</p>`;
        });
        showMessage('Load Project', listHTML);
    });
}

// --- Dragging Implementation ---
let activeAssetEl = null;
let offsetX, offsetY;

function startDrag(e) {
    if (e.target.closest('.stage-asset')) {
        state.isDragging = true;
        activeAssetEl = e.target.closest('.stage-asset');
        selectAsset(activeAssetEl.id);
        
        const rect = activeAssetEl.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;
        
        activeAssetEl.style.cursor = 'grabbing';
    }
}

document.addEventListener('mousemove', (e) => {
    if (!state.isDragging || !activeAssetEl) return;
    
    const stageRect = DOMElements.stage.getBoundingClientRect();
    let newX = e.clientX - stageRect.left - offsetX;
    let newY = e.clientY - stageRect.top - offsetY;

    gsap.set(activeAssetEl, { x: newX, y: newY });
    updatePropertyControls();
});

document.addEventListener('mouseup', () => {
    if (state.isDragging && activeAssetEl) {
        activeAssetEl.style.cursor = 'move';
    }
    state.isDragging = false;
    activeAssetEl = null;
});