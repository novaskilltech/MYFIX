// Script de compilation Vercel - Injecte les variables d'environnement dans index.html
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, 'index.html');
let htmlContent = fs.readFileSync(htmlPath, 'utf8');

// Récupérer les variables d'environnement de Vercel
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

console.log("Injection des variables Supabase dans index.html...");
console.log("SUPABASE_URL configurée :", !!supabaseUrl);
console.log("SUPABASE_ANON_KEY configurée :", !!supabaseAnonKey);

// Remplacer les placeholders
htmlContent = htmlContent.replace('%%SUPABASE_URL%%', supabaseUrl);
htmlContent = htmlContent.replace('%%SUPABASE_ANON_KEY%%', supabaseAnonKey);

fs.writeFileSync(htmlPath, htmlContent, 'utf8');
console.log("Injection terminée.");
