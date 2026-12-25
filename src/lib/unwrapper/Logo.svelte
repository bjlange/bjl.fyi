<script>
	// The title lock-up: a wrapped present with a strip torn open across the middle.
	const YEAR = 2026;
</script>

<h1>
	<svg viewBox="0 -74 1000 524" role="img" aria-label="Super Lange Present Unwrapper {YEAR}">
		<defs>
			<pattern id="logo-dots" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
				<circle cx="16" cy="16" r="8.5" fill="#f7ead0" opacity=".34" />
				<circle cx="48" cy="48" r="8.5" fill="#f7ead0" opacity=".34" />
			</pattern>
			<path id="logo-curve" d="M230,113 Q500,71 770,113" />
		</defs>

		<g class="pack">
			<!-- the wrapped present -->
			<path d="M84,92 L916,80 L930,428 L72,436 Z" fill="#6d101b" transform="translate(0 12)" />
			<path d="M84,92 L916,80 L930,428 L72,436 Z" fill="#c8232f" />
			<path d="M84,92 L916,80 L930,428 L72,436 Z" fill="url(#logo-dots)" />
			<path d="M84,92 L230,90 L78,262 Z M916,80 L926,250 L812,82 Z M72,436 L76,398 L330,434 Z M930,428 L928,392 L690,430 Z" fill="#8f1522" opacity=".45" />

			<!-- the tear -->
			<polygon points="43,256 80,252 128,256 185,242 216,253 253,254 267,248 292,243 330,234 362,235 409,253 425,249 446,251 466,236 511,228 542,253 582,239 626,246 674,227 717,240 771,246 796,231 815,226 832,233 875,221 908,225 940,243 950,235 959,402 928,415 912,422 891,414 850,399 802,409 772,398 755,406 700,401 653,425 614,405 582,414 539,396 498,421 450,399 401,407 373,420 318,405 274,418 244,413 227,398 203,417 147,402 132,425 96,408 74,419 39,420" fill="#7c1420" opacity=".55" transform="translate(0 7)" />
			<polygon points="43,256 80,252 128,256 185,242 216,253 253,254 267,248 292,243 330,234 362,235 409,253 425,249 446,251 466,236 511,228 542,253 582,239 626,246 674,227 717,240 771,246 796,231 815,226 832,233 875,221 908,225 940,243 950,235 959,402 928,415 912,422 891,414 850,399 802,409 772,398 755,406 700,401 653,425 614,405 582,414 539,396 498,421 450,399 401,407 373,420 318,405 274,418 244,413 227,398 203,417 147,402 132,425 96,408 74,419 39,420" fill="#fffaf0" />
			<polygon points="44,267 85,271 134,269 181,249 213,273 252,271 272,259 297,261 332,246 356,253 403,265 425,265 446,260 467,244 513,248 537,268 582,249 631,255 671,245 719,257 768,262 794,247 816,241 835,245 872,237 911,245 938,257 956,248 962,387 929,398 910,405 893,400 847,381 804,391 767,382 749,387 700,388 657,408 609,393 580,398 537,388 494,407 448,388 399,390 371,404 323,398 275,404 248,398 225,392 203,408 153,395 134,417 99,403 75,408 38,406" fill="#dcae73" />
			<path d="M60,330 L330,258 L520,400 L200,400 Z M620,250 L940,256 L800,392 Z" fill="#c9965a" opacity=".35" />

			<path d="M168,104 L282,78 L282,144 L168,168 L198,134 Z M832,104 L718,78 L718,144 L832,168 L802,134 Z" fill="#17513a" />
			<g class="word" font-size="152">
				<text class="deep" x="122" y="246" textLength="610" lengthAdjust="spacingAndGlyphs">Present</text>
				<text class="rim" x="122" y="236" textLength="610" lengthAdjust="spacingAndGlyphs">Present</text>
				<text x="122" y="236" textLength="610" lengthAdjust="spacingAndGlyphs" fill="#fff6e4">Present</text>
			</g>
			<g class="word" font-size="160">
				<text class="deep" x="82" y="391" textLength="836" lengthAdjust="spacingAndGlyphs">Unwrapper</text>
				<text class="rim" x="82" y="380" textLength="836" lengthAdjust="spacingAndGlyphs">Unwrapper</text>
				<text x="82" y="380" textLength="836" lengthAdjust="spacingAndGlyphs" fill="#ffd36b">Unwrapper</text>
			</g>

			<!-- bow, in facets like everything else in the room -->
			<g transform="translate(0 -16)">
				<path d="M500,38 L392,-46 L330,-8 L372,44 Z" fill="#e9b94e" />
				<path d="M500,38 L392,-46 L404,0 Z" fill="#f8d77f" />
				<path d="M500,38 L404,0 L372,44 Z" fill="#b98526" />
				<path d="M500,38 L608,-46 L670,-8 L628,44 Z" fill="#dda93c" />
				<path d="M500,38 L608,-46 L596,0 Z" fill="#f4cc68" />
				<path d="M500,38 L596,0 L628,44 Z" fill="#a87520" />
				<path d="M466,18 L500,2 L534,18 L530,58 L470,58 Z" fill="#e9b94e" />
				<path d="M466,18 L500,2 L502,32 L470,58 Z" fill="#f8d77f" />
			</g>

			<!-- ribbon banner -->
			<path d="M236,130 L282,144 L282,122 Z M764,130 L718,144 L718,122 Z" fill="#0d3425" />
			<path d="M236,66 Q500,22 764,66 L764,130 Q500,86 236,130 Z" fill="#1f7a4d" />
			<path d="M236,66 Q500,22 764,66 L764,74 Q500,30 236,74 Z" fill="#4aa673" />
			<text class="banner" font-size="54"><textPath href="#logo-curve" startOffset="50%">Super Lange</textPath></text>

			<!-- gift tag -->
			<g class="tag">
				<path d="M764,100 Q800,92 822,150" fill="none" stroke="#f7ead0" stroke-width="5" />
				<g transform="rotate(9 860 178)">
					<path d="M800,144 L826,120 L962,120 L962,236 L826,236 L800,212 Z" fill="#6d101b" opacity=".6" transform="translate(4 9)" />
					<path d="M800,144 L826,120 L962,120 L962,236 L826,236 L800,212 Z" fill="#fff6e4" />
					<path d="M836,132 L950,132 L950,224 L836,224 Z" fill="none" stroke="#1f7a4d" stroke-width="4" />
					<circle cx="819" cy="178" r="8" fill="#8f1522" />
					<text x="893" y="197" font-size="54" text-anchor="middle" textLength="98" lengthAdjust="spacingAndGlyphs" fill="#c8232f">{YEAR}</text>
				</g>
			</g>
		</g>
	</svg>
