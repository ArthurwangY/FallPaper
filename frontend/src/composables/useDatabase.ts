// Database composable for backend data management
import { ref, reactive, computed } from 'vue'
import type { Project, Table, Column, BackendRow, BackendCell, UIGrid } from '../types'
import { api } from '../api'

export function useDatabase() {
  // Helper to safely get error message
  function getErrorMessage(err: unknown): string {
    if (err instanceof Error) {
      return err.message
    } else if (typeof err === 'string') {
      return err
    } else {
      return 'Unknown error'
    }
  }

  // Type guard for Column array
  function isColumnArray(cols: unknown): cols is Column[] {
    return Array.isArray(cols) && cols.every(col =>
      col && typeof col.ID === 'number' && typeof col.Name === 'string'
    )
  }

  // Current state
  const currentProject = ref<Project | null>(null)
  const currentTable = ref<Table | null>(null)
  const tables = ref<Table[]>([])
  const columns = ref<Column[]>([])
  const rows = ref<BackendRow[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // Load project
  async function loadProject(path: string): Promise<void> {
    try {
      isLoading.value = true
      error.value = null
      await api.project.openProject(path)
      // TODO: Get current project info - need to add API for this
      await loadTables()
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to load project'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Create new project
  async function createProject(): Promise<void> {
    try {
      isLoading.value = true
      error.value = null
      await api.project.createProject()

      // 获取项目信息以获取实际路径（可能是临时路径）
      const projectInfo = await api.project.getProjectInfo()
      currentProject.value = projectInfo || {
        ID: 0,
        Name: '新建多维表格', // 默认名称
        Path: '', // 临时路径，后端管理
        Table: [],
        UpdateAt: ''
      }
      await loadTables()
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to create project'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Load tables
  async function loadTables(): Promise<void> {
    try {
      isLoading.value = true
      const result = await api.table.getTables()
      tables.value = result
      if (result.length > 0 && !currentTable.value) {
        await selectTable(result[0].ID)
      }
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to load tables'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Select table and load its structure and data
  async function selectTable(tableID: number): Promise<void> {
    try {
      isLoading.value = true
      error.value = null

      // Find table in list
      const table = tables.value.find(t => t.ID === tableID)
      if (!table) {
        throw new Error(`Table ${tableID} not found`)
      }

      currentTable.value = table

      // Load table structure (columns)
      const cols = await api.table.getTableStructure(tableID)
      if (isColumnArray(cols)) {
        columns.value = cols
      } else {
        throw new Error('Invalid column data received')
      }

      // Load initial rows
      await loadRows(tableID, 0, 50) // Load first 50 rows

    } catch (err: unknown) {
      error.value = getErrorMessage(err) || `Failed to select table ${tableID}`
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Load rows with pagination
  async function loadRows(tableID: number, offset: number = 0, limit: number = 50): Promise<BackendRow[]> {
    try {
      isLoading.value = true
      const result = await api.row.getRows(tableID, limit, offset)

      if (offset === 0) {
        // Replace all rows
        rows.value = result
      } else {
        // Append rows
        rows.value = [...rows.value, ...result]
      }

      return result
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to load rows'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Create new row
  async function createNewRow(): Promise<number> {
    if (!currentTable.value) {
      throw new Error('No table selected')
    }

    try {
      isLoading.value = true
      const rowID = await api.row.createRow(currentTable.value.ID)

      // Add empty row to local state
      const newRow = {
        ID: rowID,
        TableID: currentTable.value.ID,
        Cells: [],
        UpdatedAt: null
      } as unknown as BackendRow

      rows.value = [newRow, ...rows.value]
      return rowID
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to create row'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Update cell value
  async function updateCellValue(rowID: number, columnID: number, value: string): Promise<void> {
    try {
      await api.cell.updateCell(rowID, columnID, value)

      // Update local state
      const row = rows.value.find(r => r.ID === rowID)
      if (row) {
        const cell = row.Cells.find((c: BackendCell) => c.ColumnID === columnID)
        if (cell) {
          cell.Value = value
        } else {
          // Create new cell in local state
          row.Cells.push({
            ID: 0, // Will be set by backend on next load
            RowID: rowID,
            ColumnID: columnID,
            Value: value
          })
        }
      }
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to update cell'
      throw err
    }
  }

  // Delete row
  async function deleteRow(rowID: number): Promise<void> {
    try {
      await api.row.deleteRow(rowID)

      // Remove from local state
      rows.value = rows.value.filter(r => r.ID !== rowID)
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to delete row'
      throw err
    }
  }

  // Save project as
  async function saveProjectAs(path: string, name?: string): Promise<void> {
    try {
      isLoading.value = true
      error.value = null
      await api.project.saveProjectAs(path, name)

      // 更新项目信息
      const projectInfo = await api.project.getProjectInfo()
      if (projectInfo) {
        currentProject.value = projectInfo
      }
    } catch (err: unknown) {
      error.value = getErrorMessage(err) || 'Failed to save project'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Convert backend data to UI grid format
  const uiGrid = computed((): UIGrid => {
    if (!currentTable.value || columns.value.length === 0) {
      return {
        columns: [] as Column[],
        rows: [] as BackendRow[],
        cellMap: new Map<string, string>() // row-col -> value
      }
    }

    // Create map for quick cell lookup
    const cellMap = new Map<string, string>()

    rows.value.forEach((row: BackendRow) => {
      row.Cells.forEach((cell: BackendCell) => {
        const key = `${row.ID}-${cell.ColumnID}`
        cellMap.set(key, cell.Value)
      })
    })

    return {
      columns: columns.value,
      rows: rows.value,
      cellMap
    }
  })

  // Get cell value by row ID and column ID
  function getCellValue(rowID: number, columnID: number): string {
    const key = `${rowID}-${columnID}`
    return uiGrid.value.cellMap.get(key) || ''
  }

  // Get column by index
  function getColumn(index: number): Column | undefined {
    return columns.value[index]
  }

  // Get column index by ID
  function getColumnIndex(columnID: number): number {
    return columns.value.findIndex(col => col.ID === columnID)
  }

  return {
    // State
    currentProject,
    currentTable,
    tables,
    columns,
    rows,
    isLoading,
    error,
    uiGrid,

    // Actions
    loadProject,
    createProject,
    loadTables,
    selectTable,
    loadRows,
    createNewRow,
    updateCellValue,
    deleteRow,
    saveProjectAs,

    // Utilities
    getCellValue,
    getColumn,
    getColumnIndex
  }
}