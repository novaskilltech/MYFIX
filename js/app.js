import { initDatabase, state, saveToStorage, fetchFromSupabase, exportDatabase, importDatabase } from './db.js';
import { showToast } from './utils.js';
import { closePlayerModal } from './player.js';
import { renderApp, openFormModal, closeFormModal, closeSourcesSidebar, processInputUrl } from './ui.js';

let currentSort = 'recent'; // 'recent', 'alpha', 'rating'

// DOM Elements
const searchBar = document.getElementById('search-bar');
const addVideoBtn = document.getElementById('add-video-btn');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFileInput = document.getElementById('import-file-input');

const playerModal = document.getElementById('player-modal');
const playerModalClose = document.getElementById('player-modal-close');

const formModal = document.getElementById('form-modal');
const formModalClose = document.getElementById('form-modal-close');
const videoForm = document.getElementById('video-form');
const formCancelBtn = document.getElementById('form-cancel-btn');

const videoIdInput = document.getElementById('video-id');
const formTitle = document.getElementById('form-title');
const formCategory = document.getElementById('form-category');
const formVideoUrl = document.getElementById('form-video-url');
const formThumbnailUrl = document.getElementById('form-thumbnail-url');
const formDesc = document.getElementById('form-desc');
const formRating = document.getElementById('form-rating');

const newCategoryGroup = document.getElementById('new-category-group');
const formNewCategory = document.getElementById('form-new-category');

const sortRecentBtn = document.getElementById('sort-recent');
const sortAlphaBtn = document.getElementById('sort-alpha');
const sortRatingBtn = document.getElementById('sort-rating');
const clearHistoryBtn = document.getElementById('clear-history-btn');

const sourcesToggleBtn = document.getElementById('sources-toggle-btn');
const sourcesSidebarClose = document.getElementById('sources-sidebar-close');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const magicDropZone = document.getElementById('magic-drop-zone');
const quickPasteInput = document.getElementById('quick-paste-input');

window.addEventListener('DOMContentLoaded', async () => {
    setupEventListeners();
    await initDatabase(() => renderApp(getSearchQuery(), currentSort));
    renderApp(getSearchQuery(), currentSort);
});

function getSearchQuery() {
    return searchBar ? searchBar.value.trim() : '';
}

function setupEventListeners() {
    if (addVideoBtn) addVideoBtn.addEventListener('click', () => openFormModal());
    const emptyAddBtn = document.getElementById('empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', () => openFormModal());
    
    if (formModalClose) formModalClose.addEventListener('click', closeFormModal);
    if (formCancelBtn) formCancelBtn.addEventListener('click', closeFormModal);
    
    if (videoForm) videoForm.addEventListener('submit', handleFormSubmit);

    if (formCategory) {
        formCategory.addEventListener('change', () => {
            if (formCategory.value === '__NEW__') {
                if (newCategoryGroup) newCategoryGroup.style.display = 'block';
                if (formNewCategory) formNewCategory.setAttribute('required', '');
            } else {
                if (newCategoryGroup) newCategoryGroup.style.display = 'none';
                if (formNewCategory) {
                    formNewCategory.removeAttribute('required');
                    formNewCategory.value = '';
                }
            }
        });
    }

    [sortRecentBtn, sortAlphaBtn, sortRatingBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentSort = btn.dataset.sort;
                renderApp(getSearchQuery(), currentSort);
            });
        }
    });

    if (playerModalClose) playerModalClose.addEventListener('click', () => closePlayerModal((query) => renderApp(query, currentSort)));
    if (playerModal) {
        playerModal.addEventListener('click', (e) => {
            if (e.target === playerModal) closePlayerModal((query) => renderApp(query, currentSort));
        });
    }

    if (searchBar) {
        searchBar.addEventListener('input', () => {
            renderApp(getSearchQuery(), currentSort);
        });
    }

    if (exportBtn) exportBtn.addEventListener('click', exportDatabase);
    if (importBtn) importBtn.addEventListener('click', () => importFileInput && importFileInput.click());
    if (importFileInput) {
        importFileInput.addEventListener('change', (e) => {
            importDatabase(e, () => renderApp(getSearchQuery(), currentSort));
        });
    }

    if (sourcesToggleBtn) {
        sourcesToggleBtn.addEventListener('click', () => {
            const sourcesSidebar = document.getElementById('sources-sidebar');
            if (sourcesSidebar) sourcesSidebar.classList.add('active');
            if (sidebarOverlay) sidebarOverlay.classList.add('active');
        });
    }
    if (sourcesSidebarClose) sourcesSidebarClose.addEventListener('click', closeSourcesSidebar);
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSourcesSidebar);

    if (magicDropZone) {
        magicDropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            magicDropZone.classList.add('dragover');
        });
        magicDropZone.addEventListener('dragleave', () => {
            magicDropZone.classList.remove('dragover');
        });
        magicDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            magicDropZone.classList.remove('dragover');
            const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
            if (url) {
                processInputUrl(url);
            } else {
                showToast("Impossible de lire ce lien.", "⚠️");
            }
        });
    }

    if (quickPasteInput) {
        quickPasteInput.addEventListener('paste', () => {
            setTimeout(handleQuickPaste, 50);
        });
        quickPasteInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                handleQuickPaste();
            }
        });
    }

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', () => {
            if (confirm("Voulez-vous vraiment vider votre historique de lecture ?")) {
                state.watchHistory = [];
                localStorage.removeItem('myflix_history');
                showToast("Historique de lecture vidé.", "🗑️");
                renderApp(getSearchQuery(), currentSort);
            }
        });
    }
}

