const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d');
if (ctx) {
  ctx.fillStyle = '#a78bfa';
  ctx.fillRect(20, 20, 120, 40);
}
console.log('Brick Pong scaffold OK');
