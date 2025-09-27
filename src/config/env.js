// Environment configuration
export const config = {
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || 'your_supabase_url_here',
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your_supabase_anon_key_here'
  },
  discord: {
    clientId: process.env.DISCORD_CLIENT_ID || 'your_discord_client_id_here',
    clientSecret: process.env.DISCORD_CLIENT_SECRET || 'your_discord_client_secret_here',
    redirectUri: process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/api/auth/callback/discord'
  },
  authorizedManagers: process.env.AUTHORIZED_MANAGER_IDS?.split(',') || [
    '389294709014528001',
    '848794291232702464'
  ]
};

