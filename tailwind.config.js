/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        /** 页面背景（与顶栏渐变底部衔接） */
        surface: {
          DEFAULT: '#ebf0ef',
          card: '#ffffff',
          border: '#dce8e6',
          muted: '#e8f4f2'
        },
        /** 主色深青绿 #2D6A74 */
        accent: {
          DEFAULT: '#266d77',
          muted: '#266d77',
          light: '#e0f2f1'
        },
        teal: { deep: '#266d77', accent: '#2f7d88', link: '#266d77' }
      },
      boxShadow: {
        card: '0 2px 12px rgba(45, 106, 116, 0.06)'
      }
    }
  },
  safelist: [
    'bg-surface',
    'bg-surface-card',
    'bg-surface-muted',
    'bg-surface-muted/50',
    'border-surface-border',
    'text-accent',
    'border-accent/20',
    'border-accent/30',
    'border-l-accent'
  ],
  plugins: []
}
