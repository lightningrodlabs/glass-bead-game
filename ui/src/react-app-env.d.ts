/// <reference types="vite/client" />

// vite-plugin-svgr (exportType 'named') adds a ReactComponent export to every .svg import.
declare module '*.svg' {
    import type { FC, SVGProps } from 'react'
    export const ReactComponent: FC<SVGProps<SVGSVGElement> & { title?: string }>
}
