// Mac üzerinde (GitHub Actions) "cap add ios" sonrası çalışır: uygulama ikonunu yerleştirir.
import fs from 'node:fs';
import path from 'node:path';

const set = path.join('ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset');
if (!fs.existsSync(set)) {
  console.log('AppIcon.appiconset bulunamadı, ikon atlandı:', set);
  process.exit(0);
}
const contentsPath = path.join(set, 'Contents.json');
const contents = JSON.parse(fs.readFileSync(contentsPath, 'utf8'));
const icon = fs.readFileSync(path.join('assets', 'icon.png'));
let wrote = 0;
for (const img of contents.images || []) {
  if (!img.filename) img.filename = 'AppIcon-1024.png';
  fs.writeFileSync(path.join(set, img.filename), icon);
  wrote++;
}
if (!wrote) {
  contents.images = [{ filename: 'AppIcon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }];
  fs.writeFileSync(path.join(set, 'AppIcon-1024.png'), icon);
}
fs.writeFileSync(contentsPath, JSON.stringify(contents, null, 2));
console.log('İkon yerleştirildi:', wrote || 1, 'dosya');
