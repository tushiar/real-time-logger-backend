const fs = require('fs')
fs.watchFile('tail.log', { interval: 1000 }, (curr, prev) => {
  console.log("current=>", curr)
  console.log("prev=>", prev)
  const stream = fs.createReadStream('tail.log', {
    start: prev.size,
    end: curr.size,
    encoding: 'ascii',
  });
  stream.on("data", (chunk) => {
    console.log("data found==>", chunk, chunk.split('\n').filter(Boolean))

  })
})
