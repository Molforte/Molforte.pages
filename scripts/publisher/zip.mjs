// ZIP32 store mode. The gzip trailer supplies CRC32 without a third-party runtime.
export async function zip(files) {
  const entries = [],
    directory = [],
    enc = new TextEncoder()
  const u16 = (n) => [n & 255, (n >>> 8) & 255],
    u32 = (n) => [...u16(n), ...u16(n >>> 16)]
  let offset = 0,
    length = 0
  if (files.length >= 65535) throw Error('请分批导出')
  for (const f of files) {
    const name = enc.encode('Articles/' + f.name),
      data = f.read ? await f.read() : enc.encode(f.text)
    const gz = await new Response(
      new Blob([data]).stream().pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer()
    const crc = new Uint8Array(gz, gz.byteLength - 8, 4)
    const fields = [
      ...u16(20),
      ...u16(2048),
      ...u16(0),
      ...u16(0),
      ...u16(33),
      ...crc,
      ...u32(data.length),
      ...u32(data.length),
      ...u16(name.length),
      0,
      0,
    ]
    entries.push(new Uint8Array([80, 75, 3, 4, ...fields]), name, data)
    directory.push(
      new Uint8Array([80, 75, 1, 2, ...u16(20), ...fields, ...Array(10).fill(0), ...u32(offset)]),
      name,
    )
    offset += 30 + name.length + data.length
    length += 46 + name.length
    if (name.length > 65535 || offset + length >= 4294967295) throw Error('请分批导出')
  }
  return new Blob(
    [
      ...entries,
      ...directory,
      new Uint8Array([
        80,
        75,
        5,
        6,
        0,
        0,
        0,
        0,
        ...u16(files.length),
        ...u16(files.length),
        ...u32(length),
        ...u32(offset),
        0,
        0,
      ]),
    ],
    { type: 'application/zip' },
  )
}
