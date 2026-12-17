const configuredApiUrl = import.meta.env.VITE_API_URL;
const configuredAssetOrigin = configuredApiUrl
  ? configuredApiUrl.replace(/\/api\/?$/, '').replace(/\/$/, '')
  : '';

export const getAssetUrl = (assetPath) => {
  if (!assetPath || typeof assetPath !== 'string') return null;
  if (/^(https?:)?\/\//i.test(assetPath)) return assetPath;
  const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return configuredAssetOrigin ? `${configuredAssetOrigin}${normalizedPath}` : normalizedPath;
};
