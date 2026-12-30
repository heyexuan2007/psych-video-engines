// 等字体全部装进页面再开画：canvas 不会自己等字体，少装一个字就会退回系统字体
async function fontsReady() {
  const list = [...document.fonts];
  if (list.length < 10) throw new Error('字体还没装：请在仓库根目录运行 npm install --prefix styles');
  await Promise.all(list.map(f => f.load()));
}
