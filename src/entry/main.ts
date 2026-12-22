import '../common/fonts'
import '../common/page.css'
import './entry.css'

// Draft: placeholder like counts until the counting server exists
const PLACEHOLDER_LIKES = [212, 87, 154, 46, 133, 9, 128, 61]

document.querySelectorAll('.cards .number').forEach((number, index) => {
  const likes = document.createElement('span')
  likes.className = 'likes'
  likes.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 4.6 12.8a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 0 1 6.5 6.5Z" /></svg>'
  likes.append(String(PLACEHOLDER_LIKES[index % PLACEHOLDER_LIKES.length]))
  likes.setAttribute('aria-label', `いいね ${likes.textContent}`)
  number.append(likes)
})
