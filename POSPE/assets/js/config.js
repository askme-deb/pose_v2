// Shared Tailwind theme — loaded right after the Tailwind CDN on every page
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: { 950: '#0B0B1A', 900: '#12122A', 700: '#2A2A45', 500: '#5B5B78', 400: '#8A8AA3' },
        // Matched to the POSPE logo blue (#2A5FA8)
        brand: { 50: '#EEF4FC', 100: '#DCE7F8', 200: '#BBD0F0', 300: '#8DB0E3', 400: '#5A8CD2', 500: '#3570C0', 600: '#2A5FA8', 700: '#224D8A' },
        ember: { 50: '#FFF3EE', 100: '#FFE3D6', 300: '#FFB08C', 400: '#FF8F5E', 500: '#F96F3A', 600: '#E1561F' },
        mint: { 50: '#E9FBF4', 100: '#C9F4E3', 500: '#14B37D', 600: '#0E9467' },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,16,40,.04), 0 8px 24px -8px rgba(16,16,40,.10)',
        lift: '0 2px 4px rgba(16,16,40,.04), 0 24px 48px -16px rgba(40,40,110,.22)',
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 8s ease-in-out infinite',
      },
    },
  },
};
