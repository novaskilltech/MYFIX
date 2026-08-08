-- Script de structure SQL pour MyFlix (à exécuter dans Supabase si ce n'est pas déjà fait)
-- Ce fichier est sauvegardé dans vos scripts de projet.

-- Création de la table des catégories
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Création de la table des vidéos
CREATE TABLE IF NOT EXISTS public.videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    thumbnail_url TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
    added_at TIMESTAMPTZ DEFAULT now(),
    category_id UUID REFERENCES public.categories(id) ON DELETE CASCADE
);

-- Activation de RLS mais autorisation des opérations anonymes (sans auth)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Allow public insert to categories" ON public.categories FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read access to videos" ON public.videos FOR SELECT USING (true);
CREATE POLICY "Allow public insert to videos" ON public.videos FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to videos" ON public.videos FOR UPDATE USING (true);
CREATE POLICY "Allow public delete to videos" ON public.videos FOR DELETE USING (true);
