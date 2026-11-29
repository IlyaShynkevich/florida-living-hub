import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import useFetch from '../hooks/useFetch'
import { apiUrl } from '../config/api'
import { findKnownBeach } from '../data/beachStore'
import BeachDetails from '../components/BeachDetails/BeachDetails'
import { SkeletonPage } from '../components/Skeleton/Skeleton'
import SavedDataNote from '../components/SavedDataNote/SavedDataNote'
import ErrorState from '../components/ErrorState/ErrorState'
import SafetyDisclaimer from '../components/SafetyDisclaimer/SafetyDisclaimer'
import styles from './BeachDetailPage.module.css'

export default function BeachDetailPage() {
  const { id } = useParams()
  const { data, meta, loading, error } = useFetch(apiUrl(`/api/beaches/${encodeURIComponent(id)}`))

  // Beach Finder (or an earlier visit) may already have this beach: show it
  // straight away and swap in the fresh details when they arrive.
  const known = useMemo(() => findKnownBeach(id), [id])
  const beach = data || (loading || error ? known?.beach : null)
  const showingKnown = !data && !!beach

  return (
    <div className={styles.page}>
      <SafetyDisclaimer liveData={(data ? meta : known?.meta || meta)?.liveData} />
      {showingKnown && (
        <SavedDataNote source="saved" savedAt={known.savedAt} refreshing={loading} error={error} />
      )}
      {loading && !beach && <SkeletonPage label="Loading beach details..." />}
      {error && !beach && <ErrorState message={`Could not load beach: ${error}`} />}
      {beach && <BeachDetails beach={beach} />}
      {beach && (
        <p className={styles.compare}>
          <Link to={`/compare?beaches=${encodeURIComponent(beach.id)}`}>
            Compare {beach.name} with other beaches
          </Link>
        </p>
      )}
    </div>
  )
}
