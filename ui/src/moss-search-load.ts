import type { AppClient, CellInfo, DnaHash } from '@holochain/client'
import type { SearchHit, SearchOptions } from '@theweave/api'
import GlassBeadGameService from '@src/glassbeadgame.service'
import type { CommentOutput, GameOutput } from '@src/GameTypes'
import { GAME_ICON_SRC } from '@src/gameIcon'
import { searchGames, type SearchGame } from '@src/moss-search'

/**
 * Loads the games a Moss search runs over and runs it.
 *
 * - All games come from one `get_games` call.
 * - Comments have no list call across games, so they come from one `get_comments` call per
 *   game, in parallel.
 * - The loaded games are kept for CACHE_MS, so a search per keystroke reuses them.
 */

export const ROLE_NAME = 'glassbeadgame'
const CACHE_MS = 30_000

interface Snapshot {
    at: number
    data: Promise<{ dnaHash: DnaHash; games: SearchGame[] }>
}

const cache = new WeakMap<AppClient, Snapshot>()

export async function dnaHashOf(client: AppClient): Promise<DnaHash> {
    const appInfo = await client.appInfo()
    const cells: CellInfo[] | undefined = appInfo?.cell_info[ROLE_NAME]
    const cell = cells?.find((c) => c.type === 'provisioned')
    if (!cell || cell.type !== 'provisioned') throw new Error(`No ${ROLE_NAME} cell`)
    return cell.value.cell_id[0]
}

async function load(client: AppClient): Promise<{ dnaHash: DnaHash; games: SearchGame[] }> {
    const service = new GlassBeadGameService(client, ROLE_NAME)
    const [dnaHash, outputs] = await Promise.all([dnaHashOf(client), service.getGames()])
    const games = await Promise.all(
        (outputs ?? []).map(async (game: GameOutput): Promise<SearchGame> => {
            let comments: CommentOutput[] = []
            try {
                comments = (await service.getComments(game.entryHash)) ?? []
            } catch (e) {
                console.warn('Moss search: could not load the comments of a game', e)
            }
            return {
                entryHash: game.entryHash,
                topic: String(game.settings?.topic ?? ''),
                description: String(game.settings?.description ?? ''),
                created: Number(game.created),
                comments: comments.map((c) => ({
                    text: String(c.text ?? ''),
                    timestamp: Number(c.timestamp),
                })),
            }
        })
    )
    return { dnaHash, games }
}

function snapshot(client: AppClient): Snapshot['data'] {
    const cached = cache.get(client)
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.data
    const data = load(client)
    cache.set(client, { at: Date.now(), data })
    data.catch(() => {
        if (cache.get(client)?.data === data) cache.delete(client)
    })
    return data
}

export async function loadAndSearchGames(
    client: AppClient,
    query: string,
    options: SearchOptions
): Promise<SearchHit[]> {
    if (!query.trim()) return []
    const { dnaHash, games } = await snapshot(client)
    return searchGames(games, query, options, dnaHash, GAME_ICON_SRC)
}
