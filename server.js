const express = require('express');
const axios = require('axios');

const app = express();
const PORT = 7000;
const DADDY_SCHEDULE = 'https://dlhd.pk/schedule/schedule-generated.json';

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  next();
});

app.get('/manifest.json', (req, res) => {
  res.json({
    id: 'com.lukiestreams.livesports',
    version: '1.0.0',
    name: '🏆 Lukie Sports',
    description: 'Live sports streams by Lukie',
    resources: ['catalog', 'meta', 'stream'],
    types: ['channel'],
    catalogs: [{ type: 'channel', id: 'live-sports', name: '🔴 Live & Upcoming Sports' }],
    idPrefixes: ['dlhd_'],
    behaviorHints: { adult: false }
  });
});

app.get('/catalog/channel/live-sports.json', async (req, res) => {
  try {
    const { data } = await axios.get(DADDY_SCHEDULE);
    const metas = [];
    for (const day of Object.values(data)) {
      for (const category of Object.values(day)) {
        for (const event of category) {
          if (!event.channels || event.channels.length === 0) continue;
          const ch = event.channels[0];
          metas.push({
            id: `dlhd_${ch.channel_id}`,
            type: 'channel',
            name: event.event,
            poster: ch.logo_url ? `https://dlhd.pk/${ch.logo_url}` : null,
            genres: [],
            releaseInfo: event.time || '',
          });
        }
      }
    }
    res.json({ metas });
  } catch (e) {
    res.json({ metas: [] });
  }
});

app.get('/meta/channel/:id.json', async (req, res) => {
  try {
    const id = req.params.id;
    const channelId = id.replace('dlhd_', '');
    const { data } = await axios.get(DADDY_SCHEDULE);
    let found = null;
    for (const day of Object.values(data)) {
      for (const category of Object.values(day)) {
        for (const event of category) {
          if (!event.channels) continue;
          const ch = event.channels.find(c => c.channel_id == channelId);
          if (ch) { found = { event, ch }; break; }
        }
        if (found) break;
      }
      if (found) break;
    }
    if (!found) return res.json({ meta: {} });
    res.json({
      meta: {
        id,
        type: 'channel',
        name: found.event.event,
        poster: found.ch.logo_url ? `https://dlhd.pk/${found.ch.logo_url}` : null,
        description: `⏰ ${found.event.time || 'TBD'}`,
        genres: [],
        videos: [{
          id,
          title: '🔴 Watch Live',
          released: new Date().toISOString(),
          streams: []
        }]
      }
    });
  } catch (e) {
    res.json({ meta: {} });
  }
});

app.get('/stream/channel/:id.json', async (req, res) => {
  try {
    const channelId = req.params.id.replace('dlhd_', '');
    const folders = ['stream', 'cast', 'watch', 'plus', 'casting', 'player'];
    const streams = folders.map(folder => ({
      externalUrl: `https://dlhd.pk/${folder}/stream-${channelId}.php`,
      title: `📺 Lukie Sports (${folder})`,
    }));
    res.json({ streams });
  } catch (e) {
    res.json({ streams: [] });
  }
});

app.listen(PORT, () => console.log(`✅ Lukie Sports running at http://localhost:${PORT}/manifest.json`));