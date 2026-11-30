// 原创吉祥物"小猫厨师":戴厨师帽、有嘴巴、红色领结在脖子上,与 Sanrio 角色区分开。
interface Props {
  size?: number
  mood?: 'normal' | 'happy'
  className?: string
  title?: string
}

const INK = '#5a2a3a'

export function Mascot({ size = 64, mood = 'normal', className, title }: Props) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {/* 耳朵 */}
        <path d="M20 56 Q13 26 24 16 Q37 18 48 36 Z" fill="#fff" />
        <path d="M100 56 Q107 26 96 16 Q83 18 72 36 Z" fill="#fff" />
        <path d="M25 46 Q22 30 27 24 Q34 26 40 36 Z" fill="#ffb6c9" stroke="none" />
        <path d="M95 46 Q98 30 93 24 Q86 26 80 36 Z" fill="#ffb6c9" stroke="none" />
        {/* 脸 */}
        <ellipse cx="60" cy="67" rx="44" ry="35" fill="#fff" />
        {/* 厨师帽 */}
        <path d="M38 30 C28 28 28 12 41 12 C43 3 56 0 60 7 C64 0 77 3 79 12 C92 12 92 28 82 30 Z" fill="#fff" />
        <rect x="38" y="25" width="44" height="12" rx="5" fill="#fff" />
        <path d="M44 31 H76" stroke="#ffb6c9" strokeWidth="4" />
        {/* 胡须 */}
        <path d="M14 70 L29 72 M15 79 L29 77 M106 70 L91 72 M105 79 L91 77" strokeWidth="2.2" />
      </g>
      {/* 眼睛 */}
      {mood === 'happy' ? (
        <g stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round">
          <path d="M38 66 Q44 59 50 66" />
          <path d="M70 66 Q76 59 82 66" />
        </g>
      ) : (
        <g>
          <ellipse cx="44" cy="65" rx="4.4" ry="5.8" fill={INK} />
          <ellipse cx="76" cy="65" rx="4.4" ry="5.8" fill={INK} />
          <circle cx="45.6" cy="62.6" r="1.5" fill="#fff" />
          <circle cx="77.6" cy="62.6" r="1.5" fill="#fff" />
        </g>
      )}
      {/* 腮红、鼻子、嘴巴 */}
      <ellipse cx="31" cy="77" rx="7" ry="4" fill="#ffb6c9" opacity="0.85" />
      <ellipse cx="89" cy="77" rx="7" ry="4" fill="#ffb6c9" opacity="0.85" />
      <path d="M56.5 72 H63.5 L60 76 Z" fill="#ffb6c9" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M53 79 Q56.5 83.5 60 79 Q63.5 83.5 67 79" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      {/* 领结 */}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round" fill="#e60012">
        <path d="M60 104 L45 96 Q41 104 45 112 Z" />
        <path d="M60 104 L75 96 Q79 104 75 112 Z" />
        <rect x="55" y="99.5" width="10" height="9" rx="3" />
      </g>
    </svg>
  )
}
