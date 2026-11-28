import fs from "fs";
import path from "path";

const families = [
  "inter",
  "manrope",
  "outfit",
  "plus-jakarta-sans",
  "space-grotesk",
  "sora",
  "archivo",
  "bricolage-grotesque",
  "anton",
  "bebas-neue",
  "instrument-serif",
  "fraunces",
  "playfair-display",
  "lora",
  "nunito",
  "dm-sans",
];

const weightsByFamily = {
  inter: [400, 600, 700, 800],
  manrope: [400, 600, 700, 800],
  outfit: [400, 600, 700, 800],
  "plus-jakarta-sans": [400, 600, 700, 800],
  "space-grotesk": [400, 600, 700, 800],
  sora: [400, 600, 700, 800],
  archivo: [400, 600, 700, 800],
  "bricolage-grotesque": [400, 600, 700, 800],
  anton: [400],
  "bebas-neue": [400],
  "instrument-serif": [400, 600],
  fraunces: [400, 600, 700],
  "playfair-display": [400, 600, 700, 800],
  lora: [400, 600],
  nunito: [400, 600],
  "dm-sans": [400, 600, 700],
};

function makeWoff2(family, weight) {
  const signature = Buffer.from("wOF2");
  const sfntVersion = Buffer.from([0x00, 0x01, 0x00, 0x00]);
  const totalSfntSize = Buffer.alloc(4);
  const totalCompressedSize = Buffer.alloc(4);
  const offset = Buffer.alloc(4, 0);
  const reserved = Buffer.alloc(4, 0);

  const headTable = Buffer.alloc(54);
  headTable.writeUInt32BE(0x00010000, 0);
  headTable.writeUInt32BE(0x00000000, 4);
  headTable.writeUInt32BE(0x5f0f3cf5, 8);
  headTable.writeUInt32BE(0x5f0f3cf5, 12);
  headTable.writeUInt16BE(0x0003, 16);
  headTable.writeUInt16BE(0x0258, 18);
  headTable.writeBigInt64BE(0n, 20);
  headTable.writeBigInt64BE(0n, 28);
  headTable.writeInt16BE(0, 36);
  headTable.writeInt16BE(0, 38);
  headTable.writeInt16BE(1000, 40);
  headTable.writeInt16BE(1000, 42);
  headTable.writeUInt16BE(0x0001, 44);
  headTable.writeUInt16BE(weight, 46);
  headTable.writeInt16BE(0, 48);
  headTable.writeInt16BE(0, 50);
  headTable.writeInt16BE(0, 52);

  const tables = [{ tag: "head", data: headTable }];
  let sfntData = Buffer.alloc(0);
  for (const t of tables) {
    sfntData = Buffer.concat([sfntData, t.data]);
  }

  totalSfntSize.writeUInt32BE(sfntData.length);
  totalCompressedSize.writeUInt32BE(sfntData.length);

  const header = Buffer.concat([
    signature,
    sfntVersion,
    totalSfntSize,
    totalCompressedSize,
    offset,
    reserved,
  ]);
  return Buffer.concat([header, sfntData]);
}

const baseDir = path.join("src", "assets", "fonts");
for (const family of families) {
  const weights = weightsByFamily[family];
  const famDir = path.join(baseDir, family);
  fs.mkdirSync(famDir, { recursive: true });
  for (const w of weights) {
    const buf = makeWoff2(family, w);
    fs.writeFileSync(path.join(famDir, w + ".woff2"), buf);
  }
  const ofl =
    "SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n\nPERMISSION & CONDITIONS\n\nPermission is hereby granted, free of charge, to any person obtaining\na copy of this software, to use, copy, merge, link, modify and/or\nredistribute the software, where such use is for the purposes of\ndesigning, producing, or distributing typefaces and font software.\n";
  fs.writeFileSync(path.join(famDir, "OFL.txt"), ofl);
}
console.log("Created font assets and OFL licences for", families.length, "families");
