import type {
    AppletHash,
    AppletServices,
    AssetInfo,
    RecordInfo,
    SearchHit,
    SearchOptions,
    WAL,
    WeaveServices,
} from '@theweave/api'
import type { AppClient } from '@holochain/client'
import GlassBeadGameService from '@src/glassbeadgame.service'
import { GAME_ICON_SRC } from '@src/gameIcon'
import { gameName } from '@src/moss-search'
import { loadAndSearchGames, ROLE_NAME } from '@src/moss-search-load'

/** The number of hits the legacy `search` (a Moss without `searchAssets`) returns. */
const LEGACY_SEARCH_LIMIT = 50

export const appletServices: AppletServices = {
    creatables: {},
    getAssetInfo: async (
        appletClient: AppClient,
        wal: WAL,
        _recordInfo?: RecordInfo
    ): Promise<AssetInfo | undefined> => {
        try {
            const game = await new GlassBeadGameService(appletClient, ROLE_NAME).getGame(
                wal.hrl[1]
            )
            return { name: gameName(game.settings.topic), icon_src: GAME_ICON_SRC }
        } catch (e) {
            console.warn('getAssetInfo: game not found', e)
            return undefined
        }
    },
    // An older Moss calls only `search`: give it the WALs of the same hits.
    search: async (
        appletClient: AppClient,
        _appletHash: AppletHash,
        _weServices: WeaveServices,
        searchFilter: string
    ): Promise<Array<WAL>> => {
        try {
            const hits = await loadAndSearchGames(appletClient, searchFilter, {
                limit: LEGACY_SEARCH_LIMIT,
                maxMatchesPerHit: 0,
            })
            return hits.map((hit) => hit.wal)
        } catch (e) {
            console.error('search failed', e)
            return []
        }
    },
    searchAssets: async (
        appletClient: AppClient,
        _appletHash: AppletHash,
        _weServices: WeaveServices,
        searchFilter: string,
        options: SearchOptions
    ): Promise<Array<SearchHit>> => {
        try {
            return await loadAndSearchGames(appletClient, searchFilter, options)
        } catch (e) {
            console.error('searchAssets failed', e)
            return []
        }
    },
}
