require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { getWalkingRoute } = require('./services/routingService');
const pool = require('./database/connection');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Ana API kontrolu
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Guvenli Koridor API calisiyor.',
  });
});

// PostgreSQL ve PostGIS saglik kontrolu
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');

    await pool.query('SELECT PostGIS_Version()');

    res.json({
      success: true,
      message: 'Tum sistemler calisiyor.',
      services: {
        api: 'active',
        database: 'connected',
        postgis: 'active',
      },
    });
  } catch (error) {
    console.error('Veritabani baglanti hatasi:', error.message);

    res.status(503).json({
      success: false,
      message: 'Veritabani veya PostGIS erisilemiyor.',
      services: {
        api: 'active',
        database: 'unavailable',
        postgis: 'unavailable',
      },
    });
  }
});

// Koordinat dogrulama
function isValidCoordinate(coordinate) {
  return (
    coordinate &&
    Number.isFinite(coordinate.latitude) &&
    Number.isFinite(coordinate.longitude) &&
    coordinate.latitude >= -90 &&
    coordinate.latitude <= 90 &&
    coordinate.longitude >= -180 &&
    coordinate.longitude <= 180
  );
}

// Yuruyus rotasi hesaplama
app.post('/api/route', async (req, res) => {
  try {
    const { start, end } = req.body || {};

    if (!isValidCoordinate(start) || !isValidCoordinate(end)) {
      return res.status(400).json({
        success: false,
        message: 'Gecerli baslangic ve hedef koordinatlari gerekli.',
      });
    }

    const route = await getWalkingRoute(start, end);

    res.json({
      success: true,
      data: route,
    });
  } catch (error) {
    console.error('Rota hatasi:', error.message);

    res.status(500).json({
      success: false,
      message: 'Yurume rotasi hesaplanamadi.',
    });
  }
});

// Sunucuyu baslat
app.listen(PORT, '0.0.0.0', () => {
  console.log('Guvenli Koridor API baslatildi.');
  console.log(`Sunucu: http://localhost:${PORT}`);
});