import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { flagFor, withCoordinates } from '../../utils/mapStatus'
import styles from './BeachMap.module.css'

// Free OpenStreetMap tiles. Their usage policy asks for visible attribution
// (kept in the corner of the map) and light use, which a small site is.
// https://operations.osmfoundation.org/policies/tiles/
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'

// The whole 17-beach coast, so the map has a sensible view before it fits the pins.
const GULF_COAST_CENTER = [27.1, -82.4]

// A symbol inside each pin as well as a color, so the flag reads without color too.
const SYMBOL = { Go: '✓', Caution: '!', Avoid: '×', Unknown: '?' }
const LABEL = {
  Go: 'Go',
  Caution: 'Caution',
  Avoid: 'Avoid',
  Unknown: 'No flag yet',
}

function pinIcon(flag) {
  return L.divIcon({
    className: `${styles.pin} ${styles[`pin${flag}`]}`,
    html: `<span aria-hidden="true">${SYMBOL[flag]}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  })
}

function popupContent(beach, onOpen) {
  const flag = flagFor(beach)
  const root = document.createElement('div')
  root.className = styles.popup

  const name = document.createElement('strong')
  name.className = styles.popupName
  name.textContent = beach.name
  root.appendChild(name)

  const facts = document.createElement('div')
  facts.className = styles.popupFacts
  const chip = document.createElement('span')
  chip.className = `${styles.popupFlag} ${styles[`flag${flag}`]}`
  chip.textContent = LABEL[flag]
  facts.appendChild(chip)
  if (beach.beachScore != null) {
    const score = document.createElement('span')
    score.textContent = `${beach.beachScore}/100`
    facts.appendChild(score)
  }
  if (beach.airTemperature != null) {
    const temp = document.createElement('span')
    temp.textContent = `${Math.round(beach.airTemperature)}°F`
    facts.appendChild(temp)
  }
  root.appendChild(facts)

  const open = document.createElement('button')
  open.type = 'button'
  open.className = styles.popupOpen
  open.textContent = 'Open beach'
  open.setAttribute('aria-label', `Open ${beach.name}`)
  open.addEventListener('click', () => onOpen(beach.id))
  root.appendChild(open)
  return root
}

/**
 * Interactive map of all beaches, one pin per beach in today's flag color.
 * Tapping a pin shows a small card; its button calls onOpen(beachId).
 */
export default function BeachMap({ beaches, onOpen }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const onOpenRef = useRef(onOpen)

  useEffect(() => {
    onOpenRef.current = onOpen
  }, [onOpen])

  // Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current, {
      center: GULF_COAST_CENTER,
      zoom: 8,
      scrollWheelZoom: false, // scrolling the page should not zoom the map
      zoomControl: true,
    })
    L.tileLayer(TILE_URL, { maxZoom: 18, attribution: ATTRIBUTION }).addTo(map)
    map.attributionControl.setPrefix(false)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  // Redraw the pins whenever the beach data changes (saved → live).
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()
    const placed = withCoordinates(beaches)
    for (const beach of placed) {
      const flag = flagFor(beach)
      const marker = L.marker([beach.latitude, beach.longitude], {
        icon: pinIcon(flag),
        title: `${beach.name}: ${LABEL[flag]}`,
        keyboard: true,
        riseOnHover: true,
      })
      marker.bindPopup(() => popupContent(beach, (id) => onOpenRef.current?.(id)), {
        closeButton: true,
        minWidth: 180,
      })
      marker.addTo(layer)
      const el = marker.getElement()
      if (el) {
        el.setAttribute('aria-label', `${beach.name}: ${LABEL[flag]}`)
        el.dataset.beachId = beach.id
        el.dataset.flag = flag
      }
    }
    if (placed.length > 1) {
      map.fitBounds(
        placed.map((b) => [b.latitude, b.longitude]),
        { padding: [28, 28], maxZoom: 11 }
      )
    }
  }, [beaches])

  return (
    <div
      ref={containerRef}
      className={styles.map}
      role="region"
      aria-label="Map of Gulf Coast beaches"
      data-testid="beach-map"
    />
  )
}
