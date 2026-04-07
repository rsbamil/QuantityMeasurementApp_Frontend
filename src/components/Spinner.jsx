export default function Spinner({ size = 'md', className = '' }) {
    const sizes = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-9 h-9' }
    return (
      <span
        className={`rounded-full border-2 border-white/20 border-t-white animate-spin inline-block ${sizes[size]} ${className}`}
      />
    )
  }