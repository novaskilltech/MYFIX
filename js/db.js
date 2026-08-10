import { showToast } from './utils.js';

export let DEFAULT_VIDEOS = [];

export async function loadDefaultVideos() {
    try {
        const response = await fetch('./movies.json');
        DEFAULT_VIDEOS = await response.json();
    } catch (e) {
        console.error("Impossible de charger movies.json, repli sur catalogue vide.", e);
        DEFAULT_VIDEOS = [];
    }
}

export const state = {
    supabase: null,
    videos: [],
    userCategories: [],
    watchHistory: []
};

export async function initDatabase(renderAppCallback) {
    await loadDefaultVideos();
    const targetUrl = (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : '') || window.SUPABASE_URL;
    const targetKey = (typeof SUPABASE_ANON_KEY !== 'undefined' ? SUPABASE_ANON_KEY : '') || window.SUPABASE_ANON_KEY;

    const isSupabaseConfigured = !!(targetUrl && targetKey);

    if (isSupabaseConfigured && typeof window.supabase !== 'undefined') {
        try {
            state.supabase = window.supabase.createClient(targetUrl, targetKey);
            console.log("Supabase configuré avec succès.");
        } catch (e) {
            console.error("Erreur d'initialisation du client Supabase :", e);
        }
    }

    if (state.supabase) {
        await fetchFromSupabase();
    } else {
        console.warn("Mode dégradé : Supabase non configuré. Utilisation du stockage local.");
        fetchFromLocalStorage();
    }

    const localHistory = localStorage.getItem('myflix_history');
    if (localHistory) {
        try {
            state.watchHistory = JSON.parse(localHistory);
        } catch (e) {
            state.watchHistory = [];
        }
    }
}

export async function fetchFromSupabase() {
    try {
        const { data: dbCategories, error: catError } = await state.supabase
            .from('categories')
            .select('*');

        if (catError) throw catError;

        const { data: dbVideos, error: vidError } = await state.supabase
            .from('videos')
            .select('*, categories(name)');

        if (vidError) throw vidError;

        state.userCategories = dbCategories.map(c => c.name);
        state.videos = dbVideos.map(v => ({
            id: v.id,
            title: v.title,
            description: v.description,
            videoUrl: v.video_url,
            thumbnailUrl: v.thumbnail_url,
            rating: v.rating,
            addedAt: v.added_at,
            category: v.categories ? v.categories.name : "Mes Favoris"
        }));

        if (state.videos.length === 0 && dbCategories.length === 0) {
            await insertDemoDataToSupabase();
        }
    } catch (err) {
        console.error("Erreur lors de la récupération Supabase, repli local :", err);
        fetchFromLocalStorage();
    }
}

export async function insertDemoDataToSupabase() {
    try {
        showToast("Initialisation des données de démonstration...", "🌸");
        
        const demoCats = [...new Set(DEFAULT_VIDEOS.map(v => v.category))];
        const catsToInsert = demoCats.map(name => ({ name }));

        const { data: insertedCats, error: catErr } = await state.supabase
            .from('categories')
            .insert(catsToInsert)
            .select();

        if (catErr) throw catErr;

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

        const { error: vidErr } = await state.supabase
            .from('videos')
            .insert(vidsToInsert);

        if (vidErr) throw vidErr;

        await fetchFromSupabase();
    } catch (e) {
        console.error("Impossible d'insérer les données de démo dans Supabase :", e);
    }
}

export function fetchFromLocalStorage() {
    const localData = localStorage.getItem('myflix_videos');
    if (localData) {
        try {
            state.videos = JSON.parse(localData);
            state.videos.forEach(v => {
                if (typeof v.rating === 'undefined') v.rating = 5;
            });
        } catch (e) {
            state.videos = [...DEFAULT_VIDEOS];
            saveToStorage();
        }
    } else {
        state.videos = [...DEFAULT_VIDEOS];
        saveToStorage();
    }

    const localCats = localStorage.getItem('myflix_categories');
    if (localCats) {
        try {
            state.userCategories = JSON.parse(localCats);
        } catch (e) {
            state.userCategories = [];
        }
    }
}

export function saveToStorage() {
    if (!state.supabase) {
        localStorage.setItem('myflix_videos', JSON.stringify(state.videos));
        localStorage.setItem('myflix_categories', JSON.stringify(state.userCategories));
    }
}

export async function deleteVideo(id, renderAppCallback) {
    const videoToDelete = state.videos.find(v => v.id === id);
    if (!videoToDelete) return;

    if (confirm(`Voulez-vous vraiment supprimer "${videoToDelete.title}" du catalogue MyFlix ?`)) {
        if (state.supabase) {
            try {
                showToast("Suppression dans Supabase...", "🗑️");
                const { error } = await state.supabase
                    .from('videos')
                    .delete()
                    .eq('id', id);

                if (error) throw error;

                await fetchFromSupabase();
                showToast("Vidéo supprimée.", "🗑️");
            } catch (err) {
                console.error("Erreur de suppression Supabase :", err);
                showToast("Erreur lors de la suppression.", "⚠️");
                return;
            }
        } else {
            state.videos = state.videos.filter(v => v.id !== id);
            saveToStorage();
            showToast("Vidéo supprimée.", "🗑️");
        }

        state.watchHistory = state.watchHistory.filter(histId => histId !== id);
        localStorage.setItem('myflix_history', JSON.stringify(state.watchHistory));
        renderAppCallback();
    }
}

export function exportDatabase() {
    if (state.videos.length === 0) {
        showToast("Aucune vidéo à exporter.", "⚠️");
        return;
    }
    const dataStr = JSON.stringify(state.videos, null, 2);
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

export async function importDatabase(e, renderAppCallback) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            if (Array.isArray(importedData)) {
                const validData = importedData.filter(v => v.title && v.videoUrl && v.thumbnailUrl);
                if (validData.length > 0) {
                    if (confirm(`Importer ${validData.length} vidéos et remplacer votre catalogue actuel ?`)) {
                        validData.forEach(v => {
                            if (typeof v.rating === 'undefined') v.rating = 5;
                            if (!v.category) v.category = "Mes Favoris";
                        });

                        if (state.supabase) {
                            try {
                                showToast("Synchronisation de l'import Supabase...", "🌸");

                                const { error: deleteCatsError } = await state.supabase
                                    .from('categories')
                                    .delete()
                                    .neq('name', '');

                                if (deleteCatsError) throw deleteCatsError;

                                const importedCats = [...new Set(validData.map(v => v.category))];
                                const { data: dbCats, error: insertCatsError } = await state.supabase
                                    .from('categories')
                                    .insert(importedCats.map(name => ({ name })))
                                    .select();

                                if (insertCatsError) throw insertCatsError;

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

                                const { error: insertVidsError } = await state.supabase
                                    .from('videos')
                                    .insert(vidsToInsert);

                                if (insertVidsError) throw insertVidsError;

                                await fetchFromSupabase();
                                showToast(`${validData.length} vidéos importées dans Supabase !`, "📤");

                            } catch (supabaseErr) {
                                console.error("Erreur d'import Supabase :", supabaseErr);
                                showToast("Erreur de synchronisation de l'import.", "⚠️");
                                return;
                            }
                        } else {
                            state.videos = validData;
                            saveToStorage();
                            showToast(`${validData.length} vidéos importées localement !`, "📤");
                        }
                        
                        renderAppCallback();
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
        e.target.value = '';
    };
    reader.readAsText(file);
}
