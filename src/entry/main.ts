import '../common/fonts'
import '../common/page.css'
import './entry.css'
import { findElement } from '../common/dom'
import { fetchCounts } from '../common/like'
import { addShareButton } from '../common/share'
import { addLikeCounts } from './likes'

addShareButton(findElement('header .lead', HTMLParagraphElement))
// Without the counter, the cards simply show no counts
void fetchCounts().then((counts) => counts && addLikeCounts(counts))
