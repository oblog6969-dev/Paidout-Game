import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export interface GameVersion {
  id: string
  Game: LazyExoticComponent<ComponentType>
}

// Add new versions at the END. The last entry is the default (latest).
export const versions: GameVersion[] = [
  { id: 'v2', Game: lazy(() => import('./v2/Game')) },
  { id: 'v0.3', Game: lazy(() => import('./v0.3/Game')) },
  { id: 'v0.4', Game: lazy(() => import('./v0.4/Game')) },
  { id: 'v0.5', Game: lazy(() => import('./v0.5/Game')) },
  { id: 'v0.6', Game: lazy(() => import('./v0.6/Game')) },
]

export const latest = versions[versions.length - 1]

