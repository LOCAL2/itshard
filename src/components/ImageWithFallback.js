'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { createAvatarUrl } from '../utils/imageUtils';

export default function ImageWithFallback({ 
  src, 
  alt, 
  width, 
  height, 
  className = '',
  fallbackSrc = '/default-avatar.svg',
  ...props 
}) {
  const [imgSrc, setImgSrc] = useState(src);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setImgSrc(src);
    setIsLoading(true);
    setRetryCount(0);
  }, [src]);

  const handleError = () => {
    console.log(`Image failed to load: ${src}, retry count: ${retryCount}`);
    
    if (retryCount < 2) {
      // Retry with different size
      const retrySrc = src.includes('?size=') 
        ? src.replace(/size=\d+/, 'size=512')
        : src + '?size=512';
      setImgSrc(retrySrc);
      setRetryCount(prev => prev + 1);
      return;
    }
    
    // Use fallback with initials if available
    if (alt && alt !== '') {
      const initials = alt.split(' ').map(word => word.charAt(0)).join('').toUpperCase().slice(0, 2);
      setImgSrc(createAvatarUrl(initials));
    } else {
      setImgSrc(fallbackSrc);
    }
    setIsLoading(false);
  };

  const handleLoad = () => {
    setIsLoading(false);
  };

  return (
    <div className={`relative ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-full flex items-center justify-center">
          <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
      <Image
        src={imgSrc}
        alt={alt}
        width={width}
        height={height}
        className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        style={{ width: 'auto', height: 'auto' }}
        onError={handleError}
        onLoad={handleLoad}
        {...props}
      />
    </div>
  );
}
