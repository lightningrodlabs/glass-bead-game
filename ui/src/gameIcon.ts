/**
 * The Castalia logo (svgs/castalia-logo.svg) as a data URI, for the asset info that Moss
 * shows next to a game. Moss renders it outside this Tool's iframe, so it cannot be a URL.
 */
const RINGS =
    '<circle cx="65.673" cy="66.146" r="55.94"/>' +
    '<circle cx="65.528" cy="94.103" r="27.948"/>' +
    '<circle cx="65.528" cy="38.211" r="27.948"/>' +
    '<circle cx="90.058" cy="4.275" r="27.948" transform="rotate(60)"/>' +
    '<circle cx="90.058" cy="-51.617" r="27.948" transform="rotate(60)"/>' +
    '<circle cx="24.53" cy="-61.882" r="27.948" transform="rotate(120)"/>' +
    '<circle cx="24.53" cy="-117.774" r="27.948" transform="rotate(120)"/>' +
    '<circle cx="65.673" cy="66.146" r="27.948"/>'

const BEADS = [
    [89.731, 24.236],
    [41.326, 24.236],
    [17.122, 66.158],
    [41.326, 108.078],
    [89.731, 108.078],
    [113.934, 66.157],
    [89.73, 52.184],
    [65.527, 38.209],
    [41.463, 52.183],
    [41.476, 80.131],
    [65.521, 94.093],
    [89.801, 80.25],
    [65.673, 66.146],
]
    .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3"/>`)
    .join('')

const SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112.939 112.939">' +
    '<g transform="translate(-9.204 -9.676)">' +
    `<g fill="none" stroke="#3a5a8c" stroke-width="2">${RINGS}</g>` +
    `<g fill="#3a5a8c">${BEADS}</g>` +
    '</g></svg>'

export const GAME_ICON_SRC = `data:image/svg+xml;utf8,${encodeURIComponent(SVG)}`
