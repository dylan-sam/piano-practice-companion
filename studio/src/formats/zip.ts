// Zip archives, read and written in the browser with no library. Reading finds the entries in
// the central directory and inflates them with the browser's DecompressionStream (a compressed
// MusicXML .mxl file is such an archive). Writing stores the files as they are (no compression):
// the files written here are small text files, and a stored archive opens everywhere.

const ENTRY_SIGNATURE = 0x02014b50 // a central directory record
const LOCAL_SIGNATURE = 0x04034b50 // the header before an entry's data
const END_SIGNATURE = 0x06054b50 // the end of the central directory
const UTF8_NAMES = 0x0800 // general purpose flag: the file names are UTF-8

/** An entry of an archive: how it is stored, its stored size, and where its local header starts. */
interface ZipEntry { method: number; size: number; local: number }

/** A file to put in an archive: its path inside it and its bytes. */
export interface ZipFile { name: string; data: Uint8Array }

// The CRC-32 table (polynomial 0xEDB88320), made once
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

/** The CRC-32 checksum of some bytes, as zip archives keep it. */
export function crc32(data: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of data) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** An archive of some files, stored without compression. */
export function zipFiles(files: readonly ZipFile[]): Uint8Array {
  const encoder = new TextEncoder()
  const names = files.map((file) => encoder.encode(file.name))
  const localSize = files.reduce((sum, file, i) => sum + 30 + names[i].length + file.data.length, 0)
  const centralSize = names.reduce((sum, name) => sum + 46 + name.length, 0)
  const out = new Uint8Array(localSize + centralSize + 22)
  const view = new DataView(out.buffer)
  let at = 0
  let central = localSize
  files.forEach((file, i) => {
    const name = names[i]
    const crc = crc32(file.data)
    // Local header, then the data
    view.setUint32(at, LOCAL_SIGNATURE, true)
    view.setUint16(at + 4, 20, true) // version needed: 2.0
    view.setUint16(at + 6, UTF8_NAMES, true)
    view.setUint32(at + 14, crc, true)
    view.setUint32(at + 18, file.data.length, true)
    view.setUint32(at + 22, file.data.length, true)
    view.setUint16(at + 26, name.length, true)
    out.set(name, at + 30)
    out.set(file.data, at + 30 + name.length)
    // Its central directory record
    view.setUint32(central, ENTRY_SIGNATURE, true)
    view.setUint16(central + 4, 20, true) // made by
    view.setUint16(central + 6, 20, true) // needed
    view.setUint16(central + 8, UTF8_NAMES, true)
    view.setUint32(central + 16, crc, true)
    view.setUint32(central + 20, file.data.length, true)
    view.setUint32(central + 24, file.data.length, true)
    view.setUint16(central + 28, name.length, true)
    view.setUint32(central + 42, at, true)
    out.set(name, central + 46)
    at += 30 + name.length + file.data.length
    central += 46 + name.length
  })
  view.setUint32(central, END_SIGNATURE, true)
  view.setUint16(central + 8, files.length, true)
  view.setUint16(central + 10, files.length, true)
  view.setUint32(central + 12, centralSize, true)
  view.setUint32(central + 16, localSize, true)
  return out
}

/**
 * Open an archive: the names of its entries, and how to read one as text (inflated when it is
 * compressed). Throws when the bytes are not a zip archive.
 */
export function readZip(data: ArrayBuffer): { names: string[]; text: (name: string) => Promise<string> } {
  const bytes = new Uint8Array(data)
  const view = new DataView(data)
  // The central directory lists the entries; it ends with the end record
  let end = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === END_SIGNATURE) { end = i; break }
  }
  if (end < 0) throw new Error('Not a zip archive')
  const count = view.getUint16(end + 10, true)
  let offset = view.getUint32(end + 16, true)
  const entries = new Map<string, ZipEntry>()
  for (let i = 0; i < count; i++) {
    const nameLength = view.getUint16(offset + 28, true)
    const name = new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength))
    entries.set(name, { method: view.getUint16(offset + 10, true), size: view.getUint32(offset + 20, true), local: view.getUint32(offset + 42, true) })
    offset += 46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true)
  }
  /** The uncompressed text of an entry. */
  const text = async (name: string): Promise<string> => {
    const entry = entries.get(name)
    if (!entry) throw new Error(`Missing ${name} in the archive`)
    const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true)
    const raw = bytes.subarray(start, start + entry.size)
    if (entry.method === 0) return new TextDecoder().decode(raw)
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    return new Response(stream).text()
  }
  return { names: [...entries.keys()], text }
}
