export const checkImageExists = async (url) => {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    console.log(`Image check failed for ${url}:`, error.message);
    return false;
  }
};

export const getDefaultAvatar = (name) => {
  const initials = name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
  
  return `/api/avatar/${encodeURIComponent(initials)}`;
};

export const createAvatarUrl = (initials) => {
  // Clean initials to only include ASCII characters
  const cleanInitials = initials.replace(/[^\x00-\x7F]/g, 'A').slice(0, 2);
  
  const svg = `
    <svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#dc2626;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#991b1b;stop-opacity:1" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill="url(#bg)"/>
      <text x="50" y="60" font-family="Arial, sans-serif" font-size="32" font-weight="bold" text-anchor="middle" fill="white">${cleanInitials}</text>
    </svg>
  `;
  
  try {
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  } catch (error) {
    // Fallback to URL encoding if btoa fails
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
};

