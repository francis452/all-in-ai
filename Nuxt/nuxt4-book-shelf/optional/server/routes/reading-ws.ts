export default defineWebSocketHandler({
  message(peer, message) {
    peer.send('已收到：' + message.text().slice(0, 80))
  }
})
