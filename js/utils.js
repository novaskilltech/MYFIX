// -- SÉCURITÉ & CLEANING UTILS --
export function sanitizeUrl(urlString) {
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
export function checkYoutube(url) {
    return url.includes('youtube.com') || url.includes('youtu.be');
}

export function isDirectVideo(url) {
    const cleanUrl = url.split(/[?#]/)[0].toLowerCase();
    return cleanUrl.endsWith('.mp4') || 
           cleanUrl.endsWith('.webm') || 
           cleanUrl.endsWith('.ogg') || 
           cleanUrl.endsWith('.m3u8') || 
           cleanUrl.endsWith('.mp3');
}

export function getYoutubeEmbedUrl(url) {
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

// Notification Toast
export function showToast(message, icon = "✨") {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');
    
    if (!toast || !toastMessage || !toastIcon) return;

    toastMessage.textContent = message;
    toastIcon.textContent = icon;
    toast.classList.add('active');
    
    // Disparaît au bout de 3 secondes
    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}