function handleQuickPaste() {
    if (!quickPasteInput) return;
    const url = quickPasteInput.value.trim();
    if (url) {
        processInputUrl(url);
        quickPasteInput.value = '';
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();

    if (!formTitle || !formCategory || !formVideoUrl || !formThumbnailUrl) return;

    if (!formTitle.value.trim() || !formCategory.value || !formVideoUrl.value.trim() || !formThumbnailUrl.value.trim()) {
        showToast("Veuillez remplir tous les champs obligatoires (*)", "⚠️");
        return;
    }

    let finalCategory = formCategory.value;
    if (finalCategory === '__NEW__' && formNewCategory) {
        const newCatName = formNewCategory.value.trim();
        if (!newCatName) {
            showToast("Veuillez nommer votre nouvelle catégorie", "⚠️");
            return;
        }
        finalCategory = newCatName;
        if (!state.userCategories.includes(newCatName)) {
            state.userCategories.push(newCatName);
            if (!state.supabase) {
                localStorage.setItem('myflix_categories', JSON.stringify(state.userCategories));
            }
        }
    }

    const id = videoIdInput ? videoIdInput.value : '';
    const ratingValue = parseInt(formRating.value, 10) || 5;

    const videoData = {
        title: formTitle.value.trim(),
        videoUrl: formVideoUrl.value.trim(),
        thumbnailUrl: formThumbnailUrl.value.trim(),
        description: formDesc ? formDesc.value.trim() : '',
        rating: ratingValue
    };

    if (state.supabase) {
        try {
            showToast("Synchronisation avec Supabase...", "🌸");

            let categoryId = null;
            const { data: catData, error: catError } = await state.supabase
                .from('categories')
                .select('id')
                .eq('name', finalCategory)
                .maybeSingle();

            if (catError) throw catError;

            if (catData) {
                categoryId = catData.id;
            } else {
                const { data: newCat, error: insertCatError } = await state.supabase
                    .from('categories')
                    .insert({ name: finalCategory })
                    .select('id')
                    .single();

                if (insertCatError) throw insertCatError;
                categoryId = newCat.id;
            }

            if (id) {
                const { error: vidError } = await state.supabase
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
                const { error: vidError } = await state.supabase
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

            await fetchFromSupabase();

        } catch (err) {
            console.error("Erreur de sauvegarde Supabase :", err);
            showToast("Erreur de synchronisation.", "⚠️");
            return;
        }
    } else {
        const localVideoData = {
            id: id || 'v-' + Date.now().toString(),
            ...videoData,
            category: finalCategory,
            addedAt: id ? (state.videos.find(v => v.id === id)?.addedAt || new Date().toISOString()) : new Date().toISOString()
        };

        if (id) {
            const index = state.videos.findIndex(v => v.id === id);
            if (index !== -1) {
                state.videos[index] = localVideoData;
                showToast("Vidéo modifiée avec succès !", "✨");
            }
        } else {
            state.videos.unshift(localVideoData);
            showToast("Nouvelle vidéo ajoutée au catalogue !", "🌸");
        }
        saveToStorage();
    }

    closeFormModal();
    renderApp(getSearchQuery(), currentSort);
}
