<script>
	import { onMount, tick } from 'svelte';
	import { dev } from '$app/environment';
	import '@fontsource/lilita-one';
	import Logo from '$lib/unwrapper/Logo.svelte';
	import { GIFTS } from '$lib/unwrapper/gifts.js';

	let canvas;
	let game;
	let s = { phase: 'loading', opened: [], score: 0, tries: 0 };
	let error = '';
	let muted = false;
	let reading = null; // a card reopened from the finale
	let cardEl;
	let gone = false;

	$: cardId = s.phase === 'card' ? s.card : reading;
	$: card = cardId && GIFTS[cardId];
	$: if (card) tick().then(() => cardEl?.focus());
	$: game?.setMuted(muted);

	onMount(() => {
		load();
		return () => {
			gone = true;
			game?.dispose();
		};
	});
	async function load() {
		try {
			const m = await import('$lib/unwrapper/game.js');
			const g = await m.createGame(canvas, (next) => (s = next));
			if (gone) return g.dispose();
			game = g;
			if (dev) window.__unwrapper = g;
		} catch (e) {
			console.error(e);
			error = 'The living room couldn’t load. Try reloading, or use a different browser.';
		}
	}
	function closeCard() {
		if (reading) reading = null;
		else game.closeCard();
	}
</script>

