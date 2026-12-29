const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});

function crc32(bytes: Uint8Array) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

/** Puts files into one ZIP without compressing them. Pictures are compressed already. */
export async function makeZip(files: { name: string; data: Blob }[], date = new Date()): Promise<Blob> {
    const parts: BlobPart[] = [];
    const index: BlobPart[] = [];
    const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
    const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
    const used = new Set<string>();
    let offset = 0, indexSize = 0;

    for (const { name, data } of files) {
        // Two pictures can have the same name when they come from different folders.
        let free = name;
        for (let i = 2; used.has(free.toLowerCase()); i++) free = name.replace(/(\.[^.]*)?$/, ` (${i})$1`);
        used.add(free.toLowerCase());

        const label = new TextEncoder().encode(free);
        const crc = crc32(new Uint8Array(await data.arrayBuffer()));
        const header = (central: boolean) => {
            const view = new DataView(new ArrayBuffer(central ? 46 : 30));
            const start = central ? 6 : 4;
            view.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
            if (central) view.setUint16(4, 20, true);
            view.setUint16(start, 20, true);
            // Names are written as UTF-8.
            view.setUint16(start + 2, 0x0800, true);
            view.setUint16(start + 6, time, true);
            view.setUint16(start + 8, day, true);
            view.setUint32(start + 10, crc, true);
            view.setUint32(start + 14, data.size, true);
            view.setUint32(start + 18, data.size, true);
            view.setUint16(start + 22, label.length, true);
            if (central) view.setUint32(42, offset, true);
            return view.buffer;
        };
        parts.push(header(false), label, data);
        index.push(header(true), label);
        offset += 30 + label.length + data.size;
        indexSize += 46 + label.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, indexSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...index, end.buffer], { type: 'application/zip' });
}
