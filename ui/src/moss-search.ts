import type { DnaHash, EntryHash } from '@holochain/client'
import type { SearchHit, SearchMatch, SearchOptions, SearchSnippet } from '@theweave/api'

/**
 * Moss search over the games of one Glass Bead Game instance, for
 * `AppletServices.searchAssets` and the legacy `search` in `we.ts`.
 *
 * One hit per game. The topic is the hit's name, so a match only in the topic gives a hit
 * without `matches`. The description and the comments give one match per place the query
 * occurs. Beads are audio and hold no text.
 */

export interface SearchComment {
    text: string
    /** The comment's create action timestamp, in microseconds. */
    timestamp?: number
}

export interface SearchGame {
    /** The entry hash of the Game entry: the hash in its WAL and in the `/game/:id` route. */
    entryHash: EntryHash
    topic: string
    description: string
    comments: SearchComment[]
    /** The Game entry's create action timestamp, in microseconds. */
    created?: number
}

export const UNTITLED_GAME = 'Untitled game'

const RADIUS = 40

/** Every place where `needle` (lower case) occurs in `text`, ignoring case. */
function occurrences(text: string, needle: string): SearchSnippet[] {
    if (!text || !needle) return []
    const lower = text.toLowerCase()
    const out: SearchSnippet[] = []
    let at = lower.indexOf(needle)
    while (at !== -1) {
        const end = at + needle.length
        out.push({
            before: text.slice(Math.max(0, at - RADIUS), at),
            match: text.slice(at, end),
            after: text.slice(end, end + RADIUS),
        })
        at = lower.indexOf(needle, end)
    }
    return out
}

function normalize(query: string): string {
    return query.trim().toLowerCase()
}

/** Milliseconds since the epoch from a Holochain timestamp in microseconds. */
export function msOf(timestamp: number | undefined): number | undefined {
    return typeof timestamp === 'number' && Number.isFinite(timestamp)
        ? Math.floor(timestamp / 1000)
        : undefined
}

/** The name Moss shows for a game. */
export function gameName(topic: string): string {
    return topic.trim() || UNTITLED_GAME
}

/**
 * When the game last changed, in ms: its creation or its newest comment. Settings updates
 * are not counted: `get_games` does not return their time.
 */
export function lastModifiedOf(game: SearchGame): number | undefined {
    let latest = msOf(game.created)
    for (const comment of game.comments) {
        const ms = msOf(comment.timestamp)
        if (ms !== undefined && (latest === undefined || ms > latest)) latest = ms
    }
    return latest
}

/** The places in the game's content, outside its topic, where the query occurs. */
function contentMatches(game: SearchGame, needle: string): SearchMatch[] {
    const matches: SearchMatch[] = []
    for (const snippet of occurrences(game.description, needle)) {
        matches.push({ snippet, label: 'Description' })
    }
    const comments = [...game.comments].sort(
        (a, b) => (b.timestamp ?? -Infinity) - (a.timestamp ?? -Infinity)
    )
    for (const comment of comments) {
        const timestamp = msOf(comment.timestamp)
        for (const snippet of occurrences(comment.text, needle)) {
            const match: SearchMatch = { snippet, label: 'Comment' }
            if (timestamp !== undefined) match.timestamp = timestamp
            matches.push(match)
        }
    }
    return matches
}

/**
 * The games that contain `query`, as Moss search hits: most recent first, games without a
 * time last, at most `options.limit` of them.
 */
export function searchGames(
    games: SearchGame[],
    query: string,
    options: SearchOptions,
    dnaHash: DnaHash,
    iconSrc: string
): SearchHit[] {
    const needle = normalize(query)
    if (!needle || options.limit <= 0) return []

    const found: { hit: SearchHit; order: number }[] = []
    games.forEach((game, order) => {
        const matches = contentMatches(game, needle)
        if (!matches.length && !game.topic.toLowerCase().includes(needle)) return

        const hit: SearchHit = {
            wal: { hrl: [dnaHash, game.entryHash] },
            assetInfo: { name: gameName(game.topic), icon_src: iconSrc },
        }
        const lastModified = lastModifiedOf(game)
        if (lastModified !== undefined) hit.lastModified = lastModified
        const kept = matches.slice(0, Math.max(0, options.maxMatchesPerHit))
        if (kept.length) hit.matches = kept
        if (matches.length > kept.length) hit.matchCount = matches.length
        found.push({ hit, order })
    })

    found.sort((a, b) => {
        const ta = a.hit.lastModified
        const tb = b.hit.lastModified
        if (ta === undefined && tb === undefined) return a.order - b.order
        if (ta === undefined) return 1
        if (tb === undefined) return -1
        return tb - ta || a.order - b.order
    })
    return found.slice(0, options.limit).map((f) => f.hit)
}
