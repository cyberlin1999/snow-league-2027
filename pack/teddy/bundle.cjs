// Read JSON resources only. Never execute the bundled Windows launcher or its scripts.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const allowed = require('./public-ids.json')

function readVoicePack(isPublic) {
  const file = path.join(__dirname, '..', '..', 'Снежная лига.exe')
  const image = fs.readFileSync(file)
  function block(marker, delimiter) {
    const offset = image.indexOf(marker)
    const start = offset + marker.length
    const end = image.indexOf(delimiter, start)
    if (offset < 0 || end <= start) throw Error('Missing voice resource ' + marker)
    return image.subarray(start, end)
  }

  const decks = block('const VOICES=', ', LINES=')
  const notes = block(', TEDDY=', '\n;\n')
  // Bind the allowlist to these exact audio and metadata resources, not to an arbitrary EXE.
  const fingerprint = createHash('sha256').update(decks).update(notes).digest('hex')
  if (fingerprint !== '4776b180f131a1134fede9363d4ffb71ef3ea141b5f64ed075451593f62f9db5') {
    throw Error('Unexpected voice pack. Restore the original game executable at the project root.')
  }
  const voices = JSON.parse(decks.toString('utf8'))
  const meta = JSON.parse(notes.toString('utf8'))
  if (!isPublic) return { voices, meta }

  const ids = new Set(allowed)
  const pick = entries => Object.fromEntries(Object.entries(entries).filter(([id]) => ids.has(id)))
  const audio = pick(voices[3])
  if (ids.size !== 1414 || Object.keys(audio).length !== ids.size) throw Error('Invalid public voice list')
  const groups = Object.entries(meta.groups)
    .map(([key, list]) => [key, list.filter(id => ids.has(id))])
    .filter(([, list]) => list.length)
  return {
    voices: [voices[0], voices[1], null, audio],
    meta: {
      guests: [], rosters: [],
      texts: pick(meta.texts),
      groups: Object.fromEntries(groups),
      emotions: pick(meta.emotions),
      performance: pick(meta.performance)
    }
  }
}

module.exports = readVoicePack
