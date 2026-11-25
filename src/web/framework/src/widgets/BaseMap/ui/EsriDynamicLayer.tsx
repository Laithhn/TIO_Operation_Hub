import { DynamicMapLayer } from 'react-esri-leaflet'

export interface EsriDynamicLayerProps {
  url: string
}

// Split into its own module so BaseMap.tsx can reach it via React.lazy() - react-esri-leaflet/
// esri-leaflet must stay out of every map page's eager chunk and only download for sites that
// configure mapBaseLayer: 'esri' (see the Maps & real-time data section in CLAUDE.md and the
// manualChunks comment in vite.config.ts).
export default function EsriDynamicLayer({ url }: EsriDynamicLayerProps) {
  return <DynamicMapLayer url={url} />
}
