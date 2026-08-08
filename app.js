/* Logiciel client-side MyFlix - Thème Rose Bonbon */

// Configuration des vidéos par défaut
const DEFAULT_VIDEOS = [
    {
        id: "demo-1",
        title: "Big Buck Bunny",
        description: "Un grand lapin drôle et amical dont la journée est gâchée par de vilaines créatures de la forêt. Il décide de prendre les choses en main et d'élaborer un plan hilarant pour se venger !",
        category: "Films & Court-métrages",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        thumbnailUrl: "https://upload.wikimedia.org/wikipedia/commons/c/c5/Big_Buck_Bunny_Screen_Shot.jpg",
        rating: 5,
        addedAt: new Date().toISOString()
    },
    {
        id: "demo-2",
        title: "Sintel Trailer",
        description: "Le magnifique dessin animé de la fondation Blender racontant l'amitié touchante entre une jeune fille solitaire, Sintel, et un bébé dragon qu'elle nomme Scales.",
        category: "Dessins Animés",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
        thumbnailUrl: "https://upload.wikimedia.org/wikipedia/commons/e/ed/Sintel_poster.jpg",
        rating: 4,
        addedAt: new Date().toISOString()
    },
    {
        id: "demo-3",
        title: "Tears of Steel",
        description: "Un court-métrage de science-fiction situé dans un futur alternatif à Amsterdam, combinant acteurs réels et effets spéciaux 3D fantastiques.",
        category: "Tutoriels & Démo",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
        thumbnailUrl: "https://upload.wikimedia.org/wikipedia/commons/6/6f/Tears_of_Steel_poster.jpg",
        rating: 5,
        addedAt: new Date().toISOString()
    }
];

// Variables d'état global
let supabase = null;
let videos = [];
let currentSort = 'recent'; // 'recent', 'alpha', 'rating'
let userCategories = [];
let watchHistory = [];


// DOM Elements
const searchBar = document.getElementById('search-bar');
const addVideoBtn = document.getElementById('add-video-btn');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFileInput = document.getElementById('import-file-input');

const heroBanner = document.getElementById('hero-banner');
const heroBg = document.getElementById('hero-bg');
const heroTitle = document.getElementById('hero-title');
const heroDesc = document.getElementById('hero-desc');
const heroPlayBtn = document.getElementById('hero-play-btn');
const heroEditBtn = document.getElementById('hero-edit-btn');

const categoriesContent = document.getElementById('categories-content');
const emptyState = document.getElementById('empty-state');
const emptyAddBtn = document.getElementById('empty-add-btn');

const playerModal = document.getElementById('player-modal');
const playerModalClose = document.getElementById('player-modal-close');
const videoWrapper = document.getElementById('video-wrapper');
const playerTitle = document.getElementById('player-title');
const playerDesc = document.getElementById('player-desc');

const formModal = document.getElementById('form-modal');
const formModalClose = document.getElementById('form-modal-close');
const formModalTitle = document.getElementById('form-modal-title');
const videoForm = document.getElementById('video-form');
const formCancelBtn = document.getElementById('form-cancel-btn');

// Form fields
const videoIdInput = document.getElementById('video-id');
const formTitle = document.getElementById('form-title');
const formCategory = document.getElementById('form-category');
const formVideoUrl = document.getElementById('form-video-url');
const formThumbnailUrl = document.getElementById('form-thumbnail-url');
const formDesc = document.getElementById('form-desc');

// Toast Toast Notification
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');

// Sources Sidebar & Drop Zone Elements
const sourcesToggleBtn = document.getElementById('sources-toggle-btn');
const sourcesSidebar = document.getElementById('sources-sidebar');
const sourcesSidebarClose = document.getElementById('sources-sidebar-close');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const magicDropZone = document.getElementById('magic-drop-zone');
const quickPasteInput = document.getElementById('quick-paste-input');

// Nouvelles variables DOM améliorations UX
const sortRecentBtn = document.getElementById('sort-recent');
const sortAlphaBtn = document.getElementById('sort-alpha');
const sortRatingBtn = document.getElementById('sort-rating');
const historyContainer = document.getElementById('history-container');
const historyContent = document.getElementById('history-content');
const formRating = document.getElementById('form-rating');
const newCategoryGroup = document.getElementById('new-category-group');
const formNewCategory = document.getElementById('form-new-category');
const clearHistoryBtn = document.getElementById('clear-history-btn');


