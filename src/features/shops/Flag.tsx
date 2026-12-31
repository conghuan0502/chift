import styles from './Flag.module.css';

/** The country is always written next to it, so it has no name of its own. Empty while no country is chosen. */
export function Flag({ country, className }: { country: string; className?: string }) {
  const classes = [styles.flag, className].filter(Boolean).join(' ');
  return country ? <img src={`/flags/${country.toLowerCase()}.svg`} alt="" width={22} height={16} className={classes} /> : <span className={classes} />;
}
