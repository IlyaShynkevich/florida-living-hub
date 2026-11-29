import styles from './NearbySection.module.css'

function ItemList({ items, label }) {
  if (!items || items.length === 0) return null
  return (
    <div className={styles.column}>
      <h3 className={styles.columnTitle}>{label}</h3>
      <ul className={styles.itemList}>
        {items.map((item, i) => (
          <li key={i} className={styles.item}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function NearbySection({ foodIdeas, activityIdeas }) {
  if (!foodIdeas?.length && !activityIdeas?.length) return null

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Nearby</h2>

      <div className={styles.grid}>
        <ItemList items={foodIdeas} label="Food" />
        <ItemList items={activityIdeas} label="Things to do" />
      </div>

      <p className={styles.partnerText}>General ideas for the area, not sponsored placements.</p>
    </section>
  )
}
