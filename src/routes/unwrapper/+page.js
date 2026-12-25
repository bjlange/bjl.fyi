// Rendered to HTML at build time so link previews can read the tags below. The game itself only loads in the browser.
export const prerender = true;

const title = 'Super Lange Present Unwrapper 2026';
const description =
	'Ingrid and Haluk, your presents are under the tree. Rip off the paper, then sink it in the trash bag.';
// Written out in full because the site's address isn't known at build time.
const url = 'https://bjl.fyi/unwrapper';
const image = 'https://bjl.fyi/unwrapper-share.jpg';
const imageAlt =
	'The Lange family in Christmas sweaters, lined up in the living room beside the tree and a pile of presents';

export const load = () => ({
	pageMetaTags: {
		title,
		description,
		canonical: url,
		robots: 'noindex,nofollow',
		openGraph: {
			title,
			description,
			url,
			siteName: 'Brian J. Lange',
			images: [{ url: image, width: 1200, height: 630, alt: imageAlt, type: 'image/jpeg' }]
		},
		twitter: { cardType: 'summary_large_image', title, description, image, imageAlt }
	}
});
