import { state, deleteVideo } from './db.js';
import { sanitizeUrl, checkYoutube, showToast } from './utils.js';
import { openPlayerModal } from './player.js';

// DOM Elements
const heroBanner = document.getElementById('hero-banner');
const heroBg = document.getElementById('hero-bg');
const heroTitle = document.getElementById('hero-title');
const heroDesc = document.getElementById('hero-desc');
const heroPlayBtn = document.getElementById('hero-play-btn');
const heroEditBtn = document.getElementById('hero-edit-btn');

const categoriesContent = document.getElementById('categories-content');
const emptyState = document.getElementById('empty-state');

const historyContainer = document.getElementById('history-container');
const historyContent = document.getElementById('history-content');

const formCategory = document.getElementById('form-category');
const formModal = document.getElementById('form-modal');
const formModalTitle = document.getElementById('form-modal-title');
const videoForm = document.getElementById('video-form');
const newCategoryGroup = document.getElementById('new-category-group');
const formNewCategory = document.getElementById('form-new-category');

const videoIdInput = document.getElementById('video-id');
const formTitle = document.getElementById('form-title');
const formVideoUrl = document.getElementById('form-video-url');
const formThumbnailUrl = document.getElementById('form-thumbnail-url');
const formDesc = document.getElementById('form-desc');
const formRating = document.getElementById('form-rating');

const sourcesSidebar = document.getElementById('sources-sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');