// -- INITIALISATION --
window.addEventListener('DOMContentLoaded', async () => {
    setupEventListeners();
    await initDatabase();
    renderApp();
});


// Charger la BDD (Supabase si configuré, sinon repli localStorage)
async function initDatabase() {
    // Résoudre l'URL et la clé depuis l'objet window (rempli via variables système ou config.js)
    const targetUrl = (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : '') || window.SUPABASE_URL;
    const targetKey = (typeof SUPABASE_ANON_KEY !== 'undefined' ? SUPABASE_ANON_KEY : '') || window.SUPABASE_ANON_KEY;

    const isSupabaseConfigured = !!(targetUrl && targetKey);

    if (isSupabaseConfigured && typeof window.supabase !== 'undefined') {
        try {
            supabase = window.supabase.createClient(targetUrl, targetKey);
            console.log("Supabase configuré avec succès.");
        } catch (e) {
            console.error("Erreur d'initialisation du client Supabase :", e);
        }
    }

    if (supabase) {
        await fetchFromSupabase();
    } else {
        console.warn("Mode dégradé : Supabase non configuré. Utilisation du stockage local.");
        fetchFromLocalStorage();
    }

    // Charger l'historique de lecture (toujours en local car spécifique au navigateur)
    const localHistory = localStorage.getItem('myflix_history');
    if (localHistory) {
        try {
            watchHistory = JSON.parse(localHistory);
        } catch (e) {
            watchHistory = [];
        }
    }
}

// Lecture depuis Supabase
async function fetchFromSupabase() {
    try {
        // 1. Lire les catégories
        const { data: dbCategories, error: catError } = await supabase
            .from('categories')
            .select('*');

        if (catError) throw catError;

        // 2. Lire les vidéos
        const { data: dbVideos, error: vidError } = await supabase
            .from('videos')
            .select('*, categories(name)');

        if (vidError) throw vidError;

        // Formater les données
        userCategories = dbCategories.map(c => c.name);
        videos = dbVideos.map(v => ({
            id: v.id,
            title: v.title,
            description: v.description,
            videoUrl: v.video_url,
            thumbnailUrl: v.thumbnail_url,
            rating: v.rating,
            addedAt: v.added_at,
            category: v.categories ? v.categories.name : "Mes Favoris"
        }));

        // S'il n'y a aucune donnée en base, insérer le jeu de démo
        if (videos.length === 0 && dbCategories.length === 0) {
            await insertDemoDataToSupabase();
        }
    } catch (err) {
        console.error("Erreur lors de la récupération Supabase, repli local :", err);
        fetchFromLocalStorage();
    }
}

// Insertion des données de démo dans Supabase
async function insertDemoDataToSupabase() {
    try {
        showToast("Initialisation des données de démonstration...", "🌸");
        
        // 1. Déterminer les catégories de démo
        const demoCats = [...new Set(DEFAULT_VIDEOS.map(v => v.category))];
        const catsToInsert = demoCats.map(name => ({ name }));

        const { data: insertedCats, error: catErr } = await supabase
            .from('categories')
            .insert(catsToInsert)
            .select();

        if (catErr) throw catErr;

        // 2. Associer les vidéos aux IDs de catégories créés
        const vidsToInsert = DEFAULT_VIDEOS.map(video => {
            const catRow = insertedCats.find(c => c.name === video.category);
            return {
                title: video.title,
                description: video.description,
                video_url: video.videoUrl,
                thumbnail_url: video.thumbnailUrl,
                rating: video.rating,
                added_at: video.addedAt,
                category_id: catRow ? catRow.id : null
            };
        });

        const { error: vidErr } = await supabase
            .from('videos')
            .insert(vidsToInsert);

        if (vidErr) throw vidErr;

        // Recharger proprement
        await fetchFromSupabase();
    } catch (e) {
        console.error("Impossible d'insérer les données de démo dans Supabase :", e);
    }
}

