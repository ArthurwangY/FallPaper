// API service for backend communication
// Uses auto-generated Wails bindings

import {
  CreateProject,
  OpenProject,
  SaveProject,
  SaveProjectAs,
  GetProjectInfo,
  GetTables,
  GetTableStructure,
  GetRows,
  CreateRow,
  DeleteRow,
  UpdateCell,
  UploadImage
} from '../../wailsjs/go/main/App'
import { models } from '../../wailsjs/go/models'
import type { Project } from '../types'

// Re-export generated types for convenience
export type { models }
export type { Project } from '../types'
export type Column = models.Column
export type Table = models.Table
export type BackendRow = models.Row
export type BackendCell = models.Cell

// Check if backend is available
export function isBackendAvailable(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as any
  return !!w.go?.main?.App
}

// Project API
export const projectAPI = {
  async createProject(): Promise<void> {
    return CreateProject()
  },

  async openProject(path: string): Promise<void> {
    return OpenProject(path)
  },

  async saveProject(): Promise<void> {
    return SaveProject()
  },

  async saveProjectAs(path: string, name?: string): Promise<void> {
    if (name !== undefined) {
      return SaveProjectAs(path, [name])
    } else {
      return SaveProjectAs(path, [])
    }
  },

  async getProjectInfo(): Promise<Project | null> {
    try {
      return await GetProjectInfo() as Project
    } catch (error) {
      console.error('Failed to get project info:', error)
      return null
    }
  }
}

// Table API
export const tableAPI = {
  async getTables(): Promise<Table[]> {
    return GetTables()
  },

  async getTableStructure(tableID: number): Promise<Column[]> {
    return GetTableStructure(tableID)
  }
}

// Row API
export const rowAPI = {
  async getRows(tableID: number, limit: number = 100, offset: number = 0): Promise<BackendRow[]> {
    return GetRows(tableID, limit, offset)
  },

  async createRow(tableID: number): Promise<number> {
    return CreateRow(tableID)
  },

  async deleteRow(rowID: number): Promise<void> {
    return DeleteRow(rowID)
  }
}

// Cell API
export const cellAPI = {
  async updateCell(rowID: number, columnID: number, value: string): Promise<void> {
    return UpdateCell(rowID, columnID, value)
  }
}

// Image API
export const imageAPI = {
  async uploadImage(fileData: Uint8Array, mimeType: string): Promise<string> {
    return UploadImage(Array.from(fileData), mimeType)
  }
}

// Combined API export
export const api = {
  project: projectAPI,
  table: tableAPI,
  row: rowAPI,
  cell: cellAPI,
  image: imageAPI,
  isBackendAvailable
}

export default api