export function renderApp(searchQuery = '', currentSort = 'recent') {
    const filteredVideos = filterVideos(searchQuery);

    // Rendu de l'historique
    renderHistory();

    if (filteredVideos.length === 0) {
        if (heroBanner) heroBanner.style.display = 'none';
        if (categoriesContent) {
            categoriesContent.innerHTML = '';
            if (state.videos.length === 0) {
                if (emptyState) emptyState.style.display = 'block';
            } else {
                if (emptyState) emptyState.style.display = 'none';
                categoriesContent.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">🔍</div>
                        <p class="empty-text">Aucune vidéo ne correspond à votre recherche.</p>
                    </div>
                `;
            }
        }
        return;
    }

    if (emptyState) emptyState.style.display = 'none';

    // Trier les vidéos selon currentSort
    const sortedVideos = [...filteredVideos];
    if (currentSort === 'alpha') {
        sortedVideos.sort((a, b) => a.title.localeCompare(b.title));
    } else if (currentSort === 'rating') {
        sortedVideos.sort((a, b) => b.rating - a.rating);
    } else {
        // 'recent'
        sortedVideos.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
    }

    // Rendu de la bannière Hero (première vidéo trouvée ou première vidéo des favoris)
    const featured = sortedVideos.find(v => v.category === 'Mes Favoris') || sortedVideos[0];
    setupHero(featured);

    // Rendu des lignes par catégorie
    renderCategories(sortedVideos);
}

export function filterVideos(query) {
    if (!query) return state.videos;
    const lowerQuery = query.toLowerCase();
    return state.videos.filter(v => 
        v.title.toLowerCase().includes(lowerQuery) || 
        (v.description && v.description.toLowerCase().includes(lowerQuery)) ||
        v.category.toLowerCase().includes(lowerQuery)
    );
}

export function setupHero(video) {
    if (!heroBanner) return;
    if (!video) {
        heroBanner.style.display = 'none';
        return;
    }
    
    heroBanner.style.display = 'block';
    const cleanThumbUrl = sanitizeUrl(video.thumbnailUrl);
    if (heroBg) heroBg.style.backgroundImage = cleanThumbUrl ? `url('${cleanThumbUrl}')` : 'none';
    if (heroTitle) heroTitle.textContent = video.title;
    if (heroDesc) heroDesc.textContent = video.description || "Aucune description fournie pour cette vidéo.";
    
    // Actions Hero
    if (heroPlayBtn) heroPlayBtn.onclick = () => openPlayerModal(video, addToHistory);
    if (heroEditBtn) heroEditBtn.onclick = () => openFormModal(video);
}

export function renderHistory() {
    if (!historyContainer || !historyContent) return;

    if (!state.watchHistory || state.watchHistory.length === 0) {
        historyContainer.style.display = 'none';
        return;
    }

    historyContent.innerHTML = '';
    // Filtrer l'historique pour s'assurer que les vidéos existent toujours
    const validHistory = state.watchHistory.map(id => state.videos.find(v => v.id === id)).filter(v => !!v);

    if (validHistory.length === 0) {
        historyContainer.style.display = 'none';
        return;
    }

    historyContainer.style.display = 'block';
    validHistory.forEach(video => {
        const card = createVideoCard(video);
        historyContent.appendChild(card);
    });
}

export function addToHistory(videoId) {
    state.watchHistory = state.watchHistory.filter(id => id !== videoId);
    state.watchHistory.unshift(videoId);
    state.watchHistory = state.watchHistory.slice(0, 3);
    localStorage.setItem('myflix_history', JSON.stringify(state.watchHistory));
}

export function renderCategories(videoList) {
    if (!categoriesContent) return;
    categoriesContent.innerHTML = '';

    const activeCategories = [...new Set(videoList.map(v => v.category))];
    
    activeCategories.sort((a, b) => {
        if (a === 'Mes Favoris') return -1;
        if (b === 'Mes Favoris') return 1;
        return a.localeCompare(b);
    });

    activeCategories.forEach(cat => {
        const catVideos = videoList.filter(v => v.category === cat);
        if (catVideos.length === 0) return;

        const section = document.createElement('div');
        section.className = 'category-section';

        const title = document.createElement('h2');
        title.className = 'category-title';
        title.textContent = cat;
        section.appendChild(title);

        const grid = document.createElement('div');
        grid.className = 'video-grid';

        catVideos.forEach(video => {
            const card = createVideoCard(video);
            grid.appendChild(card);
        });

        section.appendChild(grid);
        categoriesContent.appendChild(section);
    });
}

export function createVideoCard(video) {
    const card = document.createElement('div');
    card.className = 'video-card';
    
    const ratingStr = "🍓".repeat(video.rating || 5);

    card.innerHTML = `
        <div class="card-thumbnail-wrapper">
            <div class="card-rating-badge" title="Fraise-score: ${video.rating}/5">${ratingStr}</div>
            <img class="card-thumbnail" src="${sanitizeUrl(video.thumbnailUrl)}" alt="Miniature" loading="lazy">
            <div class="play-hover-overlay">
                <div class="play-icon-circle">▶</div>
            </div>
        </div>
        <div class="card-content">
            <h3 class="card-title"></h3>
            <p class="card-desc"></p>
            <div class="card-footer">
                <span class="card-category"></span>
                <div class="card-actions">
                    <button class="card-btn edit-btn" title="Modifier">✏️</button>
                    <button class="card-btn delete-btn" title="Supprimer">🗑️</button>
                </div>
            </div>
        </div>
    `;

    card.querySelector('.card-title').textContent = video.title;
    card.querySelector('.card-desc').textContent = video.description || '';
    card.querySelector('.card-category').textContent = video.category;

    card.addEventListener('click', (e) => {
        if (e.target.closest('.card-btn')) return;
        openPlayerModal(video, addToHistory);
    });

    card.querySelector('.edit-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openFormModal(video);
    });

    card.querySelector('.delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const searchBar = document.getElementById('search-bar');
        const query = searchBar ? searchBar.value.trim() : '';
        deleteVideo(video.id, () => renderApp(query));
    });

    return card;
}

export function populateCategoryDropdown() {
    if (!formCategory) return;
    formCategory.innerHTML = `
        <option value="">-- Sélectionner une catégorie --</option>
        <option value="Dessins Animés">🌸 Dessins Animés</option>
        <option value="Films & Court-métrages">🎬 Films & Court-métrages</option>
        <option value="Tutoriels & Démo">📚 Tutoriels & Démo</option>
        <option value="Mes Favoris">❤️ Mes Favoris</option>
    `;
    
    state.userCategories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = `🌸 ${cat}`;
        formCategory.appendChild(opt);
    });

    const addOpt = document.createElement('option');
    addOpt.value = '__NEW__';
    addOpt.textContent = '➕ Créer une nouvelle catégorie...';
    formCategory.appendChild(addOpt);
}

export function openFormModal(video = null) {
    if (!formModal || !videoForm || !newCategoryGroup || !formNewCategory || !formModalTitle) return;
    
    populateCategoryDropdown();
    videoForm.reset();
    newCategoryGroup.style.display = 'none';
    formNewCategory.removeAttribute('required');
    formNewCategory.value = '';
    
    if (video) {
        formModalTitle.textContent = "🌸 Modifier la vidéo";
        if (videoIdInput) videoIdInput.value = video.id;
        if (formTitle) formTitle.value = video.title;
        if (formCategory) formCategory.value = video.category;
        if (formVideoUrl) formVideoUrl.value = video.videoUrl;
        if (formThumbnailUrl) formThumbnailUrl.value = video.thumbnailUrl;
        if (formDesc) formDesc.value = video.description || '';
        if (formRating) formRating.value = video.rating || 5;
    } else {
        formModalTitle.textContent = "🌸 Ajouter une vidéo";
        if (videoIdInput) videoIdInput.value = '';
        if (formRating) formRating.value = 5;
    }

    formModal.classList.add('active');
}

export function closeFormModal() {
    if (formModal) formModal.classList.remove('active');
}

export function closeSourcesSidebar() {
    if (sourcesSidebar) sourcesSidebar.classList.remove('active');
    if (sidebarOverlay) sidebarOverlay.classList.remove('active');
}

export function processInputUrl(urlString) {
    let cleanUrl = urlString.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        showToast("Le lien doit être une adresse Web valide.", "⚠️");
        return;
    }

    closeSourcesSidebar();
    openFormModal();

    if (formVideoUrl) formVideoUrl.value = cleanUrl;

    let guessedTitle = "";
    try {
        const urlObj = new URL(cleanUrl);
        let pathName = urlObj.pathname;
        
        if (pathName.endsWith('/')) {
            pathName = pathName.slice(0, -1);
        }
        
        const segments = pathName.split('/');
        let lastSegment = segments[segments.length - 1];
        
        if (checkYoutube(cleanUrl)) {
            const videoId = urlObj.searchParams.get('v');
            if (videoId) {
                guessedTitle = "Vidéo YouTube";
                if (formThumbnailUrl) formThumbnailUrl.value = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            }
        } else if (lastSegment) {
            guessedTitle = lastSegment
                .replace(/-/g, ' ')
                .replace(/_/g, ' ')
                .replace(/\.[a-zA-Z0-9]+$/, '');
                
            guessedTitle = guessedTitle
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
        }
    } catch (_) {
        // En cas d'erreur, laisser vide
    }

    if (formTitle) formTitle.value = guessedTitle || "Nouveau film";

    const lowerUrl = cleanUrl.toLowerCase();
    if (formCategory) {
        if (lowerUrl.includes('anime') || lowerUrl.includes('voir-anime')) {
            formCategory.value = "Dessins Animés";
        } else if (lowerUrl.includes('film') || lowerUrl.includes('movie') || lowerUrl.includes('fs16.lol/films')) {
            formCategory.value = "Films & Court-métrages";
        } else if (lowerUrl.includes('tuto') || lowerUrl.includes('course') || lowerUrl.includes('tutoriel')) {
            formCategory.value = "Tutoriels & Démo";
        } else {
            formCategory.value = "Mes Favoris";
        }
    }

    if (!checkYoutube(cleanUrl) && formThumbnailUrl) {
        formThumbnailUrl.value = "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500";
    }

    showToast("Formulaire prérempli depuis le lien !", "✨");
}
