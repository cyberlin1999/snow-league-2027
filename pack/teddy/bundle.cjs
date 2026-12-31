// Read JSON resources only. Never execute the bundled Windows launcher or its scripts.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const allowed = require('./public-ids.json')

function embeddedGame(exe) {
  const marker = Buffer.from('SNOWLEAGUE-HTML-GZIP-1\n')
  const doctype = Buffer.from('<!doctype html>')
  let offset = exe.indexOf(marker)
  const packed = offset >= 0
  if (!packed) offset = exe.indexOf(doctype)
  if (offset < 4) throw Error('Missing game resource')
  const length = exe.readUInt32LE(offset - 4)
  if (length <= marker.length || offset + length > exe.length) throw Error('Invalid game resource length')
  const data = exe.subarray(offset, offset + length)
  const html = packed
    ? require('node:zlib').gunzipSync(data.subarray(marker.length), { maxOutputLength: 384 * 1024 * 1024 })
    : data
  if (!html.subarray(0, doctype.length).equals(doctype)) throw Error('Invalid game resource')
  return { html, offset, length, packed }
}

function readVoicePack(isPublic) {
  const file = path.join(__dirname, '..', '..', 'Снежная лига.exe')
  const image = embeddedGame(fs.readFileSync(file)).html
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
  const fingerprint = createHash('sha256').update(decks).update(notes).update(JSON.stringify(allowed)).digest('hex')
  if (fingerprint !== 'd068d9df897bad84cbb8f8f8388983f8d1ec268fc400d40b4b663b21fd9caa01') {
    throw Error('Unexpected voice pack. Restore the original game executable at the project root.')
  }
  const voices = JSON.parse(decks.toString('utf8'))
  const meta = JSON.parse(notes.toString('utf8'))
  if (!isPublic) return { voices, meta }

  const ids = new Set(allowed)
  const pick = entries => Object.fromEntries(Object.entries(entries).filter(([id]) => ids.has(id)))
  const audio = pick(voices[3])
  if (ids.size !== allowed.length || Object.keys(audio).length !== ids.size) throw Error('Invalid public voice list')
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
