import express from 'express'

const router = express.Router()

router.get('/tiles', (req, res) => {
  const reqDate = req.query.date

  const allowedLayers = new Set([
    'MODIS_Terra_L3_NDVI_16Day',
    'SMAP_L3_Passive_Day_Soil_Moisture',
    'IMERG_Precipitation_Rate_30min',
  ])
  const layerName = allowedLayers.has(req.query.layer)
    ? req.query.layer
    : 'MODIS_Terra_L3_NDVI_16Day'
  let defaultDate = reqDate
  if (!defaultDate) {
    const now = new Date()
    if (layerName === 'MODIS_Terra_L3_NDVI_16Day') {
      const target = new Date(now)
      target.setDate(target.getDate() - 30)
      const epoch = new Date('2000-03-05T00:00:00Z')
      const periodDays = 16
      const daysSinceEpoch = Math.floor((target - epoch) / 86400000)
      const compositeDate = new Date(epoch)
      compositeDate.setUTCDate(epoch.getUTCDate() + Math.floor(daysSinceEpoch / periodDays) * periodDays + 9)
      defaultDate = compositeDate.toISOString().slice(0, 10)
    } else if (layerName === 'SMAP_L3_Passive_Day_Soil_Moisture') {
      now.setDate(now.getDate() - 3)
      defaultDate = now.toISOString().slice(0, 10)
    } else {
      defaultDate = `${now.toISOString().slice(0, 10)}T01:30:00Z`
    }
  }
  const tileMatrixSet = layerName === 'MODIS_Terra_L3_NDVI_16Day'
    ? 'GoogleMapsCompatible_Level9'
    : 'GoogleMapsCompatible_Level6'

  const tileUrlTemplate = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layerName}/default/{date}/${tileMatrixSet}/{z}/{y}/{x}.png`

  // Ready-to-use URL with substituted date for Leaflet TileLayer
  const activeTileUrl = tileUrlTemplate.replace('{date}', defaultDate)

  return res.json({
    source: 'NASA GIBS (Global Imagery Browse Services) - MODIS Terra 16-Day NDVI',
    layer: layerName,
    available_layers: Array.from(allowedLayers),
    projection: 'EPSG:3857 (Web Mercator)',
    tile_matrix_set: tileMatrixSet,
    date: defaultDate,
    tile_url_template: tileUrlTemplate,
    leaflet_url: activeTileUrl,
    attribution: 'Imagery &copy; NASA EOSDIS GIBS / Earthdata',
    min_zoom: 1,
    max_zoom: layerName === 'MODIS_Terra_L3_NDVI_16Day' ? 9 : 6,
    usage_notes: 'MODIS Terra 16-Day NDVI provides calibrated vegetation vigor at 250m spatial resolution. Suitable for regional vegetative anomalies and seasonal greenness progression.',
  })
})

export default router