// Lecture classique depuis le local storage
function fetchFromLocalStorage() {
    const localData = localStorage.getItem('myflix_videos');
    if (localData) {
        try {
            videos = JSON.parse(localData);
            videos.forEach(v => {
                if (typeof v.rating === 'undefined') v.rating = 5;
            });
        } catch (e) {
            videos = [...DEFAULT_VIDEOS];
            saveToStorage();
        }
    } else {
        videos = [...DEFAULT_VIDEOS];
        saveToStorage();
    }

    const localCats = localStorage.getItem('myflix_categories');
    if (localCats) {
        try {
            userCategories = JSON.parse(localCats);
        } catch (e) {
            userCategories = [];
        }
    }
}

function saveToStorage() {
    // Si supabase n'est pas utilisé, on sauvegarde localement
    if (!supabase) {
        localStorage.setItem('myflix_videos', JSON.stringify(videos));
        localStorage.setItem('myflix_categories', JSON.stringify(userCategories));
    }
}


// -- LISTENERS D'ÉVÉNEMENTS --
function setupEventListeners() {
    // Boutons d'ajout de vidéo
    addVideoBtn.addEventListener('click', () => openFormModal());
    emptyAddBtn.addEventListener('click', () => openFormModal());
    
    // Fermeture modale formulaire
    formModalClose.addEventListener('click', closeFormModal);
    formCancelBtn.addEventListener('click', closeFormModal);
    
    // Soumission formulaire
    videoForm.addEventListener('submit', handleFormSubmit);

    // Dynamic Category selection trigger
    formCategory.addEventListener('change', () => {
        if (formCategory.value === '__NEW__') {
            newCategoryGroup.style.display = 'block';
            formNewCategory.setAttribute('required', '');
        } else {
            newCategoryGroup.style.display = 'none';
            formNewCategory.removeAttribute('required');
            formNewCategory.value = '';
        }
    });

    // Boutons de tri
    [sortRecentBtn, sortAlphaBtn, sortRatingBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentSort = btn.dataset.sort;
                renderApp(searchBar.value.trim());
            });
        }
    });

    // Fermeture modale lecteur
    playerModalClose.addEventListener('click', closePlayerModal);
    playerModal.addEventListener('click', (e) => {
        if (e.target === playerModal) closePlayerModal();
    });

    // Recherche en temps réel
    searchBar.addEventListener('input', () => {
        renderApp(searchBar.value.trim());
    });

    // Export/Import JSON
    exportBtn.addEventListener('click', exportDatabase);
    importBtn.addEventListener('click', () => importFileInput.click());
    importFileInput.addEventListener('change', importDatabase);

    // Contrôles Panneau Sources
    sourcesToggleBtn.addEventListener('click', openSourcesSidebar);
    sourcesSidebarClose.addEventListener('click', closeSourcesSidebar);
    sidebarOverlay.addEventListener('click', closeSourcesSidebar);

    // Événements Drag & Drop (Dépôt Magique)
    magicDropZone.addEventListener('dragover', handleDragOver);
    magicDropZone.addEventListener('dragleave', handleDragLeave);
    magicDropZone.addEventListener('drop', handleDrop);

    // Événement Collage Rapide (déclenché sur collage ou touche Entrée)
    quickPasteInput.addEventListener('paste', () => {
        setTimeout(handleQuickPaste, 50);
    });
    quickPasteInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            handleQuickPaste();
        }
    });

    // Bouton de nettoyage de l'historique
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', () => {
            if (confirm("Voulez-vous vraiment vider votre historique de lecture ?")) {
                watchHistory = [];
                localStorage.removeItem('myflix_history');
                showToast("Historique de lecture vidé.", "🗑️");
                renderApp(searchBar.value.trim());
            }
        });
    }
}


