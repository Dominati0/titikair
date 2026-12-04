import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { isSoundOn, onSoundChange, setSound } from '../../lib/sound'

export default function SoundToggle({ className = '' }) {
  const [on, setOn] = useState(isSoundOn)
  useEffect(() => onSoundChange(setOn), [])
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={on ? 'Matikan suara' : 'Nyalakan suara'}
      title={on ? 'Matikan suara' : 'Nyalakan suara air'}
      className={`relative grid h-9 w-9 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-ink/25 hover:text-ink ${on ? '!border-aqua/50 !text-aqua' : ''} ${className}`}
    >
      {on ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
      {on && <span className="absolute inset-0 animate-ping rounded-full border border-aqua/40 [animation-iteration-count:2]" aria-hidden />}
    </button>
  )
}
