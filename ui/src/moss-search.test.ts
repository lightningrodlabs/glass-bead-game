import { describe, expect, it } from 'vitest'
import { searchGames, UNTITLED_GAME, type SearchGame } from './moss-search'

const DNA = new Uint8Array(39).fill(1)
const ICON = 'data:icon'
const OPTIONS = { limit: 10, maxMatchesPerHit: 5 }

function hash(n: number): Uint8Array {
    const h = new Uint8Array(39)
    h.set([0x84, 0x21, 0x24])
    h[3] = n
    return h
}

function game(n: number, over: Partial<SearchGame> = {}): SearchGame {
    return { entryHash: hash(n), topic: `Game ${n}`, description: '', comments: [], ...over }
}

const ids = (hits: ReturnType<typeof searchGames>) => hits.map((h) => h.wal.hrl[1][3])

describe('searchGames', () => {
    it('returns nothing for an empty query', () => {
        expect(searchGames([game(1)], '   ', OPTIONS, DNA, ICON)).toEqual([])
    })

    it('gives a hit without matches when only the topic matches', () => {
        const hits = searchGames([game(1, { topic: 'Water' })], 'wat', OPTIONS, DNA, ICON)
        expect(hits).toHaveLength(1)
        expect(hits[0].wal).toEqual({ hrl: [DNA, hash(1)] })
        expect(hits[0].assetInfo).toEqual({ name: 'Water', icon_src: ICON })
        expect(hits[0].matches).toBeUndefined()
        expect(hits[0].matchCount).toBeUndefined()
    })

    it('names a game without a topic', () => {
        const hits = searchGames([game(1, { topic: ' ', description: 'rain' })], 'rain', OPTIONS, DNA, ICON)
        expect(hits[0].assetInfo.name).toBe(UNTITLED_GAME)
    })

    it('matches the description and comments, newest comment first, with comment times in ms', () => {
        const g = game(1, {
            description: 'About the sea',
            comments: [
                { text: 'old sea', timestamp: 1_000_000 },
                { text: 'new sea', timestamp: 3_000_000 },
            ],
        })
        const [hit] = searchGames([g], 'SEA', OPTIONS, DNA, ICON)
        expect(hit.matches?.map((m) => [m.label, m.snippet.before, m.snippet.match, m.timestamp])).toEqual([
            ['Description', 'About the ', 'sea', undefined],
            ['Comment', 'new ', 'sea', 3000],
            ['Comment', 'old ', 'sea', 1000],
        ])
        expect(hit.matchCount).toBeUndefined()
    })

    it('cuts matches to maxMatchesPerHit and sets matchCount', () => {
        const g = game(1, { description: 'x x x', comments: [{ text: 'x x' }] })
        const [hit] = searchGames([g], 'x', { limit: 10, maxMatchesPerHit: 2 }, DNA, ICON)
        expect(hit.matches).toHaveLength(2)
        expect(hit.matchCount).toBe(5)
    })

    it('leaves matches out when maxMatchesPerHit is 0', () => {
        const [hit] = searchGames([game(1, { description: 'x' })], 'x', { limit: 10, maxMatchesPerHit: 0 }, DNA, ICON)
        expect(hit.matches).toBeUndefined()
        expect(hit.matchCount).toBe(1)
    })

    it('takes lastModified from the newest of creation and comments', () => {
        const g = game(1, {
            created: 5_000_000,
            comments: [{ text: 'a', timestamp: 9_000_000 }, { text: 'b', timestamp: 2_000_000 }],
        })
        const [hit] = searchGames([g], 'game', OPTIONS, DNA, ICON)
        expect(hit.lastModified).toBe(9000)
    })

    it('sorts by lastModified, most recent first, games without a time last', () => {
        const games = [
            game(1),
            game(2, { created: 1_000_000 }),
            game(3, { created: 3_000_000 }),
            game(4, { created: 1_000_000, comments: [{ text: 'z', timestamp: 4_000_000 }] }),
            game(5),
        ]
        const hits = searchGames(games, 'game', OPTIONS, DNA, ICON)
        expect(ids(hits)).toEqual([4, 3, 2, 1, 5])
        expect(hits[3].lastModified).toBeUndefined()
    })

    it('returns at most limit hits, the most recent ones', () => {
        const games = [1, 2, 3, 4].map((n) => game(n, { created: n * 1_000_000 }))
        expect(ids(searchGames(games, 'game', { limit: 2, maxMatchesPerHit: 5 }, DNA, ICON))).toEqual([4, 3])
        expect(searchGames(games, 'game', { limit: 0, maxMatchesPerHit: 5 }, DNA, ICON)).toEqual([])
    })

    it('leaves out games that do not match', () => {
        expect(searchGames([game(1, { description: 'abc' })], 'xyz', OPTIONS, DNA, ICON)).toEqual([])
    })
})