</h1>

<style>
	h1 {
		margin: 0;
		align-self: start;
		width: min(94vw, 82vh, 860px);
		filter: drop-shadow(0 10px 14px rgba(60, 16, 10, 0.4));
	}
	svg {
		display: block;
		width: 100%;
		overflow: visible;
	}
	text {
		font-family: 'Lilita One', system-ui, sans-serif;
	}
	.word .deep,
	.word .rim {
		stroke-linejoin: round;
		stroke-width: 22;
		fill: #6d101b;
		stroke: #6d101b;
	}
	.word .deep {
		fill: #430810;
		stroke: #430810;
	}
	.banner {
		fill: #fff6e4;
		text-anchor: middle;
		letter-spacing: 3px;
	}
	.pack {
		transform-origin: 500px 200px;
		animation: arrive 0.7s cubic-bezier(0.3, 1.7, 0.5, 1) both;
	}
	.tag {
		transform-origin: 766px 100px;
		animation: swing 3.2s ease-in-out infinite alternate;
	}
	@keyframes arrive {
		from {
			transform: scale(0.5) rotate(-7deg);
			opacity: 0;
		}
		to {
			transform: rotate(-1.5deg);
		}
	}
	@keyframes swing {
		from {
			transform: rotate(-3deg);
		}
		to {
			transform: rotate(3deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pack,
		.tag {
			animation: none;
		}
	}
</style>
