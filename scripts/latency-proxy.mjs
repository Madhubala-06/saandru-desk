// TCP proxy that adds a fixed delay in each direction, to see how many sequential database round
// trips a page makes. Example (230 ms round trip, like Vercel iad1 -> Neon Singapore):
//   node scripts/latency-proxy.mjs 6543 localhost:5432 115
// then point DATABASE_URL at localhost:6543.
import net from 'node:net'

const [listenPort = '6543', target = 'localhost:5432', oneWayMs = '115'] = process.argv.slice(2)
const [host, port] = target.split(':')
const delay = Number(oneWayMs)

// Keep chunk order while delaying each one.
function delayedPipe(from, to) {
  from.on('data', (chunk) => setTimeout(() => to.writable && to.write(chunk), delay))
  from.on('end', () => setTimeout(() => to.end(), delay))
  from.on('error', () => to.destroy())
}

net
  .createServer((client) => {
    const server = net.connect(Number(port), host)
    delayedPipe(client, server)
    delayedPipe(server, client)
  })
  .listen(Number(listenPort), () => console.log(`proxy :${listenPort} -> ${target}, +${delay} ms each way`))
