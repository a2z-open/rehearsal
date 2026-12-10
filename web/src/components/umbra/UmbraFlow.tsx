import { useEffect, useRef } from 'react'

import './umbra.css'

// Encrypted files travel to the evaluator, three counts travel on to the pension, and the public key goes out to the funds.
const packets = [['w-a', 0], ['w-b', 0.5], ['w-c', 1.0], ['w-a', 1.6], ['w-b', 2.1], ['w-c', 2.6]]
  .map(([w, b]) => `<circle r="4" fill="#0a0a0a"><animateMotion dur="3.2s" begin="${b}s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#${w}"/></animateMotion></circle>`)
  .concat([0.4, 1.4, 2.4].map((b) => `<circle r="5" fill="#0a0a0a"><animateMotion dur="3s" begin="${b}s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#w-out"/></animateMotion></circle>`))
  .concat([0, 2].map((b) => `<circle r="3" fill="#0a0a0a"><animateMotion dur="4s" begin="${b}s" repeatCount="indefinite"><mpath href="#w-key"/></animateMotion></circle>`))
  .join('')

const DIAGRAM = `
<path class="wire key" id="w-key" d="M1030 175 C 1030 40, 560 30, 150 30 C 120 30, 110 55, 110 75"/>
<text class="m" x="590" y="22" text-anchor="middle">public key, from the pension to each manager</text>
<path class="wire" id="w-a" d="M220 113 C 340 113, 360 235, 470 235"/>
<path class="wire" id="w-b" d="M220 235 C 340 235, 360 235, 470 235"/>
<path class="wire" id="w-c" d="M220 357 C 340 357, 360 235, 470 235"/>
<path class="wire" id="w-out" d="M730 235 C 820 235, 840 235, 940 235"/>
<g class="node"><rect x="20" y="85" width="200" height="56" rx="10"/><text x="40" y="112">Altimeter</text><text class="m" x="40" y="130">candidate</text></g>
<g class="node"><rect x="20" y="207" width="200" height="56" rx="10"/><text x="40" y="234">Tiger Global</text><text class="m" x="40" y="252">current manager</text></g>
<g class="node"><rect x="20" y="329" width="200" height="56" rx="10"/><text x="40" y="356">Coatue</text><text class="m" x="40" y="374">current manager</text></g>
<g class="node core"><rect x="470" y="180" width="260" height="110" rx="14"/><text x="600" y="226" text-anchor="middle">Evaluator on the Fog</text><text class="m" x="600" y="250" text-anchor="middle">multiply, add zero-sum noise</text><text class="m" x="600" y="270" text-anchor="middle">holds the public key only</text></g>
<g class="node"><rect x="940" y="180" width="240" height="110" rx="14"/><text x="960" y="218">Pension</text><text class="m" x="960" y="242">holds the only secret key</text><text class="m" x="960" y="264">decrypts 6, 4 and 5</text></g>
<text class="m" x="345" y="420" text-anchor="middle">one encrypted file each, 2.0 MiB</text>
<text class="m" x="835" y="420" text-anchor="middle">three encrypted counts</text>
<g>${packets}</g>`

export function UmbraFlow() {
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) svg.current?.pauseAnimations()
  }, [])
  return (
    <section className="ux-flow" aria-labelledby="ux-flow-title">
      <h3 id="ux-flow-title">The lists meet only as encrypted files</h3>
      <svg
        ref={svg}
        viewBox="0 0 1200 470"
        role="img"
        aria-label="Three funds send encrypted files to the evaluator on the Fog, which returns three encrypted counts to the pension. The pension sends its public key to the funds."
        dangerouslySetInnerHTML={{ __html: DIAGRAM }}
      />
    </section>
  )
}
