import { sanitizeUrl, checkYoutube, getYoutubeEmbedUrl, isDirectVideo } from './utils.js';

export function openPlayerModal(video, addToHistoryCallback) {
    const playerModal = document.getElementById('player-modal');
    const playerTitle = document.getElementById('player-title');
    const playerDesc = document.getElementById('player-desc');
    const videoWrapper = document.getElementById('video-wrapper');
    
    if (!playerModal || !playerTitle || !playerDesc || !videoWrapper) return;

    playerTitle.textContent = video.title;
    
    // Ajouter à l'historique
    addToHistoryCallback(video.id);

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

export function closePlayerModal(renderAppCallback) {
    const playerModal = document.getElementById('player-modal');
    const videoWrapper = document.getElementById('video-wrapper');
    const searchBar = document.getElementById('search-bar');
    
    if (!playerModal || !videoWrapper) return;

    playerModal.classList.remove('active');
    // Important : On détruit le lecteur pour couper le son et arrêter le chargement en arrière-plan
    videoWrapper.innerHTML = '';
    
    const query = searchBar ? searchBar.value.trim() : '';
    renderAppCallback(query);
}
