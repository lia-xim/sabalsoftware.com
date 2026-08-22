import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const svg = [
  '<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">',
  '<rect width="1200" height="630" fill="#f5f6f4"/>',
  '<rect x="56" y="56" width="1088" height="518" fill="#ffffff" stroke="#cfd3d0"/>',
  '<path d="M875 478C860 361 893 258 1007 158M887 401L789 316M915 322L1037 279M963 230L880 158" fill="none" stroke="#123f32" stroke-width="7"/>',
  '<circle cx="875" cy="478" r="13" fill="#fff" stroke="#b85f39" stroke-width="7"/>',
  '<circle cx="789" cy="316" r="13" fill="#fff" stroke="#123f32" stroke-width="7"/>',
  '<circle cx="1037" cy="279" r="13" fill="#fff" stroke="#b85f39" stroke-width="7"/>',
  '<circle cx="880" cy="158" r="13" fill="#fff" stroke="#123f32" stroke-width="7"/>',
  '<text x="105" y="146" fill="#123f32" font-family="Arial, sans-serif" font-size="27" font-weight="700" letter-spacing="5">SABAL SOFTWARE</text>',
  '<text x="105" y="280" fill="#171918" font-family="Georgia, serif" font-size="73">Embedded Linux Legacy</text>',
  '<text x="105" y="364" fill="#171918" font-family="Georgia, serif" font-size="73">&amp; Reproducibility Lab</text>',
  '<line x1="105" y1="438" x2="704" y2="438" stroke="#b85f39" stroke-width="3"/>',
  '<text x="105" y="496" fill="#5f6461" font-family="Consolas, monospace" font-size="23">PROVENANCE · BUILD EVIDENCE · EXPLICIT LIMITS</text>',
  '</svg>',
].join('');

await sharp(Buffer.from(svg))
  .png({ compressionLevel: 9, palette: true })
  .toFile(fileURLToPath(new URL('../public/social-card.png', import.meta.url)));
console.log('Generated public/social-card.png (1200×630).');
