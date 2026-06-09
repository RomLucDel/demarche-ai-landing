# DEMARCHE.AI — Landing Page

## Déploiement Netlify (5 minutes)

### 1. Préparer le projet
```bash
# Cloner ou dézipper le projet
cd demarche-ai
```

### 2. Déployer sur Netlify
- Allez sur [netlify.com](https://netlify.com) → New site
- Glissez le dossier `demarche-ai/` dans Netlify Drop
- **OU** connectez votre dépôt GitHub

### 3. Configurer les variables d'environnement
Dans Netlify → Site settings → Environment variables :

| Variable | Valeur | Obligatoire |
|----------|--------|-------------|
| `ANTHROPIC_API_KEY` | `sk-ant-...` | ✅ Oui |
| `SUPABASE_URL` | `https://xxx.supabase.co` | ❌ Optionnel |
| `SUPABASE_ANON_KEY` | `eyJ...` | ❌ Optionnel |

### 4. Supabase (optionnel — pour stocker les leads)

Si vous souhaitez conserver les emails des inscrits :

```sql
-- Dans Supabase SQL Editor
CREATE TABLE beta_leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  prenom TEXT,
  situation TEXT,
  source TEXT DEFAULT 'landing_page',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activer RLS
ALTER TABLE beta_leads ENABLE ROW LEVEL SECURITY;

-- Permettre uniquement les insertions (pas de lecture publique)
CREATE POLICY "Insert only" ON beta_leads FOR INSERT WITH CHECK (true);
```

### 5. Obtenir votre clé Anthropic
- [console.anthropic.com](https://console.anthropic.com) → API Keys → Create Key
- Modèle utilisé : `claude-sonnet-4-5`

## Structure du projet
```
demarche-ai/
├── index.html                    # Landing page principale
├── netlify.toml                  # Config Netlify
├── README.md                     # Ce fichier
└── netlify/
    └── functions/
        ├── analyze-document.js   # IA analyse de documents
        └── subscribe.js          # Inscription bêta
```

## Fonctionnalités
- ✅ Landing page responsive complète
- ✅ Analyseur de documents IA (via Claude)
- ✅ Formulaire d'inscription bêta
- ✅ Stockage leads Supabase (optionnel)
- ✅ CORS sécurisé
- ✅ Support JPG, PNG, WebP, PDF