// -- FONCTIONS D'AFFICHAGE & RENDU --
function renderApp(searchQuery = '') {
    const filteredVideos = filterVideos(searchQuery);

    // Rendu de l'historique
    renderHistory();

    if (filteredVideos.length === 0) {
        heroBanner.style.display = 'none';
        categoriesContent.innerHTML = '';
        if (videos.length === 0) {
            emptyState.style.display = 'block';
        } else {
            // S'il y a des vidéos mais que la recherche ne renvoie rien
            emptyState.style.display = 'none';
            categoriesContent.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔍</div>
                    <p class="empty-text">Aucune vidéo ne correspond à votre recherche.</p>
                </div>
            `;
        }
        return;
    }

    emptyState.style.display = 'none';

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

function filterVideos(query) {
    if (!query) return videos;
    const lowerQuery = query.toLowerCase();
    return videos.filter(v => 
        v.title.toLowerCase().includes(lowerQuery) || 
        (v.description && v.description.toLowerCase().includes(lowerQuery)) ||
        v.category.toLowerCase().includes(lowerQuery)
    );
}

function setupHero(video) {
    if (!video) {
        heroBanner.style.display = 'none';
        return;
    }
    
    heroBanner.style.display = 'block';
    // Utilise la miniature pour le background de la bannière
    const cleanThumbUrl = sanitizeUrl(video.thumbnailUrl);
    heroBg.style.backgroundImage = cleanThumbUrl ? `url('${cleanThumbUrl}')` : 'none';
    heroTitle.textContent = video.title;
    heroDesc.textContent = video.description || "Aucune description fournie pour cette vidéo.";
    
    // Actions Hero
    heroPlayBtn.onclick = () => openPlayerModal(video);
    heroEditBtn.onclick = () => openFormModal(video);
}

function renderHistory() {
    if (!watchHistory || watchHistory.length === 0) {
        historyContainer.style.display = 'none';
        return;
    }

    historyContent.innerHTML = '';
    // Filtrer l'historique pour s'assurer que les vidéos existent toujours dans notre base locale
    const validHistory = watchHistory.map(id => videos.find(v => v.id === id)).filter(v => !!v);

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

function addToHistory(videoId) {
    // Retirer si déjà présent pour le remettre en haut
    watchHistory = watchHistory.filter(id => id !== videoId);
    watchHistory.unshift(videoId);
    // Conserver uniquement les 3 derniers
    watchHistory = watchHistory.slice(0, 3);
    localStorage.setItem('myflix_history', JSON.stringify(watchHistory));
}

function renderCategories(videoList) {
    categoriesContent.innerHTML = '';

    // Déterminer la liste des catégories uniques présentes dans nos vidéos
    const activeCategories = [...new Set(videoList.map(v => v.category))];
    
    // Ranger dans l'ordre alphabétique mais forcer "Mes Favoris" en premier s'il y en a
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

function createVideoCard(video) {
    const card = document.createElement('div');
    card.className = 'video-card';
    
    // Déterminer la chaîne d'emojis fraises pour la note
    const ratingStr = "🍓".repeat(video.rating || 5);

    // Assemblage de la carte avec XSS Mitigation (textContent pour les données texte)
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

    // Injection sécurisée du contenu textuel pour éliminer les risques XSS
    card.querySelector('.card-title').textContent = video.title;
    card.querySelector('.card-desc').textContent = video.description || '';
    card.querySelector('.card-category').textContent = video.category;

    // Événements de la carte
    card.addEventListener('click', (e) => {
        // Évite le déclenchement du player si on clique sur les boutons d'édition ou suppression
        if (e.target.closest('.card-btn')) return;
        openPlayerModal(video);
    });

    card.querySelector('.edit-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openFormModal(video);
    });

    card.querySelector('.delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteVideo(video.id);
    });

    return card;
}

// -- LOGIQUE DU PLAYER VIDÉO MODAL --
function openPlayerModal(video) {
    playerTitle.textContent = video.title;
    
    // Ajouter à l'historique
    addToHistory(video.id);

    // Afficher la note dans le player info
    const ratingStr = "🍓".repeat(video.rating || 5);
    playerDesc.innerHTML = `
        <div class="player-rating" title="Fraise-score">${ratingStr}</div>
        <p style="margin-top: 0.5rem;">${video.description || ''}</p>
    `;
    
    // Nettoyer l'ancien contenu du lecteur
    videoWrapper.innerHTML = '';

    const url = video.videoUrl;
    const isYoutube = checkYoutube(url);

    if (isYoutube) {
        const embedUrl = getYoutubeEmbedUrl(url);
        const iframe = document.createElement('iframe');
        iframe.src = embedUrl;
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
        // Sandbox strict pour la sécurité
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        videoWrapper.appendChild(iframe);
    } else if (isDirectVideo(url)) {
        const videoEl = document.createElement('video');
        videoEl.src = sanitizeUrl(url);
        videoEl.controls = true;
        videoEl.autoplay = true;
        videoEl.style.width = '100%';
        videoEl.style.height = '100%';
        videoEl.style.backgroundColor = 'black';
        videoWrapper.appendChild(videoEl);
    } else {
        // Fallback Iframe pour les lecteurs de streaming externes (Vidoza, Voe, Uqload, Fembed, etc.)
        const iframe = document.createElement('iframe');
        iframe.src = sanitizeUrl(url);
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
        // Sandbox nécessaire pour permettre le bon fonctionnement des lecteurs tiers (scripts + stockage de session)
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
        videoWrapper.appendChild(iframe);
    }

    playerModal.classList.add('active');
}

function closePlayerModal() {
    playerModal.classList.remove('active');
    // Important : On détruit le lecteur pour couper le son et arrêter le chargement en arrière-plan
    videoWrapper.innerHTML = '';
    renderApp(searchBar.value.trim()); // Rafraîchir pour afficher l'historique mis à jour
}

function populateCategoryDropdown() {
    // Garder les options de base d'abord
    formCategory.innerHTML = `
        <option value="">-- Sélectionner une catégorie --</option>
        <option value="Dessins Animés">🌸 Dessins Animés</option>
        <option value="Films & Court-métrages">🎬 Films & Court-métrages</option>
        <option value="Tutoriels & Démo">📚 Tutoriels & Démo</option>
        <option value="Mes Favoris">❤️ Mes Favoris</option>
    `;
    
    // Injecter les catégories personnalisées de l'utilisateur
    userCategories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = `🌸 ${cat}`;
        formCategory.appendChild(opt);
    });

    // Toujours terminer par l'option d'ajout
    const addOpt = document.createElement('option');
    addOpt.value = '__NEW__';
    addOpt.textContent = '➕ Créer une nouvelle catégorie...';
    formCategory.appendChild(addOpt);
}

// -- LOGIQUE DE CRÉATION & MODIFICATION DE VIDÉO (FORMULAIRE) --
function openFormModal(video = null) {
    populateCategoryDropdown();
    videoForm.reset();
    newCategoryGroup.style.display = 'none';
    formNewCategory.removeAttribute('required');
    formNewCategory.value = '';
    
    if (video) {
        // Mode Édition
        formModalTitle.textContent = "🌸 Modifier la vidéo";
        videoIdInput.value = video.id;
        formTitle.value = video.title;
        formCategory.value = video.category;
        formVideoUrl.value = video.videoUrl;
        formThumbnailUrl.value = video.thumbnailUrl;
        formDesc.value = video.description || '';
        formRating.value = video.rating || 5;
    } else {
        // Mode Ajout
        formModalTitle.textContent = "🌸 Ajouter une vidéo";
        videoIdInput.value = '';
        formRating.value = 5;
    }

    formModal.classList.add('active');
}

function closeFormModal() {
    formModal.classList.remove('active');
}

async function handleFormSubmit(e) {
    e.preventDefault();

    // Validation basique des champs requis
    if (!formTitle.value.trim() || !formCategory.value || !formVideoUrl.value.trim() || !formThumbnailUrl.value.trim()) {
        showToast("Veuillez remplir tous les champs obligatoires (*)", "⚠️");
        return;
    }

    let finalCategory = formCategory.value;
    if (finalCategory === '__NEW__') {
        const newCatName = formNewCategory.value.trim();
        if (!newCatName) {
            showToast("Veuillez nommer votre nouvelle catégorie", "⚠️");
            return;
        }
        finalCategory = newCatName;
        // Enregistrer la nouvelle catégorie
        if (!userCategories.includes(newCatName)) {
            userCategories.push(newCatName);
            if (!supabase) {
                localStorage.setItem('myflix_categories', JSON.stringify(userCategories));
            }
        }
    }

    const id = videoIdInput.value;
    const ratingValue = parseInt(formRating.value, 10) || 5;

    const videoData = {
        title: formTitle.value.trim(),
        videoUrl: formVideoUrl.value.trim(),
        thumbnailUrl: formThumbnailUrl.value.trim(),
        description: formDesc.value.trim(),
        rating: ratingValue
    };

    if (supabase) {
        try {
            showToast("Synchronisation avec Supabase...", "🌸");

            // 1. S'assurer que la catégorie existe en base de données et obtenir son ID
            let categoryId = null;
            const { data: catData, error: catError } = await supabase
                .from('categories')
                .select('id')
                .eq('name', finalCategory)
                .maybeSingle();

            if (catError) throw catError;

            if (catData) {
                categoryId = catData.id;
            } else {
                // Créer la catégorie dans Supabase
                const { data: newCat, error: insertCatError } = await supabase
                    .from('categories')
                    .insert({ name: finalCategory })
                    .select('id')
                    .single();

                if (insertCatError) throw insertCatError;
                categoryId = newCat.id;
            }

            // 2. Insérer ou Mettre à jour la vidéo
            if (id) {
                // Modification dans Supabase
                const { error: vidError } = await supabase
                    .from('videos')
                    .update({
                        title: videoData.title,
                        description: videoData.description,
                        video_url: videoData.videoUrl,
                        thumbnail_url: videoData.thumbnailUrl,
                        rating: videoData.rating,
                        category_id: categoryId
                    })
                    .eq('id', id);

                if (vidError) throw vidError;
                showToast("Vidéo modifiée avec succès !", "✨");
            } else {
                // Ajout dans Supabase
                const { error: vidError } = await supabase
                    .from('videos')
                    .insert({
                        title: videoData.title,
                        description: videoData.description,
                        video_url: videoData.videoUrl,
                        thumbnail_url: videoData.thumbnailUrl,
                        rating: videoData.rating,
                        category_id: categoryId
                    });

                if (vidError) throw vidError;
                showToast("Nouvelle vidéo ajoutée au catalogue !", "🌸");
            }

            // Rafraîchir les données locales depuis Supabase
            await fetchFromSupabase();

        } catch (err) {
            console.error("Erreur de sauvegarde Supabase :", err);
            showToast("Erreur de synchronisation.", "⚠️");
            return;
        }
    } else {
        // Logique de repli sur LocalStorage
        const localVideoData = {
            id: id || 'v-' + Date.now().toString(),
            ...videoData,
            category: finalCategory,
            addedAt: id ? (videos.find(v => v.id === id)?.addedAt || new Date().toISOString()) : new Date().toISOString()
        };

        if (id) {
            const index = videos.findIndex(v => v.id === id);
            if (index !== -1) {
                videos[index] = localVideoData;
                showToast("Vidéo modifiée avec succès !", "✨");
            }
        } else {
            videos.unshift(localVideoData);
            showToast("Nouvelle vidéo ajoutée au catalogue !", "🌸");
        }
        saveToStorage();
    }

    closeFormModal();
    renderApp(searchBar.value.trim());
}

// Suppression d'une vidéo
async function deleteVideo(id) {
    const videoToDelete = videos.find(v => v.id === id);
    if (!videoToDelete) return;

    if (confirm(`Voulez-vous vraiment supprimer "${videoToDelete.title}" du catalogue MyFlix ?`)) {
        if (supabase) {
            try {
                showToast("Suppression dans Supabase...", "🗑️");
                const { error } = await supabase
                    .from('videos')
                    .delete()
                    .eq('id', id);

                if (error) throw error;

                // Rafraîchir les données locales depuis Supabase
                await fetchFromSupabase();
                showToast("Vidéo supprimée.", "🗑️");
            } catch (err) {
                console.error("Erreur de suppression Supabase :", err);
                showToast("Erreur lors de la suppression.", "⚠️");
                return;
            }
        } else {
            // LocalStorage fallback
            videos = videos.filter(v => v.id !== id);
            saveToStorage();
            showToast("Vidéo supprimée.", "🗑️");
        }

        // Nettoyer aussi de l'historique
        watchHistory = watchHistory.filter(histId => histId !== id);
        localStorage.setItem('myflix_history', JSON.stringify(watchHistory));
        renderApp(searchBar.value.trim());
    }
}


// -- SÉCURITÉ & CLEANING UTILS --
function sanitizeUrl(urlString) {
    try {
        const url = new URL(urlString);
        // Ne tolère que HTTP et HTTPS
        if (url.protocol === 'http:' || url.protocol === 'https:') {
            return url.href;
        }
    } catch (_) {
        // En cas d'erreur de parse ou protocole invalide, retourne une chaîne vide ou de repli
    }
    return '';
}

// Extraction de l'ID Youtube
function checkYoutube(url) {
    return url.includes('youtube.com') || url.includes('youtu.be');
}

function isDirectVideo(url) {
    const cleanUrl = url.split(/[?#]/)[0].toLowerCase();
    return cleanUrl.endsWith('.mp4') || 
           cleanUrl.endsWith('.webm') || 
           cleanUrl.endsWith('.ogg') || 
           cleanUrl.endsWith('.m3u8') || 
           cleanUrl.endsWith('.mp3');
}

function getYoutubeEmbedUrl(url) {
    let videoId = '';
    try {
        if (url.includes('youtu.be/')) {
            videoId = url.split('youtu.be/')[1].split(/[?#]/)[0];
        } else if (url.includes('youtube.com/watch')) {
            const urlObj = new URL(url);
            videoId = urlObj.searchParams.get('v');
        } else if (url.includes('youtube.com/embed/')) {
            videoId = url.split('youtube.com/embed/')[1].split(/[?#]/)[0];
        }
    } catch (e) {
        console.error("Erreur lors de l'extraction de l'ID YouTube", e);
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : '';
}

// -- IMPORT / EXPORT DU CATALOGUE JSON --
function exportDatabase() {
    if (videos.length === 0) {
        showToast("Aucune vidéo à exporter.", "⚠️");
        return;
    }
    const dataStr = JSON.stringify(videos, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `myflix_catalogue_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Catalogue exporté avec succès !", "📥");
}

async function importDatabase(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            if (Array.isArray(importedData)) {
                // Validation sommaire des structures importées
                const validData = importedData.filter(v => v.title && v.videoUrl && v.thumbnailUrl);
                if (validData.length > 0) {
                    if (confirm(`Importer ${validData.length} vidéos et remplacer votre catalogue actuel ?`)) {
                        // S'assurer qu'elles ont une note et format correct
                        validData.forEach(v => {
                            if (typeof v.rating === 'undefined') v.rating = 5;
                            if (!v.category) v.category = "Mes Favoris";
                        });

                        if (supabase) {
                            try {
                                showToast("Synchronisation de l'import Supabase...", "🌸");

                                // 1. Vider le catalogue actuel sur Supabase (cascade vide les vidéos)
                                const { error: deleteCatsError } = await supabase
                                    .from('categories')
                                    .delete()
                                    .neq('name', ''); // Supprime tout

                                if (deleteCatsError) throw deleteCatsError;

                                // 2. Extraire et insérer les catégories uniques importées
                                const importedCats = [...new Set(validData.map(v => v.category))];
                                const { data: dbCats, error: insertCatsError } = await supabase
                                    .from('categories')
                                    .insert(importedCats.map(name => ({ name })))
                                    .select();

                                if (insertCatsError) throw insertCatsError;

                                // 3. Insérer les vidéos associées aux nouvelles catégories
                                const vidsToInsert = validData.map(v => {
                                    const catRow = dbCats.find(c => c.name === v.category);
                                    return {
                                        title: v.title,
                                        description: v.description || "",
                                        video_url: v.videoUrl,
                                        thumbnail_url: v.thumbnailUrl,
                                        rating: parseInt(v.rating, 10) || 5,
                                        category_id: catRow ? catRow.id : null
                                    };
                                });

                                const { error: insertVidsError } = await supabase
                                    .from('videos')
                                    .insert(vidsToInsert);

                                if (insertVidsError) throw insertVidsError;

                                // Recharger depuis Supabase
                                await fetchFromSupabase();
                                showToast(`${validData.length} vidéos importées dans Supabase !`, "📤");

                            } catch (supabaseErr) {
                                console.error("Erreur d'import Supabase :", supabaseErr);
                                showToast("Erreur de synchronisation de l'import.", "⚠️");
                                return;
                            }
                        } else {
                            // Mode dégradé LocalStorage
                            videos = validData;
                            saveToStorage();
                            showToast(`${validData.length} vidéos importées localement !`, "📤");
                        }
                        
                        renderApp();
                    }
                } else {
                    showToast("Le fichier ne contient aucune vidéo valide.", "⚠️");
                }
            } else {
                showToast("Format de fichier invalide (doit être un tableau JSON).", "⚠️");
            }
        } catch (err) {
            showToast("Erreur lors de la lecture du fichier JSON.", "⚠️");
        }
        importFileInput.value = ''; // Reset input
    };
    reader.readAsText(file);
}

