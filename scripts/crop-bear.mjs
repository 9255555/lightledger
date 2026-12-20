// 把 bear-glasses.jpg 抠成圆形 PNG（只留熊，白底透明）
import sharp from 'sharp'
import path from 'node:path'

const input = path.resolve('src/assets/bear-glasses.jpg')
const output = path.resolve('src/assets/bear-glasses-circle.png')

// 先读原始尺寸，再裁中心正方形
const meta = await sharp(input).metadata()
const size = Math.min(meta.width, meta.height)

sharp(input)
  .extract({
    left: Math.floor((meta.width - size) / 2),
    top: Math.floor((meta.height - size) / 2),
    width: size,
    height: size
  })
  .resize(300, 300)
  // 用 circle 通道做 alpha mask：圆形内不透明，圆形外透明
  .composite([{
    input: Buffer.from(
      `<svg width="300" height="300">
         <defs><mask id="m"><rect width="300" height="300" fill="black"/><circle cx="150" cy="150" r="150" fill="white"/></mask></defs>
         <rect width="300" height="300" fill="white" mask="url(#m)"/>
       </svg>`
    ),
    blend: 'dest-in'
  }])
  .png()
  .toFile(output)
  .then(() => console.log('✅ bear-glasses-circle.png written'))
  .catch(e => console.error('❌', e.message))
