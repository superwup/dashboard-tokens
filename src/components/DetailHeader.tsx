import { ChevronIcon } from './Icons.tsx'
import overview from '../screens/Overview.module.css'
import styles from './DetailHeader.module.css'

/** The toolbar of a detail that replaced its list: one way back, named after where it goes. */
export function DetailHeader({ screen, back, onBack }: { screen: string; back: string; onBack: () => void }) {
  return (
    <header className={`${overview.header} ${styles.header}`}>
      <h1 className="visually-hidden">{screen}</h1>
      <button type="button" onClick={onBack} className={styles.back}>
        <ChevronIcon direction="left" />
        {back}
      </button>
    </header>
  )
}