// Notification Toast
function showToast(message, icon = "✨") {
    toastMessage.textContent = message;
    toastIcon.textContent = icon;
    toast.classList.add('active');
    
    // Disparaît au bout de 3 secondes
    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

// -- GESTION DE LA BARRE LATÉRALE SOURCES --
function openSourcesSidebar() {
    sourcesSidebar.classList.add('active');
    sidebarOverlay.classList.add('active');
}

function closeSourcesSidebar() {
    sourcesSidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
}

// -- LOGIQUE DE DRAG & DROP ET COLLAGE DES LIENS --
function handleDragOver(e) {
    e.preventDefault();
    magicDropZone.classList.add('dragover');
}

function handleDragLeave() {
    magicDropZone.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    magicDropZone.classList.remove('dragover');
    
    // Essayer de récupérer l'URL glissée
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (url) {
        processInputUrl(url);
    } else {
        showToast("Impossible de lire ce lien.", "⚠️");
    }
}

function handleQuickPaste() {
    const url = quickPasteInput.value.trim();
    if (url) {
        processInputUrl(url);
        quickPasteInput.value = ''; // Réinitialiser
    }
}

// Analyser l'URL collée ou déposée et préremplir le formulaire
function processInputUrl(urlString) {
    let cleanUrl = urlString.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        showToast("Le lien doit être une adresse Web valide.", "⚠️");
        return;
    }

    // Fermer d'abord le volet des sources
    closeSourcesSidebar();

    // Ouvrir le formulaire d'ajout
    openFormModal();

    // Remplir l'URL de la vidéo
    formVideoUrl.value = cleanUrl;

    // Tenter de deviner le titre depuis le chemin de l'URL
    let guessedTitle = "";
    try {
        const urlObj = new URL(cleanUrl);
        let pathName = urlObj.pathname;
        
        // Retirer les barres obliques de fin
        if (pathName.endsWith('/')) {
            pathName = pathName.slice(0, -1);
        }
        
        const segments = pathName.split('/');
        let lastSegment = segments[segments.length - 1];
        
        // Si c'est youtube et qu'on a un paramètre 'v'
        if (checkYoutube(cleanUrl)) {
            const videoId = urlObj.searchParams.get('v');
            if (videoId) {
                guessedTitle = "Vidéo YouTube";
                // Préremplir la miniature automatique YouTube !
                formThumbnailUrl.value = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            }
        } else if (lastSegment) {
            // Nettoyer le nom du chemin
            guessedTitle = lastSegment
                .replace(/-/g, ' ')
                .replace(/_/g, ' ')
                .replace(/\.[a-zA-Z0-9]+$/, ''); // Enlever les extensions
                
            // Capitaliser la première lettre de chaque mot
            guessedTitle = guessedTitle
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
        }
    } catch (_) {
        // En cas d'erreur, laisser vide
    }

    formTitle.value = guessedTitle || "Nouveau film";

    // Deviner la catégorie à partir des mots-clés de l'URL
    const lowerUrl = cleanUrl.toLowerCase();
    if (lowerUrl.includes('anime') || lowerUrl.includes('voir-anime')) {
        formCategory.value = "Dessins Animés";
    } else if (lowerUrl.includes('film') || lowerUrl.includes('movie') || lowerUrl.includes('fs16.lol/films')) {
        formCategory.value = "Films & Court-métrages";
    } else if (lowerUrl.includes('tuto') || lowerUrl.includes('course') || lowerUrl.includes('tutoriel')) {
        formCategory.value = "Tutoriels & Démo";
    } else {
        formCategory.value = "Mes Favoris";
    }

    // Proposer une miniature par défaut si ce n'est pas youtube
    if (!checkYoutube(cleanUrl)) {
        formThumbnailUrl.value = "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500"; // Miniature cinéma générique sympa
    }

    showToast("Formulaire prérempli depuis le lien !", "✨");
}