<div class="stage">
	<canvas bind:this={canvas} aria-label="The Lange family living room at Christmas" />

	{#if s.phase === 'loading' && !error}
		<p class="center note">Decorating the living room…</p>
	{/if}
	{#if error}<p class="center note" role="alert">{error}</p>{/if}

	{#if s.phase === 'title'}
		<div class="title">
			<Logo />
			<button class="go" on:click={() => game.start()}>Start unwrapping</button>
			<p>Best with the sound on</p>
		</div>
	{/if}

	{#if s.phase === 'pick'}
		<div class="picker">
			{#each Object.entries(GIFTS) as [id, g]}
				<button disabled={s.opened.includes(id)} on:click={() => game.choose(id)} on:mouseenter={() => game.hover(id)} on:mouseleave={() => game.hover(null)} on:focus={() => game.hover(id)} on:blur={() => game.hover(null)}>
					{s.opened.includes(id) ? 'Opened: ' : 'To '}{g.to}
					<small>from {g.from}</small>
				</button>
			{/each}
		</div>
	{/if}

	{#if s.hint && !s.caption}<p class="hint" class:high={s.phase === 'pick'} class:top={s.phase === 'shoot'} role="status">{s.hint}</p>{/if}
	{#if s.caption}
		<p class="caption" class:top={s.phase === 'shoot' || s.phase === 'flying'} role="status"><b>{s.caption.who}</b> {s.caption.text}</p>
	{/if}
	{#if s.pop}<p class="pop" role="status">{s.pop}</p>{/if}

	{#if s.turn}<p class="turn" role="status">{s.turn}</p>{/if}

	{#if s.phase === 'shoot' || s.phase === 'flying'}
		<p class="score">In the bag: {s.score} <span>Shots left: {s.shotsLeft}</span></p>
	{/if}

	{#if s.phase !== 'loading'}
		<div class="corner">
			<button aria-pressed={muted} on:click={() => (muted = !muted)}>{muted ? 'Sound off' : 'Sound on'}</button>
		</div>
	{/if}

	{#if s.phase === 'finale' && !reading}
		<div class="finale">
			<h2>Merry Christmas, Ingrid & Haluk!</h2>
			<p>You sank {s.score} of {s.tries} paper balls.</p>
			<div class="row">
				{#each Object.entries(GIFTS) as [id, g]}
					<button on:click={() => (reading = id)}>{g.to}’s card
						<small>from {g.from}</small></button>
				{/each}
				<button on:click={() => location.reload()}>Play again</button>
			</div>
		</div>
	{/if}

	{#if card}
		<div class="veil">
			<div class="card" role="dialog" aria-modal="true" aria-labelledby="card-title" tabindex="-1" bind:this={cardEl}>
				<p class="to">To {card.to}</p>
				<h2 id="card-title">{card.title}</h2>
				<p>{card.message}</p>
				<p class="to">From {card.from}</p>
				{#if card.shopLink}
					<p><a href={card.shopLink} target="_blank" rel="noreferrer">Browse {card.shop}</a></p>
				{:else if card.shop}<p class="shop">{card.shop}</p>{/if}
				<button class="go" on:click={closeCard}>{reading ? 'Close' : 'Clean up the wrapping paper'}</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.stage {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background: #d99a78;
		color: #fff6e4;
		font-family: 'Lilita One', system-ui, sans-serif;
		user-select: none;
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
		touch-action: none;
	}
	p,
	h2,
	button {
		font-family: inherit;
		letter-spacing: normal;
	}
	p,
	h2 {
		margin: 0;
		font-weight: 400;
	}
	.center {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-size: 1.5rem;
	}
	.title {
		position: absolute;
		inset: 3vh 0 5vh;
		display: grid;
		grid-template-rows: 1fr auto auto;
		justify-items: center;
		gap: 1rem;
		pointer-events: none;
	}
	.title button {
		pointer-events: auto;
	}
	.title p,
	.hint,
	.caption,
	.pop,
	.score {
		text-shadow: 0 2px 0 #4a1a12, 0 0 12px rgba(60, 20, 12, 0.7);
	}
	button {
		padding: 0.55rem 1.1rem;
		border-radius: 0.7rem;
		background: #fff6e4;
		color: #6b1420;
		font-size: 1.05rem;
		box-shadow: 0 4px 0 #b98a62;
	}
	button small {
		display: block;
		font-size: 0.8rem;
		opacity: 0.8;
	}
	button:hover:not(:disabled) {
		background: #ffe5ae;
	}
	button:active:not(:disabled) {
		transform: translateY(3px);
		box-shadow: 0 1px 0 #b98a62;
	}
	button:disabled {
		opacity: 0.55;
	}
	button:focus-visible,
	a:focus-visible {
		outline: 3px solid #1f6b43;
		outline-offset: 3px;
	}
	.go {
		padding: 0.8rem 1.8rem;
		font-size: 1.4rem;
		background: #c8232f;
		color: #fff6e4;
		box-shadow: 0 5px 0 #7c1420;
	}
	.go:hover:not(:disabled) {
		background: #dc3340;
	}
	.picker,
	.row {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.8rem;
	}
	.picker {
		position: absolute;
		inset: auto 0 4vh;
	}
	.hint {
		position: absolute;
		inset: auto 0 2.5vh;
		text-align: center;
		font-size: 1.7rem;
		pointer-events: none;
	}
	.hint.top {
		inset: 1.2rem 0 auto;
	}
	.hint.high {
		bottom: calc(4vh + 4rem);
	}
	.caption {
		position: absolute;
		inset: auto 0 6vh;
		text-align: center;
		font-size: 2.1rem;
		pointer-events: none;
	}
	.caption.top {
		inset: 1.2rem 0 auto;
	}
	.caption b {
		display: block;
		font-weight: 400;
		font-size: 1.1rem;
		color: #ffd98a;
	}
	.pop {
		position: absolute;
		inset: 16vh 0 auto;
		text-align: center;
		font-size: 3.4rem;
		color: #ffd98a;
		pointer-events: none;
	}
	.turn {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-size: clamp(3.5rem, 11vw, 9rem);
		color: #ffd36b;
		-webkit-text-stroke: 0.14em #6d101b;
		paint-order: stroke fill;
		filter: drop-shadow(0 0.05em 0 #430810);
		pointer-events: none;
		animation: turn 1.3s ease-out both;
	}
	@keyframes turn {
		0% {
			transform: scale(0.4) rotate(-6deg);
			opacity: 0;
		}
		18% {
			transform: scale(1.08) rotate(-3deg);
			opacity: 1;
		}
		28%,
		82% {
			transform: scale(1) rotate(-3deg);
			opacity: 1;
		}
		100% {
			transform: scale(1.15) rotate(-3deg);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.turn {
			animation: none;
		}
	}
	.score {
		position: absolute;
		top: 1.2rem;
		left: 1.4rem;
		font-size: 1.5rem;
		pointer-events: none;
	}
	.score span {
		display: block;
		font-size: 1.1rem;
	}
	.corner {
		position: absolute;
		top: 1rem;
		right: 1rem;
		display: flex;
		gap: 0.6rem;
	}
	.finale {
		position: absolute;
		inset: auto 0 4vh;
		display: grid;
		justify-items: center;
		gap: 0.8rem;
		text-align: center;
		text-shadow: 0 2px 0 #4a1a12, 0 0 12px rgba(60, 20, 12, 0.7);
	}
	.finale button {
		text-shadow: none;
	}
	.finale h2 {
		font-size: clamp(2rem, 4.6vw, 3.8rem);
		color: #ffd98a;
	}
	.veil {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 1rem;
		background: rgba(60, 20, 14, 0.45);
	}
	.card {
		width: min(32rem, 100%);
		max-height: 90vh;
		overflow: auto;
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 2.2rem 2rem 2rem;
		border-radius: 1.2rem;
		background: #fff9ea;
		color: #4a2a20;
		text-align: center;
		font-size: 1.2rem;
		line-height: 1.35;
		outline: none;
		box-shadow: 0 18px 50px rgba(50, 14, 8, 0.5);
	}
	.card h2 {
		font-size: 2.2rem;
		line-height: 1.05;
		color: #c8232f;
	}
	.to {
		color: #1f6b43;
	}
	.card a {
		color: #1f6b43;
		text-decoration: underline;
	}
</style>
