import { AppClient, AppWebsocket, EntryHash } from '@holochain/client'
import { WeaveClient, isWeaveContext, initializeHotReload } from '@theweave/api'
import { ProfilesClient } from '@holochain-open-dev/profiles'
import { appletServices } from '@src/we'

export type ConnectionMode = 'tauri' | 'weave' | 'browser'

const ROLE_NAME = 'glassbeadgame'
const PROFILES_ZOME_NAME = 'profiles'

export interface Connection {
    client: AppClient
    weaveClient: WeaveClient | undefined
    profilesClient: ProfilesClient
    mode: ConnectionMode
    /** Set when Moss opens one game as an asset (for example from a search hit). */
    assetGameHash?: EntryHash
}

/** An EntryHash starts with the bytes 0x84 0x21 0x24 and has 39 bytes. */
function isEntryHash(hash: unknown): hash is EntryHash {
    return (
        hash instanceof Uint8Array &&
        hash.length === 39 &&
        hash[0] === 0x84 &&
        hash[1] === 0x21 &&
        hash[2] === 0x24
    )
}

export async function connect(): Promise<Connection> {
    if (import.meta.env.DEV && !(window as any).__HC_LAUNCHER_ENV__ && !isWeaveContext()) {
        try {
            await initializeHotReload()
        } catch {
            /* not in weave dev */
        }
    }

    if (isWeaveContext()) {
        const weaveClient = await WeaveClient.connect(appletServices)
        const renderInfo = weaveClient.renderInfo
        if (renderInfo.type === 'applet-view' && renderInfo.view.type === 'main') {
            return {
                client: renderInfo.appletClient,
                weaveClient,
                profilesClient: renderInfo.profilesClient,
                mode: 'weave',
            }
        }
        if (renderInfo.type === 'applet-view' && renderInfo.view.type === 'asset') {
            const hash = renderInfo.view.wal.hrl[1]
            if (!isEntryHash(hash)) throw new Error('This asset is not a game')
            return {
                client: renderInfo.appletClient,
                weaveClient,
                profilesClient: renderInfo.profilesClient,
                mode: 'weave',
                assetGameHash: hash,
            }
        }
        throw new Error(`Unsupported Weave render context: ${weaveClient.renderInfo.type}`)
    }

    const client = await AppWebsocket.connect()
    const profilesClient = new ProfilesClient(client, ROLE_NAME, PROFILES_ZOME_NAME)
    const mode: ConnectionMode = (window as any).__HC_LAUNCHER_ENV__ ? 'tauri' : 'browser'
    return { client, weaveClient: undefined, profilesClient, mode }
}
